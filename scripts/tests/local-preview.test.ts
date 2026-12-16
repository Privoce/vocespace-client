// @vitest-environment node
import { afterEach, beforeEach, expect, it } from 'vitest';
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  rmSync,
  utimesSync,
  symlinkSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { normalizeConfiguration } from '@vocespace/config-node';
import { inspectCache, localPrefix, readLocalPreview } from '../../services/api/preview/local';

const id = randomUUID();
const cache = normalizeConfiguration({ preview: { storage: 'local' } }).preview.local;
let dir: string;
beforeEach(() => {
  cache.directory = mkdtempSync(join(tmpdir(), 'vs-preview-'));
  dir = join(cache.directory, 'hls-' + id);
  mkdirSync(dir);
});
afterEach(() => rmSync(cache.directory, { recursive: true, force: true }));

it('serves only known live assets and treats a missing playlist as pending', async () => {
  expect(localPrefix(cache, id)).toBe('/out/preview-cache/hls-' + id + '/segment');
  await expect(readLocalPreview(cache, id, 'live.m3u8')).rejects.toMatchObject({
    name: 'NoSuchKey',
  });
  writeFileSync(join(dir, 'segment_00001.ts'), 'fixture');
  expect((await readLocalPreview(cache, id, 'segment_00001.ts')).toString()).toBe('fixture');
  symlinkSync(join(dir, 'segment_00001.ts'), join(dir, 'segment_00002.ts'));
  for (const name of ['../segment_00001.ts', 'index.m3u8', 'segment_00002.ts'])
    await expect(readLocalPreview(cache, id, name)).rejects.toThrow();
  await expect(readLocalPreview(cache, '../escape', 'live.m3u8')).rejects.toThrow();
});

it('protects the live window and fresh segments, then expires stopped and orphaned output', async () => {
  const old = new Date(Date.now() - 700_000);
  const playlist = join(dir, 'live.m3u8');
  writeFileSync(playlist, '#EXTM3U\n#EXTINF:1,\nsegment_00002.ts\n');
  const files = [1, 2, 3].map((n) => join(dir, 'segment_0000' + n + '.ts'));
  files.forEach((file, i) => {
    writeFileSync(file, 'data');
    if (i < 2) utimesSync(file, old, old);
  });
  const orphan = join(cache.directory, 'hls-' + randomUUID());
  mkdirSync(orphan);
  utimesSync(orphan, old, old);
  const recording = join(cache.directory, 'recording.mp4');
  writeFileSync(recording, '');
  await inspectCache(cache, new Set([id]));
  expect(files.map((file) => existsSync(file))).toEqual([false, true, true]);
  expect(existsSync(orphan)).toBe(false);
  await inspectCache(cache, new Set(), new Map([[id, Date.now() + 30000]]));
  expect(existsSync(dir)).toBe(true);
  await inspectCache(cache, new Set(), new Map([[id, Date.now() - 1]]));
  expect(existsSync(dir)).toBe(false);
  expect(existsSync(recording)).toBe(true);
});

it('enforces cache and disk limits and rejects invalid settings', async () => {
  writeFileSync(join(dir, 'segment_1.ts'), Buffer.alloc(1024 ** 2));
  expect(await inspectCache({ ...cache, maxSizeMB: 1 })).toBe(false);
  expect(await inspectCache({ ...cache, minFreeDiskGB: 1e9 })).toBe(false);
  expect(() => normalizeConfiguration({ preview: { storage: 'disk' } })).toThrow();
  expect(() =>
    normalizeConfiguration({ preview: { local: { egressDirectory: '/out/../' } } }),
  ).toThrow();
});
