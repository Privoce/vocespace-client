import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApiError } from '@vocespace/client-sdk';
const fake = vi.hoisted(() => ({
  model: {} as any,
  toast: vi.fn(),
  copy: vi.fn(),
  toggle: vi.fn(),
  alert: vi.fn(),
  t: (key: string) => key,
}));
vi.mock('../src/config', () => ({ mobileConfig: { mobile: { apiUrl: 'https://meet.invalid/chat' } } }));
vi.mock('../src/analytics', () => ({ analytics: { track: vi.fn() } }));
vi.mock('../src/i18n', () => ({ useI18n: () => ({ t: fake.t }) }));
vi.mock('react-native', () => ({
  BackHandler: { addEventListener: () => ({ remove() {} }) },
  Clipboard: { setString: fake.copy },
  Alert: { alert: fake.alert },
}));
vi.mock('@livekit/react-native', () => ({ isTrackReference: () => false }));
vi.mock('@ant-design/react-native/lib/toast', () => ({
  default: { info: fake.toast, remove: vi.fn() },
}));
vi.mock('../src/conference/hooks/useMeetingRoom', () => ({ useMeetingRoom: () => fake.model }));
vi.mock('../src/conference/hooks/useRoomSettings', () => ({
  useRoomSettings: () => ({ t: fake.t }),
}));
import { useSharedMeetingRoom } from '../src/conference/hooks/useSharedMeetingRoom';
import { createMediaController } from '../src/conference/media-controller';
afterEach(cleanup);
it('keeps voice actionable and explains login on restricted guest video controls', () => {
  fake.model = {
    connection: 'connected',
    allTracks: [],
    participants: [],
    panel: 'stage',
    invitations: [],
    media: { sources: [], microphone: false, camera: false, screen: false },
    toggle: fake.toggle,
  };
  const conference = { state: {}, chat: { state: { connection: 'connected' } } } as any;
  const room = { raw: { name: 'demo' } } as any;
  const view = renderHook(() => useSharedMeetingRoom(conference, room));
  const mic = view.result.current.actions.find((a) => a.id === 'microphone')!;
  expect(mic.disabled).toBe(false);
  const screen = view.result.current.actions.find((a) => a.id === 'screen')!;
  expect(screen.disabled).toBe(false);
  expect(screen.label).not.toContain('邀请');
  expect(mic.label).not.toContain('邀请');
  expect(view.result.current.actions.find((a) => a.id === 'camera')!.label).not.toContain('邀请');
  act(() => screen.onPress());
  expect(screen.restricted).toBe(true);
  expect(fake.alert).toHaveBeenCalledWith('common.alert', 'native_settings.media_login_required');
  expect(fake.toggle).not.toHaveBeenCalledWith('screen');
  act(() => view.result.current.actions.find((a) => a.id === 'camera')!.onPress());
  expect(fake.toggle).not.toHaveBeenCalledWith('camera');
  act(() => mic.onPress());
  expect(fake.toggle).toHaveBeenCalledWith('microphone');
  fake.model.media = { ...fake.model.media, busy: 'microphone' };
  view.rerender();
  expect(view.result.current.actions[0].loading).toBe(true);
  expect(view.result.current.actions[1].disabled).toBe(true);
  fake.model.media = {
    ...fake.model.media,
    busy: undefined,
    error: new ApiError(403, 'MEDIA_INVITATION_REQUIRED', 'denied'),
  };
  view.rerender();
  expect(fake.toast).toHaveBeenCalledWith('native_settings.media_server_outdated', 3, undefined, false);
  expect(view.result.current.actions[0].disabled).toBe(false);
});
it.each(['microphone', 'camera', 'screen'] as const)(
  'authorizes an eligible member %s request before starting system capture',
  async (device) => {
    let enabled = false;
    let grant!: () => void;
    const authorize = vi.fn(() =>
      new Promise<{ sources: (typeof device)[]; invitations: [] }>((resolve) => {
        grant = () => resolve({ sources: [device], invitations: [] });
      }),
    );
    const capture = vi.fn(async (_device, value) => { enabled = value; });
    const controller = createMediaController({
      status: async () => ({ sources: [], invitations: [] }),
      authorize,
      capture,
      enabled: (source) => source === device && enabled,
    });
    const request = controller.toggle(device);
    await vi.waitFor(() => expect(authorize).toHaveBeenCalledWith(device, '', expect.any(AbortSignal)));
    expect(capture).not.toHaveBeenCalled();
    grant();
    await request;
    expect(capture).toHaveBeenCalledWith(device, true);
    expect(controller.getSnapshot()[device]).toBe(true);
  },
);
it('never captures without server authorization and can retry after the service is updated', async () => {
  let enabled = false;
  const denied = new ApiError(403, 'MEDIA_INVITATION_REQUIRED', 'denied');
  const authorize = vi
    .fn()
    .mockRejectedValueOnce(denied)
    .mockResolvedValue({ sources: ['microphone'], invitations: [] });
  const capture = vi.fn(async (_device, value) => {
    enabled = value;
  });
  const controller = createMediaController({
    status: async () => ({ sources: [], invitations: [] }),
    authorize,
    capture,
    enabled: () => enabled,
  });
  await controller.toggle('microphone');
  expect(capture).not.toHaveBeenCalled();
  expect(controller.getSnapshot().error).toBe(denied);
  await controller.toggle('microphone');
  expect(capture).toHaveBeenCalledWith('microphone', true);
  expect(controller.getSnapshot()).toMatchObject({
    microphone: true,
    busy: undefined,
    error: undefined,
  });
});

it('copies the public meeting link with the deployment prefix', async () => {
  fake.model = {
    connection: 'connected', allTracks: [], participants: [], panel: 'share',
    invitations: [], media: { sources: [] }, toggle: fake.toggle,
  };
  const conference = { state: { spaceName: 'a b' }, chat: { state: {} } } as any;
  const view = renderHook(() => useSharedMeetingRoom(conference, { raw: { name: 'demo' } } as any));
  await act(async () => { await view.result.current.share(); });
  expect(fake.copy).toHaveBeenCalledWith('https://meet.invalid/chat/a%20b');
  expect(view.result.current.shareError).toBe('phone_meeting.link_copied');
});
