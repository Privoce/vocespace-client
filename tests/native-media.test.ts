// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { SessionPrincipal } from '@vocespace/server-core';
import { createRequire } from 'node:module';

const { TrackSource } = createRequire(new URL('../services/api/package.json', import.meta.url))(
  'livekit-server-sdk',
);

const state = vi.hoisted(() => ({
  account: true,
  member: true,
  session: true,
  rtcSession: 'session',
  sources: [] as number[],
  afterGrant: () => {},
  update: vi.fn(),
  remove: vi.fn(),
}));
const principal: SessionPrincipal = {
  id: 'session', client: 'native', identities: { demo: 'native_guest' },
  expiresAt: Date.now() + 60_000,
};
vi.mock('../services/api/account/supabase', () => ({
  accountConfig: () => ({}),
  createSupabaseAccountProvider: () => ({ user: async (token: string) => {
    if (!state.account || token !== 'verified-account') throw new Error('Invalid account');
    return { id: 'account' };
  } }),
}));
vi.mock('../services/api/lib/server/config', () => ({
  getConfig: () => ({ livekit: { url: 'wss://rtc.invalid', key: 'test', secret: 'test' } }),
}));
vi.mock('../services/api/access', () => ({
  AccessError: class extends Error {
    constructor(public status: number, public code: string) { super(code); }
  },
}));
vi.mock('../services/api/lib/server/sessions', () => ({
  sessions: { read: async () => state.session ? principal : null },
}));
vi.mock('../services/api/lib/server/native-chat', () => ({
  requireNativeChatMember: async () => {
    if (!state.member) throw Object.assign(new Error('CHAT_MEMBERSHIP_REQUIRED'), { status: 403 });
    return { spaceName: 'demo', identity: 'native_guest' };
  },
}));
vi.mock('../services/api/lib/server/space-repository', () => ({
  spaceRepository: { get: async () => ({ ownerId: 'web_host', managers: [] }) },
}));
vi.mock('../services/api/lib/server/space-redis', () => ({
  getSpaceRedisClient: () => ({ get: async () => null, del: async () => 0 }),
}));
import { enableNativeMedia, revokeNativeMedia } from '../services/api/lib/server/native-media';

afterEach(() => vi.unstubAllGlobals());
beforeEach(() => {
  state.account = state.member = state.session = true;
  state.rtcSession = 'session';
  state.sources = [];
  state.afterGrant = () => {};
  // Exercise the real SDK's grant serialization, with no network or real RTC service.
  vi.stubGlobal('fetch', vi.fn(async (url: URL, options: RequestInit) => {
    const body = JSON.parse(String(options.body));
    const participant = () => ({
      identity: 'native_guest',
      metadata: JSON.stringify({ sessionId: state.rtcSession, nativeJoinId: 'join' }),
      permission: { canPublish: state.sources.length > 0, canPublishSources: state.sources },
    });
    if (url.pathname.endsWith('/ListParticipants'))
      return Response.json({ participants: [participant()] });
    if (url.pathname.endsWith('/UpdateParticipant')) {
      state.update(body);
      state.sources = (body.permission.canPublishSources || []).map(
        (source: string) => TrackSource[source],
      );
      state.afterGrant();
      return Response.json(participant());
    }
    if (url.pathname.endsWith('/RemoveParticipant')) {
      state.remove(body.room, body.identity);
      return Response.json({});
    }
    throw new Error(`Unexpected test RPC: ${url.pathname}`);
  }));
});

it.each(['microphone', 'camera', 'screen'] as const)(
  'grants an eligible confirmed member only the requested %s source without an invitation', async (device) => {
    const result = await enableNativeMedia('token', principal, 'join', device, '', device === 'microphone' ? undefined : 'verified-account');
    expect(result.sources).toEqual([device]);
    const source = { microphone: TrackSource.MICROPHONE, camera: TrackSource.CAMERA,
      screen: TrackSource.SCREEN_SHARE }[device];
    expect(state.sources).toEqual([source]);
    const request = state.update.mock.calls[0][0];
    expect(request).toMatchObject({ room: 'demo', identity: 'native_guest' });
    expect(request.permission).toMatchObject({ canPublish: true, canSubscribe: true });
    expect(request.permission.canPublishData).not.toBe(true);
    expect(request.permission.canUpdateMetadata).not.toBe(true);
  },
);

it('retains an existing microphone grant when screen sharing starts', async () => {
  state.sources = [TrackSource.MICROPHONE];
  const result = await enableNativeMedia('token', principal, 'join', 'screen', '', 'verified-account');
  expect(result.sources).toEqual(['microphone', 'screen']);
});

it.each(['membership', 'session', 'rtc'] as const)('rejects screen sharing with invalid %s', async (kind) => {
  if (kind === 'membership') state.member = false;
  if (kind === 'session') state.session = false;
  if (kind === 'rtc') state.rtcSession = 'another_session';
  await expect(enableNativeMedia('token', principal, 'join', 'screen', '', 'verified-account')).rejects.toThrow();
  expect(state.update).not.toHaveBeenCalled();
});

it('removes the RTC member if membership is revoked during the grant RPC', async () => {
  state.afterGrant = () => { state.member = false; };
  await expect(enableNativeMedia('token', principal, 'join', 'screen', '', 'verified-account')).rejects.toThrow();
  expect(state.remove).toHaveBeenCalledWith('demo', 'native_guest');
});

it('can stop sharing through moderation and lets the member explicitly start it again', async () => {
  await enableNativeMedia('token', principal, 'join', 'screen', '', 'verified-account');
  await revokeNativeMedia(principal, 'join', 'screen');
  expect(state.sources).toEqual([]);
  expect((await enableNativeMedia('token', principal, 'join', 'screen', '', 'verified-account')).sources)
    .toEqual(['screen']);
});

it.each(['camera', 'screen'] as const)('rejects guest %s even with an existing RTC grant or host invitation', async (device) => {
  state.sources = [TrackSource.MICROPHONE, TrackSource.CAMERA, TrackSource.SCREEN_SHARE];
  await expect(enableNativeMedia('token', principal, 'join', device, 'host-invite'))
    .rejects.toMatchObject({ code: 'MEDIA_LOGIN_REQUIRED' });
  expect(state.update).not.toHaveBeenCalled();
});
it('does not accept an unverified account token for video publishing', async () => {
  await expect(enableNativeMedia('token', principal, 'join', 'camera', '', 'forged'))
    .rejects.toThrow();
  expect(state.update).not.toHaveBeenCalled();
});
