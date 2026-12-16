// @vitest-environment node
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { normalizeConfiguration } from '@vocespace/config-node';
import { beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_PARTICIPANT_SETTINGS, DEFAULT_SPACE_INFO } from '@vocespace/domain/space';

const state = vi.hoisted(() => ({
  spaces: {} as Record<string, ReturnType<typeof DEFAULT_SPACE_INFO>>,
  rooms: vi.fn(),
  participants: vi.fn(),
  startEgress: vi.fn(),
  localDirectory: '',
  jobs: new Map<string, string>(),
  identities: {} as Record<string, string>,
}));
vi.mock('../../services/api/lib/server/config', () => ({ getConfig: () => ({
  livekit: { url: 'wss://rtc.invalid', key: 'fixture', secret: 'fixture' },
  preview: state.localDirectory ? normalizeConfiguration({ preview: {
    enabled: true, storage: 'local', rendererBaseUrl: 'https://preview.invalid',
    local: { directory: state.localDirectory, minFreeDiskGB: 1 },
  } }).preview : { enabled: true, maxSources: 2, rendererBaseUrl: 'https://preview.invalid' },
  s3: state.localDirectory ? undefined : { bucket: 'fixture', accessKey: 'fixture', secretKey: 'fixture', region: 'fixture' },
}) }));
vi.mock('../../services/api/node_modules/livekit-server-sdk', () => ({
  SegmentedFileOutput: class { constructor(options: object) { Object.assign(this, options); } },
  S3Upload: class {},
  EncodingOptions: class {},
  ParticipantInfo_State: { ACTIVE: 2 },
  RoomServiceClient: class {
    listRooms = state.rooms;
    listParticipants = state.participants;
  },
  EgressClient: class { startWebEgress = state.startEgress; },
}));
vi.mock('../../services/api/lib/server/space-repository', () => ({ spaceRepository: {
  // Simulate an unavailable/stale index: valid per-room data must still be discoverable.
  list: async () => { throw new Error('Redis room index is unavailable'); },
  get: async (name: string) => state.spaces[name] || null,
} }));
vi.mock('../../services/api/lib/server/space-redis', () => ({
  getSpaceRedisClient: () => ({
    get: async () => null,
    hgetall: async () => Object.fromEntries(state.jobs),
    hset: async (_key: string, id: string, value: string) => state.jobs.set(id, value),
    eval: async (_script: string, _count: number, _key: string, limit: number, id: string, value: string) => {
      if (state.jobs.size >= limit) return 0;
      state.jobs.set(id, value);
      return 1;
    },
  }),
}));
vi.mock('../../services/api/native-auth', () => ({
  requireNative: async () => ({ principal: { identities: state.identities } }),
}));
vi.mock('../../services/api/native-create', () => ({ nativeCreateEndpoint: vi.fn() }));
vi.mock('../../services/api/lib/server/native-chat', () => ({ requireNativeChatMember: vi.fn() }));

import { ApiRequest } from '../../services/api/http';
import { nativeSpacesEndpoint } from '../../services/api/native-directory';
import { ensurePreview, previewSnapshot } from '../../services/api/preview/source';

function space(...identities: string[]) {
  const value = DEFAULT_SPACE_INFO(0, true);
  value.allowGuest = 'allow';
  value.participants = Object.fromEntries(identities.map((id) => [id, {
    ...structuredClone(DEFAULT_PARTICIPANT_SETTINGS), name: id, online: true,
  }]));
  return value;
}
async function directory() {
  return (await nativeSpacesEndpoint(new ApiRequest('https://app.invalid/api/v1/native/spaces'))).json();
}
beforeEach(() => {
  state.jobs.clear();
  state.spaces = {};
  state.identities = {};
  state.rooms.mockReset().mockResolvedValue([]);
  state.participants.mockReset().mockResolvedValue([]);
  state.startEgress.mockClear();
});

it('omits Redis history, absent business rooms and empty meetings; counts only actual members', async () => {
  state.spaces = { old: space('stale'), live: space('present', 'stale'), empty: space('gone') };
  state.rooms.mockResolvedValue([{ name: 'live' }, { name: 'empty' }, { name: 'unregistered' }]);
  state.participants.mockImplementation(async (name: string) => name === 'live'
    ? [{ state: 2, kind: 0, identity: 'present' }, { state: 2, kind: 0, identity: 'unregistered' }, { state: 2, kind: 0, identity: 'preview_main', permission: { hidden: true } }]
    : []);
  expect(await directory()).toEqual([{ name: 'live', participantCount: 1, roomCount: 3 }]);
  expect(state.spaces.old.participants.stale).toBeDefined();
});

it('excludes a restricted live Space from the public plaza even for its owner', async () => {
  state.spaces = { restricted: { ...space('owner'), ownerId: 'owner', allowGuest: 'disable' } };
  state.identities = { restricted: 'owner' };
  state.rooms.mockResolvedValue([{ name: 'restricted' }]);
  state.participants.mockResolvedValue([{ state: 2, kind: 0, identity: 'owner' }]);
  expect(await directory()).toEqual([]);
});

it('discovers an active public Space by name without depending on the Redis listing index', async () => {
  state.spaces = { live: space('present') };
  state.rooms.mockResolvedValue([{ name: 'live' }]);
  state.participants.mockResolvedValue([{ state: 2, kind: 0, identity: 'present' }]);
  expect(await directory()).toEqual([{ name: 'live', participantCount: 1, roomCount: 3 }]);
});

it('ignores invalid historical Redis entries that have no current LiveKit room', async () => {
  Object.defineProperty(state.spaces, 'old', {
    enumerable: true,
    get: () => { throw new Error('Corrupt historical room'); },
  });
  expect(await directory()).toEqual([]);
});

it('does not fall back to Redis history when listing LiveKit rooms fails', async () => {
  state.spaces = { old: space('stale') };
  state.rooms.mockRejectedValue(new Error('media directory unavailable'));
  await expect(directory()).rejects.toThrow('media directory unavailable');
});

it('handles a room disappearing during discovery, but propagates media service failures', async () => {
  state.spaces = { live: space('present') };
  state.rooms.mockResolvedValue([{ name: 'live' }]);
  state.participants.mockRejectedValue(Object.assign(new Error('gone'), { code: 'not_found', status: 404 }));
  expect(await directory()).toEqual([]);
  state.participants.mockRejectedValue(new Error('media unavailable'));
  await expect(directory()).rejects.toThrow('media unavailable');
});

it('does not start an Egress or recreate a media room from stale business members', async () => {
  state.spaces = { old: space('stale') };
  state.participants.mockRejectedValue(Object.assign(new Error('gone'), { code: 'not_found', status: 404 }));
  expect(await ensurePreview('old')).toBeNull();
  expect(state.startEgress).not.toHaveBeenCalled();
});

it('previews only connected main-room members and invalidates the snapshot after they leave', async () => {
  const value = space('main', 'stale', 'public-child', 'private-child', 'hidden');
  value.children[0].participants = ['public-child'];
  value.children[1].participants = ['private-child'];
  value.children[1].isPrivate = true;
  state.spaces = { live: value };
  state.participants.mockResolvedValue([
    { state: 2, kind: 0, identity: 'main' }, { state: 2, kind: 0, identity: 'public-child' }, { state: 2, kind: 0, identity: 'private-child' },
    { state: 2, kind: 0, identity: 'hidden', permission: { hidden: true } },
  ]);
  expect((await previewSnapshot('live'))?.members).toEqual([{ id: 'main', name: 'main' }]);
  state.participants.mockResolvedValue([{ state: 2, kind: 0, identity: 'private-child' }]);
  expect(await previewSnapshot('live')).toBeNull();
});

it('excludes child-only rooms, recorders, disconnected and pending participants', async () => {
  const value = space('child', 'bot', 'recorder', 'joining', 'gone', 'user');
  value.children[0].participants = ['child'];
  state.spaces = { live: value, empty: space('user') };
  state.rooms.mockResolvedValue([{ name: 'live' }, { name: 'empty', numParticipants: 0 }]);
  const members = [
    { identity: 'child', state: 2, kind: 0 },
    { identity: 'bot', state: 2, kind: 1 },
    { identity: 'recorder', state: 2, kind: 0, permission: { recorder: true } },
    { identity: 'joining', state: 0, kind: 0 },
    { identity: 'gone', state: 3, kind: 0 },
  ];
  state.participants.mockResolvedValue(members);
  expect(await directory()).toEqual([]);
  expect(state.participants).toHaveBeenCalledOnce();
  expect(await previewSnapshot('live')).toBeNull();
  state.participants.mockResolvedValue([...members, { identity: 'user', state: 2, kind: 0 }]);
  expect(await directory()).toEqual([{ name: 'live', participantCount: 1, roomCount: 3 }]);
});

it('starts independent rooms concurrently while keeping the slot limit and a single source per room', async () => {
  state.spaces = { a: space('user'), b: space('user'), c: space('user') };
  state.participants.mockResolvedValue([{ identity: 'user', state: 2, kind: 0 }]);
  let release!: () => void;
  const cold = new Promise<void>((resolve) => { release = resolve; });
  state.startEgress.mockImplementationOnce(async () => {
    await cold;
    return { egressId: 'first' };
  }).mockResolvedValue({ egressId: 'second' });
  const first = ensurePreview('a');
  const same = ensurePreview('a');
  try {
    await vi.waitFor(() => expect(state.startEgress).toHaveBeenCalledOnce());
    expect((await ensurePreview('b'))?.egressId).toBe('second');
    expect(await ensurePreview('c')).toBeNull();
  } finally {
    release();
  }
  expect((await first)?.id).toBe((await same)?.id);
  expect(state.startEgress).toHaveBeenCalledTimes(2);
});

it('starts local HLS with a per-job container path and no S3 credentials or upload destination', async () => {
  state.spaces = { live: space('user') };
  state.participants.mockResolvedValue([{ identity: 'user', state: 2, kind: 0 }]);
  state.startEgress.mockResolvedValue({ egressId: 'local' });
  state.localDirectory = mkdtempSync(join(tmpdir(), 'vs-local-source-'));
  try {
    const job = await ensurePreview('live');
    expect(job?.storage).toBe('local');
    const { segments } = state.startEgress.mock.calls[0][1];
    expect(segments.filenamePrefix).toBe('/out/preview-cache/hls-' + job?.id + '/segment');
    expect(segments.livePlaylistName).toBe('live.m3u8');
    expect(segments.output).toBeUndefined();
  } finally {
    rmSync(state.localDirectory, { recursive: true, force: true });
    state.localDirectory = '';
  }
});
