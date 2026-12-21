import { randomBytes, randomUUID, createHash } from 'node:crypto';
import {
  GetObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import {
  AccessToken,
  EgressClient,
  SegmentedFileOutput,
  S3Upload,
  EncodingOptions,
} from 'livekit-server-sdk';
import { previewMembers, StorageUnavailableError } from '@vocespace/server-core';
import { getConfig } from '../lib/server/config';
import { getSpaceRedisClient } from '../lib/server/space-redis';
import { spaceRepository } from '../lib/server/space-repository';
import { withMediaMember } from '../lib/server/media-lock';
import { liveSpaceMembers } from '../lib/server/live-space-presence';
import { inspectCache, localPrefix, playlistFresh, readLocalPreview } from './local';

const LOCAL_CLEANUP = 'v1:preview:local-cleanup';
const JOBS = 'v1:preview:jobs';
export const viewerKey = (id: string) => `v1:preview:viewers:${id}`;
export const standbyKey = (id: string) => `v1:preview:standby:${id}`;
const CLEANUP = 'v1:preview:cleanup';
export const epochKey = (space: string) => `v1:preview:epoch:${space}`;
export const previewRedis = () => {
  const redis = getSpaceRedisClient();
  if (!redis) throw new StorageUnavailableError();
  return redis;
};
export interface PreviewJob {
  id: string;
  storage?: 'local' | 's3';
  space: string;
  fingerprint: string;
  members: { id: string; name: string }[];
  key: string;
  createdAt: number;
  lastViewedAt: number;
  // Absent on jobs created before viewer tracking. Let those drain normally.
  lastRequestedAt?: number;
  egressId?: string;
  healthCheckedAt?: number;
  status: 'starting' | 'active' | 'stopping';
}
function config() {
  const conf = getConfig();
  const renderer = conf.preview.rendererBaseUrl;
  if (
    !conf.preview.enabled ||
    !renderer ||
    (conf.preview.storage === 'local' && conf.deployment?.api.workerEnabled === false) ||
    (conf.preview.storage !== 'local' &&
      (!conf.s3?.bucket || !conf.s3.accessKey || !conf.s3.secretKey || !conf.s3.region)) ||
    !conf.livekit.url ||
    !conf.livekit.key ||
    !conf.livekit.secret
  )
    return null;
  const base = new URL(renderer.endsWith('/') ? renderer : `${renderer}/`);
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash
  )
    return null;
  return { ...conf, base };
}
export async function previewSnapshot(space: string) {
  const data = await spaceRepository.get(space);
  const candidates = previewMembers(data);
  if (!candidates?.length) return null;
  const connected = await liveSpaceMembers(space);
  const members = candidates.filter((member) => connected.has(member.id));
  if (!members.length) return null;
  const epoch = await previewRedis().get(epochKey(space));
  return {
    members,
    fingerprint: createHash('sha256')
      .update(JSON.stringify([epoch, members.map((member) => member.id)]))
      .digest('hex'),
  };
}
export async function readJob(id: string): Promise<PreviewJob | null> {
  const raw = await previewRedis().hget(JOBS, id);
  return raw ? JSON.parse(raw) : null;
}
const saveJob = (job: PreviewJob) => previewRedis().hset(JOBS, job.id, JSON.stringify(job));
const egressClient = () => {
  const { livekit } = getConfig();
  return new EgressClient(livekit.url.replace(/^ws/, 'http'), livekit.key, livekit.secret);
};
export async function validJob(job: PreviewJob) {
  const conf = config();
  return (
    !!conf &&
    (conf.preview.storage ?? 's3') === (job.storage ?? 's3') &&
    job.status !== 'stopping' &&
    Date.now() - job.createdAt < 20 * 60_000 &&
    (await previewSnapshot(job.space))?.fingerprint === job.fingerprint
  );
}
export async function touchJob(id: string) {
  // Serialize against stop/replace so an old resource read cannot revive a stopped source.
  const original = await readJob(id);
  if (!original || Date.now() - original.lastViewedAt < 5000) return;
  await withMediaMember('__preview__', original.space, async () => {
    const job = await readJob(id);
    if (job && job.status !== 'stopping' && Date.now() - job.lastViewedAt >= 5000) {
      job.lastViewedAt = Date.now();
      await saveJob(job);
    }
  });
}
function rendererUrl(job: PreviewJob) {
  const url = new URL('api/v1/preview/render', config()!.base);
  url.searchParams.set('job', job.id);
  // Render capability is short lived and separate from any user session / LiveKit credentials.
  url.searchParams.set('key', job.key);
  return url.toString();
}
async function stopJob(
  job: PreviewJob,
  reason:
    | 'capacity'
    | 'replaced'
    | 'inactive'
    | 'cache'
    | 'idle'
    | 'stale-playlist'
    | 'expired'
    | 'invalid-source',
) {
  console.info('Stopping HLS preview', {
    reason,
    ageMs: Date.now() - job.createdAt,
    idleMs: Date.now() - job.lastViewedAt,
  });
  job.status = 'stopping';
  await saveJob(job); // Revoke playback before contacting Egress; failure retries on the next worker pass.
  const client = egressClient();
  // Also recover the job after an API crash between Egress acceptance and saving its id.
  const jobs = await client.listEgress({ active: true });
  for (const entry of jobs) {
    if (
      entry.egressId === job.egressId ||
      (entry.request.case === 'web' &&
        new URL(entry.request.value.url).searchParams.get('job') === job.id)
    )
      await client.stopEgress(entry.egressId);
  }
  const local = job.storage === 'local';
  await previewRedis().hset(
    local ? LOCAL_CLEANUP : CLEANUP,
    job.id,
    String(Date.now() + (local ? 30_000 : 120_000)),
  );
  await previewRedis().hdel(JOBS, job.id);
  await previewRedis().del(viewerKey(job.id), standbyKey(job.id));
}

// Only under pressure: leave unoccupied sources warm for quick swipes back otherwise.
// Never take a second room lock while holding the requested room's lock.
async function makeRoom(space: string, limit: number, preload: boolean) {
  return withMediaMember('__preview_capacity__', 'local', async () => {
    const jobs = Object.values(await previewRedis().hgetall(JOBS)).map(
      (raw) => JSON.parse(raw) as PreviewJob,
    );
    if (jobs.length < limit || jobs.some((job) => job.space === space)) return true;
    const eligible = (job: PreviewJob) =>
      job.storage === 'local' &&
      job.status === 'active' &&
      job.lastRequestedAt !== undefined &&
      Date.now() - job.lastRequestedAt >= 2000 &&
      (!preload || Date.now() - job.lastViewedAt >= 2000);
    // Exhaust empty sources before preempting any speculative stream.
    for (const allowStandby of preload ? [false] : [false, true]) {
      for (const candidate of jobs
        .filter(eligible)
        .sort((a, b) => a.lastViewedAt - b.lastViewedAt)) {
        const freed = await withMediaMember('__preview__', candidate.space, async () => {
          const job = await readJob(candidate.id);
          if (!job || !eligible(job) || (await previewRedis().scard(viewerKey(job.id))))
            return false;
          if (!allowStandby && (await previewRedis().scard(standbyKey(job.id)))) return false;
          await stopJob(job, 'capacity');
          return true;
        });
        if (freed) return true;
      }
    }
    return false;
  });
}

// One API writer. A slow LiveKit RPC keeps its reservation until it settles.
// Polls must not join the room lock queue or launch another encoder.
const pendingStarts = new Set<string>();
export async function pollPreview(space: string, preload: boolean) {
  if (pendingStarts.has(space)) return 'starting' as const;
  pendingStarts.add(space);
  const launch = ensurePreview(space, preload).finally(() => pendingStarts.delete(space));
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      launch,
      new Promise<'starting'>((resolve) => {
        timer = setTimeout(() => resolve('starting'), 1200);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

export async function ensurePreview(space: string, preload = false): Promise<PreviewJob | null> {
  const first = await tryPreview(space, preload);
  if (!first || !('fullAt' in first)) return first;
  if (!(await makeRoom(space, first.fullAt, preload))) return null;
  const retry = await tryPreview(space, preload);
  return retry && 'fullAt' in retry ? null : retry;
}

async function tryPreview(
  space: string,
  preload: boolean,
): Promise<PreviewJob | { fullAt: number } | null> {
  return withMediaMember('__preview__', space, async () => {
    const conf = config();
    if (preload && conf?.preview.storage !== 'local') return null;
    const snapshot = conf && (await previewSnapshot(space));
    if (!conf || !snapshot) return null;
    const jobs = Object.values(await previewRedis().hgetall(JOBS)).map(
      (raw) => JSON.parse(raw) as PreviewJob,
    );
    for (const job of jobs.filter((job) => job.space === space)) {
      let healthy =
        (job.storage ?? 's3') === (conf.preview.storage ?? 's3') &&
        job.status === 'active' &&
        Date.now() - job.createdAt < 20 * 60_000 &&
        snapshot.fingerprint === job.fingerprint;
      if (healthy && Date.now() - (job.healthCheckedAt || job.createdAt) > 30_000) {
        healthy =
          !!job.egressId &&
          (await egressClient().listEgress({ egressId: job.egressId, active: true })).some(
            (entry) => entry.status < 2,
          );
        job.healthCheckedAt = Date.now();
      }
      if (healthy) {
        job.lastViewedAt = Date.now();
        if (!preload && job.lastRequestedAt !== undefined) job.lastRequestedAt = job.lastViewedAt;
        await saveJob(job);
        return job;
      }
      await stopJob(job, 'replaced');
    }
    const local = conf.preview.storage === 'local';
    if (local && (await previewRedis().get('v1:preview:start-backoff'))) return null;
    if (local && !(await inspectCache(conf.preview.local).catch(() => false))) return null;
    const limit = Math.max(1, Math.min(20, conf.preview.maxSources));
    const job: PreviewJob = {
      id: randomUUID(),
      storage: conf.preview.storage ?? 's3',
      space,
      ...snapshot,
      key: randomBytes(32).toString('hex'),
      createdAt: Date.now(),
      lastViewedAt: Date.now(),
      status: 'starting',
    };
    // Reserve capacity atomically across spaces without serializing slow Egress calls.
    const reserved = await previewRedis().eval(
      "if redis.call('HLEN',KEYS[1]) >= tonumber(ARGV[1]) then return 0 end " +
        "return redis.call('HSET',KEYS[1],ARGV[2],ARGV[3])",
      1,
      JOBS,
      limit,
      job.id,
      JSON.stringify(job),
    );
    if (reserved !== 1) return local ? { fullAt: limit } : null;
    try {
      const s3 = local ? undefined : conf.s3;
      const result = await egressClient().startWebEgress(
        rendererUrl(job),
        {
          segments: new SegmentedFileOutput({
            disableManifest: local,
            filenamePrefix: local
              ? localPrefix(conf.preview.local, job.id)
              : `vocespace-preview/${job.id}/segment`,
            playlistName: 'index.m3u8',
            livePlaylistName: 'live.m3u8',
            segmentDuration: 1,
            output: s3
              ? {
                  case: 's3',
                  value: new S3Upload({
                    accessKey: s3.accessKey,
                    secret: s3.secretKey,
                    bucket: s3.bucket,
                    region: s3.region,
                    endpoint: conf.preview.s3Endpoint || '',
                    forcePathStyle: true,
                  }),
                }
              : undefined,
          }),
        },
        {
          awaitStartSignal: true,
          encodingOptions: new EncodingOptions({
            width: local ? 540 : 720,
            height: local ? 960 : 1280,
            framerate: 15,
            keyFrameInterval: 1,
            videoBitrate: local ? 600 : 1000,
            audioBitrate: 64,
          }),
        },
      );
      job.egressId = result.egressId;
      job.status = 'active';
      job.lastViewedAt = Date.now();
      if (local) job.lastRequestedAt = preload ? 0 : job.lastViewedAt;
      await saveJob(job);
      return job;
    } catch {
      // An uncertain RPC may have started a job. Keep it for worker reconciliation, never double start.
      job.status = 'stopping';
      await saveJob(job);
      if (local) {
        // Give the worker time to release resources. Existing sources still play.
        await previewRedis().set('v1:preview:start-backoff', '1', 'EX', 3);
        console.warn('HLS encoder start failed', { elapsedMs: Date.now() - job.createdAt });
        return null;
      }
      throw new Error('PREVIEW_START_FAILED');
    }
  });
}
export async function reconcilePreviews() {
  const jobs = Object.values(await previewRedis().hgetall(JOBS)).map(
    (raw) => JSON.parse(raw) as PreviewJob,
  );
  const conf = getConfig();
  const local = conf.preview.storage === 'local';
  const idle = local ? conf.preview.local.idleTimeoutSeconds * 1000 : 45_000;
  let capacity = true;
  if (local) {
    try {
      const redis = previewRedis();
      const ended = new Map(
        Object.entries(await redis.hgetall(LOCAL_CLEANUP)).map(([id, due]) => [id, Number(due)]),
      );
      const active = new Set(jobs.map((job) => job.id));
      const now = Date.now();
      capacity = await inspectCache(conf.preview.local, active, ended);
      for (const [id, due] of ended) {
        if (due <= now && !active.has(id)) await redis.hdel(LOCAL_CLEANUP, id);
      }
    } catch {
      capacity = false;
      console.error('Preview cache unavailable. Check mount and permissions.');
    }
  }
  await Promise.all(jobs.map(async (candidate) => {
    // A pending start owns the room lock. Reconcile it next tick, including
    // abandoned reservations after a restart (which have no in-process owner).
    if (pendingStarts.has(candidate.space)) return;
    try {
      await withMediaMember('__preview__', candidate.space, async () => {
        const job = await readJob(candidate.id);
        if (!job) return;
        if (job.status !== 'active') return stopJob(job, 'inactive');
        if (!capacity) return stopJob(job, 'cache');
        if (Date.now() - job.lastViewedAt > idle) return stopJob(job, 'idle');
        if (Date.now() - job.createdAt >= 20 * 60_000) return stopJob(job, 'expired');
        if (
          local &&
          job.storage === 'local' &&
          Date.now() - job.createdAt > 30_000 &&
          !(await playlistFresh(conf.preview.local, job.id))
        )
          return stopJob(job, 'stale-playlist');
        if (!(await validJob(job))) await stopJob(job, 'invalid-source');
      });
    } catch {
      /* Persisted stopping jobs retry; no capability or upstream error is logged. */
    }
  }));
  if (!local && conf.s3) {
    const storage = new S3Client({
      region: conf.s3.region,
      endpoint: conf.preview.s3Endpoint || undefined,
      forcePathStyle: true,
      credentials: { accessKeyId: conf.s3.accessKey, secretAccessKey: conf.s3.secretKey },
    });
    try {
      for (const [id, due] of Object.entries(await previewRedis().hgetall(CLEANUP))) {
        if (Number(due) > Date.now() || !/^[a-f0-9-]{36}$/.test(id)) continue;
        const objects = await storage.send(
          new ListObjectsV2Command({
            Bucket: conf.s3.bucket,
            Prefix: `vocespace-preview/${id}/`,
          }),
        );
        const keys =
          objects.Contents?.filter((object) => object.Key).map((object) => ({
            Key: object.Key!,
          })) || [];
        if (keys.length) {
          const deleted = await storage.send(
            new DeleteObjectsCommand({ Bucket: conf.s3.bucket, Delete: { Objects: keys } }),
          );
          if (deleted.Errors?.length) continue;
        }
        if (!objects.IsTruncated) await previewRedis().hdel(CLEANUP, id);
      }
    } finally {
      storage.destroy();
    }
  }
}
// Share in-flight storage reads only. Lease checks remain per request.
let pool: { key: string; client: S3Client } | undefined;
const pendingObjects = new Map<string, Promise<Uint8Array>>();
export async function previewObject(job: PreviewJob, name: string) {
  const conf = config();
  if (!conf || (job.storage ?? 's3') !== (conf.preview.storage ?? 's3'))
    throw new Error('PREVIEW_UNAVAILABLE');
  if (conf.preview.storage === 'local') return readLocalPreview(conf.preview.local, job.id, name);
  if (!conf.s3) throw new Error('PREVIEW_UNAVAILABLE');
  const bucket = conf.s3.bucket;
  const options = {
    region: conf.s3.region,
    endpoint: conf.preview.s3Endpoint || undefined,
    forcePathStyle: true,
    credentials: { accessKeyId: conf.s3.accessKey, secretAccessKey: conf.s3.secretKey },
  };
  const key = createHash('sha256')
    .update(JSON.stringify([options, conf.s3.bucket]))
    .digest('hex');
  if (pool?.key !== key) {
    pool?.client.destroy();
    pool = { key, client: new S3Client(options) };
  }
  const client = pool.client;
  const requestKey = [key, job.id, name].join('/');
  const pending = pendingObjects.get(requestKey);
  if (pending) return pending;
  const request = (async () => {
    const response = await client.send(
      new GetObjectCommand({ Bucket: bucket, Key: `vocespace-preview/${job.id}/${name}` }),
      { abortSignal: AbortSignal.timeout(8000) },
    );
    if (!response.Body || !response.ContentLength || response.ContentLength > 8 * 1024 * 1024)
      throw new Error('INVALID_PREVIEW_OBJECT');
    return await response.Body.transformToByteArray();
  })().finally(() => pendingObjects.delete(requestKey));
  pendingObjects.set(requestKey, request);
  return request;
}
export async function rendererDetails(job: PreviewJob) {
  const { livekit } = getConfig();
  const token = new AccessToken(livekit.key, livekit.secret, {
    identity: 'preview_main',
    ttl: Math.max(1, Math.ceil((job.createdAt + 20 * 60_000 - Date.now()) / 1000)),
  });
  token.addGrant({
    roomJoin: true,
    room: job.space,
    hidden: true,
    canSubscribe: true,
    canPublish: false,
    canPublishData: false,
  });
  return { serverUrl: livekit.url, token: await token.toJwt(), members: job.members };
}
