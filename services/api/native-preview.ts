import type { SessionPrincipal } from '@vocespace/server-core';
import { runtimeAssetPath } from './runtime-paths';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  livePreviewWindow,
  previewAssetName,
  rewritePreviewPlaylist,
} from '@vocespace/server-core';
import { withMediaMember } from './lib/server/media-lock';
import { sessions } from './lib/server/sessions';
import { AccessError, safeSegment } from './access';
import { requireNative } from './native-auth';
import { ApiRequest, ApiResponse } from './http';
import {
  pollPreview,
  previewObject,
  previewRedis,
  readJob,
  rendererDetails,
  touchJob,
  validJob,
  viewerKey,
  standbyKey,
} from './preview/source';

const LEASE_SECONDS = 120;
interface Lease {
  preload?: boolean;
  job: string;
  session: string;
  sessionId: string;
}
const leaseKey = (id: string) => `v1:preview:lease:${id}`;
// Both scripts receive the session pointer in KEYS[2]. A cancelled POST can
// leave a lease whose ID never reached the phone, so DELETE alone is insufficient.
const releasePrevious = `
    local old = redis.call('GET', KEYS[2])
    if old then
      local previous = redis.call('GET', 'v1:preview:lease:' .. old)
      if previous then
        local lease = cjson.decode(previous)
        local prefix = lease.preload and 'v1:preview:standby:' or 'v1:preview:viewers:'
        redis.call('SREM', prefix .. lease.job, old)
        redis.call('DEL', 'v1:preview:lease:' .. old)
      end
    end
    redis.call('DEL', KEYS[2])`;
const validId = (id: unknown): id is string => typeof id === 'string' && /^[a-f0-9]{64}$/.test(id);
const response = (body: unknown) =>
  ApiResponse.json(body, { headers: { 'Cache-Control': 'no-store' } });
async function lease(id: string) {
  if (!validId(id)) throw new AccessError(404, 'PREVIEW_UNAVAILABLE');
  const raw = await previewRedis().get(leaseKey(id));
  if (!raw) throw new AccessError(410, 'PREVIEW_EXPIRED');
  return JSON.parse(raw) as Lease;
}
export async function nativePreviewEndpoint(
  request: ApiRequest,
  browser?: { token: string; principal: SessionPrincipal },
  preload = false,
) {
  const { token, principal } = browser || (await requireNative(request));
  if (!['POST', 'PUT', 'DELETE'].includes(request.method))
    return new ApiResponse(null, { status: 405 });
  const activePointer = `v1:preview:session:${principal.id}`;
  const warmPointer = `v1:preview:preload:${principal.id}`;
  const body = await request.json();
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new AccessError(400, 'INVALID_REQUEST');
  if (request.method !== 'POST') {
    if (!validId(body.leaseId)) throw new AccessError(400, 'INVALID_PREVIEW_LEASE');
    const raw = await previewRedis().get(leaseKey(body.leaseId));
    if (!raw && request.method === 'DELETE') return response({ success: true });
    const current = await lease(body.leaseId);
    if (current.sessionId !== principal.id) throw new AccessError(403, 'PREVIEW_ACCESS_DENIED');
    if (request.method === 'DELETE') {
      await previewRedis()
        .multi()
        .del(leaseKey(body.leaseId))
        .srem(current.preload ? standbyKey(current.job) : viewerKey(current.job), body.leaseId)
        .exec();
    } else {
      const job = await readJob(current.job);
      if (!job || !(await validJob(job))) throw new AccessError(410, 'PREVIEW_EXPIRED');
      await touchJob(job.id);
      if (preload) {
        // Promote in place: the already-buffered playlist and segment URLs remain valid.
        const promoted = await withMediaMember('__preview__', job.space, async () => {
          if ((await readJob(job.id))?.status !== 'active') return 0;
          return previewRedis().eval(
            `if redis.call('GET',KEYS[1]) ~= ARGV[1] or not redis.call('GET',KEYS[3]) then return 0 end
             ${releasePrevious}
             redis.call('DEL',KEYS[1],KEYS[6])
             redis.call('SREM',KEYS[4],ARGV[1])
             redis.call('SADD',KEYS[5],ARGV[1])
             redis.call('EXPIRE',KEYS[5],1260)
             redis.call('SET',KEYS[2],ARGV[1],'EX',ARGV[3])
             redis.call('SET',KEYS[3],ARGV[2],'EX',ARGV[3])
             return 1`,
            6,
            warmPointer,
            activePointer,
            leaseKey(body.leaseId),
            standbyKey(job.id),
            viewerKey(job.id),
            `v1:preview:request:${principal.id}`,
            body.leaseId,
            JSON.stringify({ ...current, preload: false }),
            LEASE_SECONDS,
          );
        });
        if (!promoted) throw new AccessError(410, 'PREVIEW_EXPIRED');
      } else {
        await previewRedis().expire(leaseKey(body.leaseId), LEASE_SECONDS);
        await previewRedis().expire(current.preload ? warmPointer : activePointer, LEASE_SECONDS);
      }
    }
    return response({ success: true });
  }
  if (!safeSegment(body.spaceName)) throw new AccessError(400, 'INVALID_SPACE');
  const requestStamp = randomBytes(16).toString('hex');
  const requestKey = preload
    ? `v1:preview:warm-request:${principal.id}`
    : `v1:preview:request:${principal.id}`;
  const previousKey = preload ? warmPointer : activePointer;
  if (browser) {
    await previewRedis().set(requestKey, requestStamp, 'EX', LEASE_SECONDS);
  } else {
    // Native has already stopped playback when it requests another source.
    await previewRedis().eval(
      `redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[2])
       ${releasePrevious}
       return 1`,
      2,
      requestKey,
      previousKey,
      requestStamp,
      LEASE_SECONDS,
    );
  }
  // A request can start one shared source; no business member, invitation, Socket or RTC token is issued to this viewer.
  const job = await pollPreview(body.spaceName, preload);
  if (job === 'starting') return response({ status: 'starting' });
  if (!job) return response({ status: 'unavailable' });
  try {
    const playlist = await previewObject(job, 'live.m3u8');
    if (!new TextDecoder().decode(playlist).includes('#EXTINF:'))
      return response({ status: 'starting' });
  } catch (error) {
    const failure = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (failure?.name === 'NoSuchKey' || failure?.$metadata?.httpStatusCode === 404)
      return response({ status: 'starting' });
    // Access/configuration failures must not look like an indefinitely starting encoder.
    throw new AccessError(503, 'PREVIEW_STORAGE_UNAVAILABLE');
  }
  if (!(await validJob(job))) return response({ status: 'starting' });
  // One active lease per Native session; switching pages revokes the previous playback capability.
  const id = randomBytes(32).toString('hex');
  // Serialize lease publication with reclaiming an unoccupied encoder.
  const saved = await withMediaMember('__preview__', job.space, async () => {
    const latest = await readJob(job.id);
    if (!latest || latest.status !== 'active') return 0;
    return previewRedis().eval(
      `
    if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
    ${browser ? releasePrevious : ''}
    redis.call('SADD', KEYS[4], ARGV[4])
    redis.call('EXPIRE', KEYS[4], 1260)
    redis.call('SET', KEYS[3], ARGV[2], 'EX', ARGV[3])
    redis.call('SET', KEYS[2], ARGV[4], 'EX', ARGV[3])
    return 1`,
      4,
      requestKey,
      previousKey,
      leaseKey(id),
      preload ? standbyKey(job.id) : viewerKey(job.id),
      requestStamp,
      JSON.stringify({
        preload,
        job: job.id,
        session: token,
        sessionId: principal.id,
      } satisfies Lease),
      LEASE_SECONDS,
      id,
    );
  });
  if (saved !== 1) throw new AccessError(409, 'PREVIEW_SUPERSEDED');
  const url = new URL(request.url);
  url.pathname = browser
    ? `/api/platform/preview/media/${id}/live.m3u8`
    : url.pathname.replace(/native\/preview(?:\/preload)?$/, `preview/media/${id}/live.m3u8`);
  url.search = '';
  return response({
    status: 'ready',
    leaseId: id,
    url: browser ? url.pathname : url.toString(),
    expiresAt: Date.now() + LEASE_SECONDS * 1000,
  });
}
export async function previewMediaEndpoint(request: ApiRequest, id: string, name: string) {
  if (!['GET', 'HEAD'].includes(request.method)) return new ApiResponse(null, { status: 405 });
  if (!previewAssetName(name)) throw new AccessError(400, 'INVALID_PREVIEW_ASSET');
  const access = await lease(id);
  const check = async () => {
    const principal = await sessions.read(access.session);
    const job = await readJob(access.job);
    if (
      !principal ||
      principal.id !== access.sessionId ||
      !(await previewRedis().exists(leaseKey(id))) ||
      !job ||
      !(await validJob(job))
    )
      throw new AccessError(410, 'PREVIEW_EXPIRED');
    return job;
  };
  const job = await check();
  let bytes: Uint8Array;
  try {
    bytes = await previewObject(job, name);
  } catch (error) {
    const failure = error as { name?: string; $metadata?: { httpStatusCode?: number } };
    if (failure?.name !== 'NoSuchKey' && failure?.$metadata?.httpStatusCode !== 404)
      throw new AccessError(503, 'PREVIEW_BUFFERING');
    // A freshly advertised segment may still be finishing upload.
    await new Promise((resolve) => setTimeout(resolve, 150));
    await check();
    bytes = await previewObject(job, name).catch(() => {
      throw new AccessError(503, 'PREVIEW_BUFFERING');
    });
  }
  await check(); // Recheck after object I/O; a Room move/revocation must not release a stale segment.
  await touchJob(job.id);
  const playlist = name.endsWith('.m3u8');
  const body = playlist
    ? livePreviewWindow(
        rewritePreviewPlaylist(new TextDecoder().decode(bytes), (asset) => asset),
        request.nextUrl.pathname.includes('/platform/preview/') ? 2 : 3,
      )
    : Buffer.from(bytes);
  return new ApiResponse(request.method === 'HEAD' ? null : body, {
    headers: {
      'Content-Type': playlist
        ? 'application/vnd.apple.mpegurl'
        : name.endsWith('.ts')
          ? 'video/mp2t'
          : 'video/mp4',
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
export async function previewRendererEndpoint(
  request: ApiRequest,
  kind: 'render' | 'details' | 'script',
) {
  if (request.method !== 'GET') return new ApiResponse(null, { status: 405 });
  if (kind === 'script') {
    const asset = path.join(runtimeAssetPath('preview'), 'renderer.js');
    return new ApiResponse(await readFile(asset), {
      headers: { 'Content-Type': 'application/javascript' },
    });
  }
  const id = request.nextUrl.searchParams.get('job');
  const key = request.nextUrl.searchParams.get('key');
  if (!id || !/^[a-f0-9-]{36}$/.test(id) || !validId(key))
    throw new AccessError(404, 'PREVIEW_UNAVAILABLE');
  const job = await readJob(id);
  if (!job || !timingSafeEqual(Buffer.from(job.key), Buffer.from(key)) || !(await validJob(job)))
    throw new AccessError(410, 'PREVIEW_EXPIRED');
  if (kind === 'details') return response(await rendererDetails(job));
  return new ApiResponse(
    `<!doctype html><html><head><meta name="referrer" content="no-referrer"><style>
    *{box-sizing:border-box}body{margin:0;background:#0b1016;color:#fff;font:24px sans-serif}main{height:100vh;display:grid;grid-auto-rows:minmax(0,1fr);gap:8px}
    section[hidden]{display:none}section{position:relative;min-width:0;min-height:0;background:#202020;border-radius:20px;overflow:hidden;display:flex;align-items:center;justify-content:center}video{width:100%;height:100%;object-fit:contain}label{position:absolute;bottom:16px;left:16px;background:#111b;padding:6px;border-radius:8px}span{color:#22ccee;font-size:60px}
    </style></head><body><main id="tiles"></main><script src="./script"></script></body></html>`,
    {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  );
}
