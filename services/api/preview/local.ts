import { constants } from 'node:fs';
import { lstat, open, readdir, statfs, unlink, rmdir } from 'node:fs/promises';
import { join, posix } from 'node:path';
import type { PreviewConf } from '@vocespace/domain/config';

type Cache = PreviewConf['local'];
const directoryPattern = /^hls-([a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12})$/;
const segment = /^segment[_-]?[0-9]+\.ts$/;
const media = (name: string) => segment.test(name) || name === 'live.m3u8';
const missing = (error: unknown) => (error as NodeJS.ErrnoException)?.code === 'ENOENT';

function directory(id: string) {
  const name = 'hls-' + id;
  if (!directoryPattern.test(name)) throw new Error('INVALID_PREVIEW_JOB');
  return name;
}

export function localPrefix(cache: Cache, id: string) {
  return posix.join(cache.egressDirectory, directory(id), 'segment');
}

async function checkDirectory(path: string) {
  if (!(await lstat(path)).isDirectory()) throw new Error('INVALID_PREVIEW_DIRECTORY');
}

export async function readLocalPreview(cache: Cache, id: string, name: string) {
  if (!media(name)) throw new Error('INVALID_PREVIEW_ASSET');
  const dir = join(cache.directory, directory(id));
  try {
    await checkDirectory(cache.directory);
    await checkDirectory(dir);
    const file = await open(
      join(dir, name),
      constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
    );
    try {
      const stat = await file.stat();
      if (!stat.isFile() || stat.nlink !== 1 || stat.size > 8 * 1024 * 1024)
        throw new Error('INVALID_PREVIEW_OBJECT');
      if (!stat.size) throw Object.assign(new Error('Empty preview'), { name: 'NoSuchKey' });
      const bytes = Buffer.alloc(stat.size);
      const { bytesRead } = await file.read(bytes, 0, stat.size, 0);
      if (bytesRead !== stat.size) throw new Error('INCOMPLETE_PREVIEW');
      return bytes;
    } finally {
      await file.close();
    }
  } catch (error) {
    if (missing(error)) throw Object.assign(new Error('Preview pending'), { name: 'NoSuchKey' });
    throw error;
  }
}

export async function playlistFresh(cache: Cache, id: string) {
  const dir = join(cache.directory, directory(id));
  try {
    await checkDirectory(cache.directory);
    await checkDirectory(dir);
    const stat = await lstat(join(dir, 'live.m3u8'));
    return stat.isFile() && stat.size > 0 && Date.now() - stat.mtimeMs < 30_000;
  } catch {
    return false;
  }
}

// A missing mount must fail closed. Never create a fallback directory on the API host.
export async function inspectCache(
  cache: Cache,
  active?: Set<string>,
  ended = new Map<string, number>(),
) {
  await checkDirectory(cache.directory);
  let size = 0;
  const now = Date.now();
  for (const entry of await readdir(cache.directory, { withFileTypes: true })) {
    const id = directoryPattern.exec(entry.name)?.[1];
    if (!id || !entry.isDirectory()) continue;
    const dir = join(cache.directory, entry.name);
    try {
      await checkDirectory(dir);
      const running = active?.has(id);
      const expiry =
        ended.get(id) ?? (await lstat(dir)).mtimeMs + cache.orphanTimeoutSeconds * 1000;
      const expired = running === false && expiry <= now;
      const keep = new Set<string>();
      if (running) {
        const playlist = await readLocalPreview(cache, id, 'live.m3u8').catch(() => null);
        if (playlist?.toString().startsWith('#EXTM3U')) {
          for (const line of playlist.toString().split(/\r?\n/))
            if (segment.test(line)) keep.add(line);
        }
      }
      for (const name of await readdir(dir)) {
        if (!media(name) && name !== 'index.m3u8') continue;
        const path = join(dir, name);
        const stat = await lstat(path);
        if (!stat.isFile()) continue;
        if (
          expired ||
          (running &&
            keep.size &&
            segment.test(name) &&
            !keep.has(name) &&
            now - stat.mtimeMs > cache.segmentRetentionSeconds * 1000)
        ) {
          await unlink(path);
        } else size += stat.size;
      }
      if (expired && !(await readdir(dir)).length) await rmdir(dir);
    } catch (error) {
      if (!missing(error) && (error as Error).name !== 'NoSuchKey') throw error;
    }
  }
  const disk = await statfs(cache.directory);
  return (
    size < cache.maxSizeMB * 1024 ** 2 &&
    disk.bavail * disk.bsize >= cache.minFreeDiskGB * 1024 ** 3
  );
}
