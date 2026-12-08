// @vitest-environment node
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Redis from 'ioredis';
import { planSpaceHeartbeat } from '@vocespace/server-core';
import { DEFAULT_SPACE_INFO, DEFAULT_PARTICIPANT_SETTINGS } from '@vocespace/domain/space';
const state = vi.hoisted(() => ({ redis: undefined as any, log: vi.fn(), record: vi.fn(), notify: vi.fn() }));
vi.mock('../services/api/lib/server/space-redis', () => ({ getSpaceRedisClient: () => state.redis }));
vi.mock('../services/api/lib/server/config', () => ({ getConfig: () => ({}) }));
vi.mock('../services/api/lib/server/legacy-space-manager', () => ({ SpaceManager: {
  addHeartbeatLog: state.log, addCleanupRecord: state.record,
} }));
vi.mock('../services/api/lib/realtime/server', () => ({ notifyParticipantReinit: state.notify }));
import { applyHeartbeatPlan, readHeartbeatSpace } from '../services/api/lib/server/heartbeat-storage';
import { reconcileSpaceHeartbeat } from '../services/api/lib/server/space-heartbeat';
let process: ChildProcess, directory: string;
beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'vocespace-heartbeat-'));
  const socket = join(directory, 'redis.sock');
  process = spawn('redis-server', ['--port', '0', '--unixsocket', socket, '--save', '', '--appendonly', 'no'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Isolated Redis startup timeout')), 5000);
    process.once('error', (error) => { clearTimeout(timer); reject(error); });
    process.stdout!.on('data', (chunk) => {
      if (String(chunk).toLowerCase().includes('ready to accept connections')) { clearTimeout(timer); resolve(); }
    });
  });
  state.redis = new Redis(socket);
});
afterAll(async () => {
  await state.redis?.quit();
  process?.kill('SIGTERM');
  if (directory) await rm(directory, { recursive: true, force: true });
});
beforeEach(async () => { await state.redis.flushdb(); });
const name = 'channel_test%C3%BC';
const now = Date.now();
function room(persistence = false) {
  const space = DEFAULT_SPACE_INFO(now - 100_000, true);
  space.persistence = persistence;
  space.ownerId = 'alice';
  space.participants.alice = { ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS),
    name: 'Alice', startAt: now - 90_000, online: true,
    auth: { platform: 'space', identity: 'owner' } };
  space.children[0].participants = ['alice'];
  return space;
}
async function save(space = room(), roomName = name) {
  await state.redis.set(`space:${roomName}`, JSON.stringify(space));
  await state.redis.sadd('space:list:', roomName);
  await state.redis.set(`space:date:records:${roomName}`, JSON.stringify({
    space: [{ start: space.startAt }], participants: { Alice: [{ start: now - 90_000 }] },
  }));
}
function media(members: any[] = [], exists = true) {
  return {
    listRooms: vi.fn(async () => exists ? [{ name }] : []),
    listParticipants: vi.fn(async () => members),
  } as any;
}
const member = (state = 2, identity = 'alice', kind = 0) =>
  ({ identity, state, kind, joinedAt: BigInt(Math.floor((now - 90_000) / 1000)) });
it('removes disconnected identities even if they are still listed, and closes history atomically', async () => {
  await save();
  await state.redis.set(`chat:${name}`, '[]');
  await reconcileSpaceHeartbeat(media([member(3)]));
  expect(await readHeartbeatSpace(name)).toBeNull();
  expect(await state.redis.smembers('space:list:')).toEqual([]);
  expect(await state.redis.get(`chat:${name}`)).toBeNull();
  const history = JSON.parse(await state.redis.get(`space:date:records:${name}`));
  expect(history.space[0].end).toBeGreaterThan(now - 1);
  expect(history.participants.Alice[0].end).toBeGreaterThan(now - 1);
  expect(state.record).toHaveBeenCalledWith(name, 1, 'ghost_room');
});
it('preserves active long-lived RTC connections regardless of duration or tracks', async () => {
  await save();
  await reconcileSpaceHeartbeat(media([member()]));
  expect((await readHeartbeatSpace(name))?.space.participants.alice.online).toBe(true);
  expect(state.record).not.toHaveBeenCalled();
});
it('cleans an empty business room even while LiveKit still lists the room', async () => {
  const space = room(); space.participants = {};
  await save(space);
  await reconcileSpaceHeartbeat(media());
  expect(await readHeartbeatSpace(name)).toBeNull();
});
it('keeps persistent room configuration and offline authenticated members without repeated cleanup', async () => {
  await save(room(true));
  await reconcileSpaceHeartbeat(media([], false));
  const result = (await readHeartbeatSpace(name))!.space;
  expect(result.persistence).toBe(true);
  expect(result.participants.alice.online).toBe(false);
  expect(result.children[0].participants).toEqual([]);
  await reconcileSpaceHeartbeat(media([], false));
  expect(state.record).toHaveBeenCalledTimes(1);
});
it('preserves even an empty persistent room after its last guest leaves', async () => {
  const space = room(true); space.participants.alice.auth = { platform: 'other', identity: 'guest' };
  await save(space);
  await reconcileSpaceHeartbeat(media());
  expect((await readHeartbeatSpace(name))!.space.participants).toEqual({});
});
it('does not treat a media RPC failure as absence or stop reconciling other rooms', async () => {
  await save(); await save(room(), 'other');
  const rtc = media();
  rtc.listRooms.mockImplementation(async (names?: string[]) => names ? names.map((name) => ({ name })) : [{ name }, { name: 'other' }]);
  rtc.listParticipants.mockImplementation(async (roomName: string) => {
    if (roomName === name) throw new Error('unavailable');
    return [];
  });
  await reconcileSpaceHeartbeat(rtc);
  expect(await readHeartbeatSpace(name)).not.toBeNull();
  expect(await readHeartbeatSpace('other')).toBeNull();
  expect(state.log.mock.calls.at(-1)?.[0]).toContain('失败 1');
});
it('rechecks LiveKit before deletion and preserves a participant who reconnected', async () => {
  await save(); const rtc = media();
  rtc.listParticipants.mockResolvedValueOnce([]).mockResolvedValueOnce([member()]);
  await reconcileSpaceHeartbeat(rtc);
  expect(await readHeartbeatSpace(name)).not.toBeNull();
  expect(state.record).not.toHaveBeenCalled();
});
it('rejects stale cleanup after a concurrent member or history write', async () => {
  await save(); const snapshot = (await readHeartbeatSpace(name))!;
  const plan = { remove: ['alice'], online: [], reinitialize: [], deleteSpace: true };
  const next = room(); next.participants.bob = { ...next.participants.alice, name: 'Bob' };
  await state.redis.set(`space:${name}`, JSON.stringify(next));
  expect(await applyHeartbeatPlan(name, snapshot, plan, now)).toBe(false);
  expect((await readHeartbeatSpace(name))!.space.participants.bob.name).toBe('Bob');
});
it('does not count a failed write as successful cleanup', async () => {
  await save(); const rtc = media();
  rtc.listParticipants.mockImplementation(async () => {
    const next = room(); next.startAt = Date.now();
    await state.redis.set(`space:${name}`, JSON.stringify(next));
    return [];
  });
  await reconcileSpaceHeartbeat(rtc);
  expect(state.record).not.toHaveBeenCalled();
  expect(state.log.mock.calls.at(-1)?.[0]).toContain('并发变化 1');
});
it('protects a fresh join and avoids reinitializing recorder/native observers', () => {
  const space = { startAt: now - 10_000, persistence: false, participants: {
    alice: { startAt: now - 10_000, online: true, retainOffline: false },
  } };
  expect(planSpaceHeartbeat(space, [], now)).toMatchObject({ remove: [], deleteSpace: false });
  const plan = planSpaceHeartbeat(space, [
    { identity: 'recorder', state: 'active', system: true },
    { identity: `native_${'a'.repeat(24)}`, state: 'active', system: false },
    { identity: 'web-user', state: 'active', system: false },
  ], now);
  expect(plan.reinitialize).toEqual(['web-user']);
});
it('stops mutation after worker lease loss', async () => {
  await save(); await reconcileSpaceHeartbeat(media(), () => false);
  expect(await readHeartbeatSpace(name)).not.toBeNull();
  expect(state.record).not.toHaveBeenCalled();
});
it('repairs stale offline flags when LiveKit confirms an active member', async () => {
  const space = room(true); space.participants.alice.online = false; await save(space);
  await reconcileSpaceHeartbeat(media([member()]));
  expect((await readHeartbeatSpace(name))!.space.participants.alice.online).toBe(true);
  expect(state.record).not.toHaveBeenCalled();
});

it('aborts an unresponsive LiveKit request and rejects instead of interpreting an empty room', async () => {
  const { createHeartbeatMedia } = await import('../services/api/lib/server/space-heartbeat');
  const signer = vi.spyOn((await import('../services/api/node_modules/livekit-server-sdk/dist/index.js')).RoomServiceClient.prototype, 'authHeader');
  signer.mockResolvedValue({ Authorization: 'fixture-only' });
  vi.useFakeTimers();
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation((_url, options) =>
    new Promise((_resolve, reject) => options?.signal?.addEventListener('abort', () => reject(new Error('aborted')))));
  try {
    const read = createHeartbeatMedia('https://media.invalid', 'fixture', 'fixture').listRooms();
    const assertion = expect(read).rejects.toThrow('aborted');
    await vi.advanceTimersByTimeAsync(15_001);
    await assertion;
    expect(fetchMock.mock.calls[0][1]?.signal?.aborted).toBe(true);
  } finally { fetchMock.mockRestore(); signer.mockRestore(); vi.useRealTimers(); }
});
