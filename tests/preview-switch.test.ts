// @vitest-environment node
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Redis from 'ioredis';
import { normalizeConfiguration } from '@vocespace/config-node';

const state = vi.hoisted(() => ({
  directory: '',
  redis: undefined as Redis | undefined,
  start: vi.fn(),
  stop: vi.fn(),
}));
vi.mock('../services/api/lib/server/space-redis', () => ({
  getSpaceRedisClient: () => state.redis,
}));
vi.mock('../services/api/lib/server/config', () => ({
  getConfig: () =>
    normalizeConfiguration({
      preview: {
        enabled: true,
        rendererBaseUrl: 'https://test.invalid',
        storage: 'local',
        maxSources: 2,
        local: { directory: state.directory, minFreeDiskGB: 1 },
      },
      livekit: { key: 'fixture', secret: 'fixture', url: 'wss://test.invalid' },
    }),
}));
vi.mock('../services/api/lib/server/space-repository', () => ({
  spaceRepository: {
    get: async () => ({
      allowGuest: 'allow',
      children: [],
      participants: { user: { name: 'user' } },
    }),
  },
}));
vi.mock('../services/api/lib/server/live-space-presence', () => ({
  liveSpaceMembers: async () => new Set(['user']),
}));
vi.mock('../services/api/node_modules/livekit-server-sdk', () => ({
  EncodingOptions: class {},
  SegmentedFileOutput: class {},
  EgressClient: class {
    startWebEgress = state.start;
    stopEgress = state.stop;
    listEgress = async () =>
      state.start.mock.calls.map(([url]) => ({
        egressId: new URL(url).searchParams.get('job'),
        request: { case: 'web', value: { url } },
      }));
  },
}));
vi.mock('../services/api/native-auth', () => ({
  requireNative: async () => ({ token: 'one', principal: { id: 'one' } }),
}));
vi.mock('../services/api/lib/server/sessions', () => ({ sessions: {} }));
import { nativePreviewEndpoint } from '../services/api/native-preview';
import { ApiRequest } from '../services/api/http';

let child: ChildProcess;
beforeAll(async () => {
  state.directory = await mkdtemp(join(tmpdir(), 'vs-switch-'));
  const socket = join(state.directory, 'redis.sock');
  child = spawn('redis-server', [
    '--port',
    '0',
    '--unixsocket',
    socket,
    '--save',
    '',
    '--appendonly',
    'no',
  ]);
  await new Promise<void>((resolve, reject) => {
    child.once('error', reject);
    child.stdout!.on('data', (chunk) => {
      if (String(chunk).toLowerCase().includes('ready to accept connections')) resolve();
    });
  });
  state.redis = new Redis(socket);
  state.start.mockImplementation(async (url: string) => {
    const id = new URL(url).searchParams.get('job')!;
    const dir = join(state.directory, 'hls-' + id);
    await mkdir(dir);
    await writeFile(join(dir, 'live.m3u8'), '#EXTM3U\n#EXTINF:1,\nsegment_1.ts\n');
    return { egressId: id };
  });
});
afterAll(async () => {
  vi.restoreAllMocks();
  await state.redis?.quit();
  child?.kill('SIGTERM');
  if (state.directory) await rm(state.directory, { recursive: true, force: true });
});

async function request(session: string, spaceName: string, leaseId?: string) {
  const req = new ApiRequest('https://test.invalid/api/platform/preview', {
    method: leaseId ? 'DELETE' : 'POST',
    body: JSON.stringify({ spaceName, leaseId }),
  });
  return (
    await nativePreviewEndpoint(req, { token: session, principal: { id: session } as any })
  ).json();
}

it('reuses warm sources and reclaims only unoccupied slots, including superseded sessions', async () => {
  let now = Date.now();
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  const a = await request('one', 'A');
  const other = await request('two', 'A');
  expect(a.status).toBe('ready');
  expect(state.start).toHaveBeenCalledTimes(1);
  await request('one', 'A', a.leaseId);
  expect((await request('one', 'B')).status).toBe('ready');
  now += 2500;
  expect((await request('one', 'C')).status).toBe('unavailable');
  expect(state.stop).not.toHaveBeenCalled();
  await request('two', 'A', other.leaseId);
  expect((await request('one', 'C')).status).toBe('ready');
  expect(state.stop).toHaveBeenCalledExactlyOnceWith(
    new URL(state.start.mock.calls[0][0]).searchParams.get('job'),
  );
  // The new C lease superseded B, even without a DELETE from that viewer.
  expect((await request('one', 'D')).status).toBe('ready');
  expect(state.stop).toHaveBeenCalledTimes(2);
  expect(await state.redis!.hlen('v1:preview:jobs')).toBe(2);
  // Keep C occupied, then simulate the phone losing D's response before swiping to E.
  expect((await request('two', 'C')).status).toBe('ready');
  now += 2500;
  const next = await nativePreviewEndpoint(
    new ApiRequest('https://test.invalid/api/v1/native/preview', {
      method: 'POST',
      body: JSON.stringify({ spaceName: 'E' }),
    }),
  );
  expect((await next.json()).status).toBe('ready');
  expect(state.stop).toHaveBeenCalledTimes(3);
});

async function native(spaceName: string, preload = false, leaseId?: string) {
  const path = '/api/v1/native/preview' + (preload ? '/preload' : '');
  const req = new ApiRequest('https://test.invalid' + path, {
    method: leaseId ? 'PUT' : 'POST',
    body: JSON.stringify({ spaceName, leaseId }),
  });
  return (await nativePreviewEndpoint(req, undefined, preload)).json();
}

it('promotes the buffered lease in place and sacrifices standby before any active source', async () => {
  const redis = state.redis!;
  await redis.flushdb();
  const active = await native('A');
  const warm = await native('B', true);
  expect(warm.url).toContain('/api/v1/preview/media/');
  expect(await redis.exists('v1:preview:lease:' + active.leaseId)).toBe(1);
  expect((await request('two', 'C')).status).toBe('ready');
  expect(state.stop).toHaveBeenCalledOnce();
  await expect(native('B', true, warm.leaseId)).rejects.toMatchObject({ status: 410 });
  expect(await redis.exists('v1:preview:lease:' + active.leaseId)).toBe(1);
  expect((await native('D', true)).status).toBe('unavailable');
  const shared = await native('C', true);
  const count = state.start.mock.calls.length;
  expect((await native('C', true, shared.leaseId)).success).toBe(true);
  expect(state.start).toHaveBeenCalledTimes(count);
  expect(await redis.get('v1:preview:session:one')).toBe(shared.leaseId);
  expect(await redis.exists('v1:preview:lease:' + active.leaseId)).toBe(0);
  expect(await redis.exists('v1:preview:preload:one')).toBe(0);
  expect((await native('C', false, shared.leaseId)).success).toBe(true);
});

it('returns starting without queuing retries and releases unrelated idle jobs during a slow RPC', async () => {
  const redis = state.redis!;
  await redis.flushdb();
  const { reconcilePreviews } = await import('../services/api/preview/source');
  await native('idle');
  const [id, raw] = Object.entries(await redis.hgetall('v1:preview:jobs'))[0];
  await redis.hset('v1:preview:jobs', id, JSON.stringify({ ...JSON.parse(raw), lastViewedAt: 0 }));
  let fail!: (error: Error) => void;
  const pending = new Promise<never>((_, reject) => { fail = reject; });
  state.start.mockImplementationOnce(() => pending);
  try {
    expect((await native('slow', true)).status).toBe('starting');
    expect((await native('slow')).status).toBe('starting');
    await reconcilePreviews();
    expect(await redis.hexists('v1:preview:jobs', id)).toBe(0);
    expect(state.start).toHaveBeenCalledTimes(2);
  } finally {
    fail(new Error('no response'));
  }
  await vi.waitFor(async () => expect(await redis.exists('v1:preview:start-backoff')).toBe(1));
  expect((await native('slow')).status).toBe('unavailable');
  expect(state.start).toHaveBeenCalledTimes(2);
});
