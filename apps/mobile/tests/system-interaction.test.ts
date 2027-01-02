import { ApiError } from '@vocespace/client-sdk';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createSystemInteractionGuard } from '../src/ui/system-interaction';
import { createConferenceBackgroundPolicy } from '../src/conference/background-policy';
import { createMediaController } from '../src/conference/media-controller';
beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());
function fixture() {
  const guard = createSystemInteractionGuard();
  let background = false;
  const room = { setBackground: vi.fn().mockResolvedValue(undefined) };
  const resume = vi.fn().mockResolvedValue(undefined);
  const policy = createConferenceBackgroundPolicy({
    background: () => background, systemInteraction: guard.active, room: () => room, resume,
  });
  guard.subscribe(policy.check);
  return { guard, room, resume, policy, background(value: boolean) { background = value; policy.check(); } };
}
it('preserves the same room on every background visit and resumes on foreground', () => {
  const f = fixture();
  f.background(true);
  expect(f.room.setBackground).toHaveBeenCalledExactlyOnceWith(true);
  f.policy.check();
  expect(f.room.setBackground).toHaveBeenCalledTimes(1);
  f.background(false);
  expect(f.room.setBackground).toHaveBeenLastCalledWith(false);
  expect(f.resume).toHaveBeenCalledOnce();
});
it.each(['microphone', 'camera', 'screen', 'file'])(
  'does not race a %s permission dialog, then applies background media policy', async () => {
    const f = fixture();
    let finish!: () => void;
    const work = f.guard.run(() => new Promise<void>((resolve) => { finish = resolve; }));
    f.background(true);
    expect(f.room.setBackground).not.toHaveBeenCalledWith(true);
    finish();
    await work;
    await vi.advanceTimersByTimeAsync(1500);
    expect(f.room.setBackground).toHaveBeenCalledWith(true);
    f.background(false);
    expect(f.resume).toHaveBeenCalled();
  },
);
it('ignores late native dialog completion after disposal', async () => {
  const f = fixture();
  await f.guard.run(async () => { f.background(true); });
  f.policy.dispose();
  await vi.advanceTimersByTimeAsync(1500);
  expect(f.room.setBackground).not.toHaveBeenCalledWith(true);
});
it('pauses only camera in background and restores it without interrupting voice or sharing', async () => {
  const enabled = { microphone: true, camera: true, screen: true };
  const capture = vi.fn(async (device: keyof typeof enabled, value: boolean) => { enabled[device] = value; });
  const media = createMediaController({ status: async () => ({ sources: [], invitations: [] }),
    authorize: vi.fn(), enabled: (device) => enabled[device], capture });
  await media.setBackground(true);
  expect(enabled).toEqual({ microphone: true, camera: false, screen: true });
  await media.setBackground(false);
  expect(enabled).toEqual({ microphone: true, camera: true, screen: true });
  expect(capture.mock.calls.every(([device]) => device === 'camera')).toBe(true);
});
it('does not restore a camera revoked while backgrounded', async () => {
  let enabled = true;
  const capture = vi.fn(async (_device, value) => { enabled = value; });
  const media = createMediaController({ status: async () => ({ sources: [], invitations: [] }),
    authorize: vi.fn(), enabled: (device) => device === 'camera' && enabled, capture });
  await media.setBackground(true);
  await media.revoke('camera');
  await media.setBackground(false);
  expect(enabled).toBe(false);
  expect(capture.mock.calls.some(([, value]) => value === true)).toBe(false);
});
it('does not re-open a camera when its permission request was denied while going to background', async () => {
  let finish!: () => void;
  const capture = vi.fn((device, value) => device === 'camera' && value
    ? new Promise<void>((resolve) => { finish = resolve; }) : Promise.resolve());
  const media = createMediaController({ status: async () => ({ sources: [], invitations: [] }),
    authorize: async () => ({ sources: ['camera'], invitations: [] }), enabled: () => false, capture });
  const pending = media.toggle('camera');
  await vi.waitFor(() => expect(capture).toHaveBeenCalledWith('camera', true));
  const background = media.setBackground(true);
  finish();
  await Promise.all([pending, background]);
  await media.setBackground(false);
  expect(capture.mock.calls.filter(([device, enabled]) => device === 'camera' && enabled)).toHaveLength(1);
});
it('disabling camera before backgrounding does not turn it back on when returning', async () => {
  let enabled = true;
  let finish!: () => void;
  const capture = vi.fn(async (_device, value) => {
    if (!value && enabled) await new Promise<void>((resolve) => { finish = resolve; });
    enabled = value;
  });
  const media = createMediaController({ status: async () => ({ sources: [], invitations: [] }),
    authorize: vi.fn(), enabled: (device) => device === 'camera' && enabled, capture });
  const pending = media.toggle('camera');
  await vi.waitFor(() => expect(capture).toHaveBeenCalled());
  const background = media.setBackground(true);
  finish();
  await Promise.all([pending, background]);
  await media.setBackground(false);
  expect(enabled).toBe(false);
  expect(capture.mock.calls.some(([, value]) => value)).toBe(false);
});

it('waits for guest RTC recovery and retries status without requesting device access', async () => {
  let connected = true;
  const status = vi.fn()
    .mockRejectedValueOnce(new ApiError(409, 'RTC_NOT_CONNECTED', 'not connected'))
    .mockResolvedValue({ sources: ['microphone'], invitations: [] });
  const capture = vi.fn();
  const authorize = vi.fn();
  const media = createMediaController({
    connected: () => connected, status, capture, authorize,
    enabled: (device) => device === 'microphone',
  });
  await media.setBackground(true);
  await vi.advanceTimersByTimeAsync(180_000);
  connected = false;
  await media.refresh();
  await media.setBackground(false);
  await media.refresh();
  expect(status).not.toHaveBeenCalled();
  connected = true;
  await media.setBackground(false, true);
  expect(status).toHaveBeenCalledOnce();
  expect(media.getSnapshot().error).toBeUndefined();
  await vi.advanceTimersByTimeAsync(1000);
  expect(status).toHaveBeenCalledTimes(2);
  expect(media.getSnapshot()).toMatchObject({ sources: ['microphone'], microphone: true });
  expect(capture).not.toHaveBeenCalled();
  expect(authorize).not.toHaveBeenCalled();
});

it('ignores stale guest status failures and cancels pending retries on exit', async () => {
  let reject!: (error: Error) => void;
  const status = vi.fn()
    .mockImplementationOnce(() => new Promise((_, fail) => { reject = fail; }))
    .mockRejectedValue(new ApiError(503, 'UNAVAILABLE', 'unavailable'));
  const media = createMediaController({
    status, capture: vi.fn(), authorize: vi.fn(), enabled: () => false,
  });
  const pending = media.refresh();
  await media.setBackground(true);
  reject(new ApiError(403, 'FORBIDDEN', 'stale'));
  await pending;
  await media.setBackground(false);
  await vi.advanceTimersByTimeAsync(10);
  expect(media.getSnapshot().error).toBeUndefined();
  await media.stop();
  await vi.advanceTimersByTimeAsync(5000);
  expect(status).toHaveBeenCalledTimes(2);
});
