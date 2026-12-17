// @vitest-environment node
import { expect, it, vi } from 'vitest';
const taskRecords = vi.hoisted(() => ({
  getHeartbeatLogs: vi.fn(async (limit: number) => Array.from({ length: limit }, (_, id) => ({
    id: String(id), timestamp: id, message: 'fixture heartbeat', type: 'info',
  }))),
  getTodayCleanupRecords: vi.fn(async () => ({ records: [], total: 0 })),
}));
vi.mock('../../services/api/lib/server/legacy-space-manager', () => ({ SpaceManager: taskRecords }));
vi.mock('../../services/api/lib/server/platform', () => ({ platformAPI: {} }));
vi.mock('../../services/api/lib/server/platform-token', () => ({
  generateToken: vi.fn(), getServerParticipantPlatformInfo: vi.fn(),
}));
vi.mock('../../services/api/lib/realtime/server', () => ({ notifyParticipantReinit: vi.fn() }));
import { DEFAULT_PARTICIPANT_SETTINGS, DEFAULT_SPACE_INFO } from '@vocespace/domain/space';
vi.mock('../../services/api/lib/server/config', () => ({ getConfig: () => ({}) }));
vi.mock('../../services/api/lib/server/host-authorization', () => ({ verifyHostToken: () => false }));
vi.mock('../../services/api/lib/server/sessions', () => ({
  sessions: { read: async () => null }, sessionToken: () => undefined,
}));
vi.mock('../../services/api/lib/server/space-repository', () => ({ spaceRepository: { get: vi.fn() } }));
vi.mock('../../services/api/lib/server/moderation', () => ({ isSpaceBlocked: () => false }));
import { authorizeRequest } from '../../services/api/access';
import { ApiRequest } from '../../services/api/http';
import { dashboardSnapshot } from '../../services/api/lib/server/dashboard-snapshot';
import { GET } from '../../services/api/handlers/space';
import { ContractError, parsePageLimit } from '@vocespace/contracts';

it('allows only the dedicated dashboard read without credentials', async () => {
  const request = new ApiRequest('http://localhost:3000/api/space?dashboard=true');
  expect(await authorizeRequest(request, '/api/space')).toBe(request);
  for (const query of ['all=true&detail=true', 'timeRecord=true', 'dashboard=true&all=true',
    'dashboard=true&clearHeartbeatLog=true', 'dashboard=true&flushdb=true']) {
    await expect(authorizeRequest(new ApiRequest(`http://localhost:3000/api/space?${query}`), '/api/space'))
      .rejects.toMatchObject({ status: 403 });
  }
  await expect(authorizeRequest(new ApiRequest('http://localhost:3000/api/space?dashboard=true', {
    method: 'POST',
  }), '/api/space')).rejects.toMatchObject({ status: 401 });
});

it('projects only display fields and times, excluding room and member secrets', () => {
  const space = DEFAULT_SPACE_INFO(0, true);
  space.ownerId = 'owner';
  space.participants.owner = { ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS), name: 'Alice', socketId: 'private-socket' };
  const snapshot = dashboardSnapshot({ demo: space }, { demo: {
    space: [{ start: 100, end: 200 }], participants: { Alice: [{ start: 100, end: 200 }] },
  } });
  expect(snapshot.spaces.demo.participants.owner).toMatchObject({ name: 'Alice', isOwner: true });
  expect(Object.keys(snapshot.spaces.demo).sort()).toEqual(['isRecording', 'participants']);
  expect(Object.keys(snapshot.spaces.demo.participants.owner).sort()).toEqual([
    'blur', 'isAuth', 'isGuest', 'isOwner', 'joinedAt', 'name', 'online', 'screenBlur', 'virtualEnabled', 'volume',
  ]);
  expect(JSON.stringify(snapshot)).not.toContain('private-socket');
  expect(snapshot.records.demo.space).toEqual([{ start: 100, end: 200 }]);
});

it('allows background task records without credentials but keeps mutations protected', async () => {
  for (const query of ['heartbeatLog=true&limit=200', 'cleanupRecords=true&page=1&pageSize=10']) {
    const request = new ApiRequest(`http://localhost:3000/api/space?${query}`);
    expect(await authorizeRequest(request, '/api/space')).toBe(request);
    await expect(authorizeRequest(new ApiRequest(request.url, { method: 'POST' }), '/api/space'))
      .rejects.toMatchObject({ status: 403 });
  }
  for (const query of ['clearHeartbeatLog=true', 'clearCleanupRecords=true',
    'heartbeatLog=true&clearHeartbeatLog=true', 'cleanupRecords=true&flushdb=true',
    'cleanupRecords=true&all=true', 'heartbeat=true', 'heartbeatLog=false']) {
    await expect(authorizeRequest(new ApiRequest(`http://localhost:3000/api/space?${query}`, {
      headers: { 'x-vocespace-request': '1' },
    }), '/api/space')).rejects.toMatchObject({ status: 403 });
  }
});

it('uses each current member session for online duration, not accumulated same-name history', () => {
  const room = DEFAULT_SPACE_INFO(1, true);
  room.participants.first = { ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS),
    name: 'Alice', online: true, startAt: 1_000 };
  room.participants.second = { ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS),
    name: 'Alice', online: true, startAt: 2_000 };
  room.participants.offline = { ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS),
    name: 'Alice', online: false, startAt: 100 };
  const result = dashboardSnapshot({ test: room }, { test: {
    space: [], participants: { Alice: [{ start: 1, end: 100 * 3600_000 }] },
  } });
  expect(result.spaces.test.participants.first.joinedAt).toBe(1_000);
  expect(result.spaces.test.participants.second.joinedAt).toBe(2_000);
  expect(result.spaces.test.participants.offline.joinedAt).toBeUndefined();
});

it('reads all 200 heartbeat records through authorization and the real handler without a token', async () => {
  const request = new ApiRequest('https://meeting.invalid/api/space?heartbeatLog=true&limit=200');
  const response = await GET(await authorizeRequest(request, '/api/space'));
  expect(response.status).toBe(200);
  expect((await response.json()).logs).toHaveLength(200);
  expect(taskRecords.getHeartbeatLogs).toHaveBeenCalledWith(200);
});

it.each(['0', '-1', '201', '1.5', 'NaN', 'abc'])(
  'rejects invalid heartbeat limit %s before querying storage', async (limit) => {
    const request = new ApiRequest(`https://meeting.invalid/api/space?heartbeatLog=true&limit=${limit}`);
    await expect(GET(await authorizeRequest(request, '/api/space'))).rejects.toBeInstanceOf(ContractError);
    expect(taskRecords.getHeartbeatLogs).not.toHaveBeenCalled();
  },
);

it('preserves default limits and the separate cleanup page size bound', async () => {
  expect(parsePageLimit(undefined)).toBe(50);
  expect(parsePageLimit('100')).toBe(100);
  expect(() => parsePageLimit('200')).toThrow(ContractError);
  const response = await GET(new ApiRequest('https://meeting.invalid/api/space?heartbeatLog=true'));
  expect((await response.json()).logs).toHaveLength(50);
  const cleanup = await GET(new ApiRequest('https://meeting.invalid/api/space?cleanupRecords=true&page=1&pageSize=10'));
  expect(cleanup.status).toBe(200);
  expect(taskRecords.getTodayCleanupRecords).toHaveBeenCalledWith(1, 10);
  await expect(GET(new ApiRequest('https://meeting.invalid/api/space?cleanupRecords=true&pageSize=200')))
    .rejects.toBeInstanceOf(ContractError);
});

it('skips body parsing for Dashboard GETs but still rejects malformed JSON writes', async () => {
  const url = 'https://meeting.invalid/api/conf?editor=true';
  const headers = { 'content-type': 'application/json', 'x-vocespace-request': '1' };
  const read = new ApiRequest(url, { headers });
  // The editor handler verifies the host token after the shared request guard.
  expect(await authorizeRequest(read, '/api/conf')).toBe(read);
  const write = new ApiRequest(url, { method: 'POST', headers, body: '{' });
  await expect(authorizeRequest(write, '/api/conf')).rejects.toMatchObject({
    status: 400, code: 'INVALID_JSON',
  });
});
