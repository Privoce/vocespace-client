vi.mock('expo-constants', () => ({ default: { expoConfig: { extra: {} } } }));
import { parseSettings } from '../src/settings/model';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({
  app: undefined as ((state: string) => void) | undefined,
  events: new Map<string, (event: any) => void>(),
  player: {
    replaceAsync: vi.fn().mockResolvedValue(undefined),
    play: vi.fn(),
    pause: vi.fn(),
    playing: true,
    status: 'readyToPlay',
    muted: true,
    addListener: vi.fn(),
  },
}));
vi.mock('react-native', () => ({
  Platform: { OS: 'ios' },
  AppState: {
    currentState: 'active',
    addEventListener: (_: string, callback: (state: string) => void) => {
      fake.app = callback;
      return { remove: vi.fn() };
    },
  },
}));
vi.mock('expo-video', () => ({ useVideoPlayer: () => fake.player }));
import { useSpacePreview } from '../src/conference/hooks/useSpacePreview';
beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  fake.events.clear();
  fake.player.replaceAsync.mockResolvedValue(undefined);
  fake.player.addListener.mockImplementation((event, listener) => {
    fake.events.set(event, listener);
    return { remove: () => fake.events.delete(event) };
  });
});
afterEach(() => vi.useRealTimers());
function setup() {
  const preview = vi.fn().mockResolvedValue({
    status: 'ready',
    leaseId: 'lease',
    url: 'https://api.test/preview/live.m3u8',
  });
  const releasePreview = vi.fn().mockResolvedValue(undefined);
  const renewPreview = vi.fn().mockResolvedValue(undefined);
  const join = vi.fn().mockResolvedValue(undefined);
  const model = { preview, releasePreview, renewPreview } as unknown as Parameters<
    typeof useSpacePreview
  >[0]['model'];
  const hook = renderHook(
    ({ space, active }) =>
      useSpacePreview({
        model,
        space,
        active,
        preferences: parseSettings('{"autoJoin":true,"previewMuted":true,"nickname":"Guest"}'),
        join,
      }),
    { initialProps: { space: 'A', active: true } },
  );
  return { ...hook, preview, releasePreview, join };
}
it('keeps playing beyond the legacy delay and unloads HLS only on manual join', async () => {
  const { result, join, releasePreview, unmount } = setup();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  await act(async () => {
    fake.events.get('timeUpdate')?.({ currentTime: 30 });
  });
  expect(result.current.state.phase).toBe('loading');
  act(() => result.current.firstFrame());
  for (let i = 0; i <= 40; i++)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
      fake.events.get('timeUpdate')?.({ currentTime: 30 + i / 4 });
    });
  expect(result.current.state.phase).toBe('playing');
  expect(join).not.toHaveBeenCalled();
  expect(releasePreview).not.toHaveBeenCalled();
  await act(async () => { result.current.join(); });
  expect(join).toHaveBeenCalledExactlyOnceWith('A');
  expect(fake.player.replaceAsync).toHaveBeenLastCalledWith(null);
  expect(releasePreview).toHaveBeenCalledWith('lease');
  unmount();
});
it('discards delayed A leases during A→B navigation and aborts playback on background', async () => {
  const { preview, releasePreview, rerender, result, join, unmount } = setup();
  let finish!: (value: unknown) => void;
  preview.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  const signal = preview.mock.calls[0][1] as AbortSignal;
  rerender({ space: 'B', active: true });
  expect(signal.aborted).toBe(true);
  await act(async () => {
    finish({ status: 'ready', leaseId: 'old', url: 'https://old.test/a.m3u8' });
  });
  expect(releasePreview).toHaveBeenCalledWith('old');
  expect(
    fake.player.replaceAsync.mock.calls.some(([source]) => source?.uri?.includes('old.test')),
  ).toBe(false);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
    result.current.firstFrame();
  });
  act(() => fake.app?.('background'));
  await act(async () => {
    await vi.advanceTimersByTimeAsync(30000);
  });
  expect(join).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe('idle');
  unmount();
});
it('keeps unavailable previews manual and cancels before a short swipe can start a source', async () => {
  const { preview, result, rerender, join, unmount } = setup();
  rerender({ space: 'A', active: false });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(400);
  });
  expect(preview).not.toHaveBeenCalled();
  preview.mockResolvedValue({ status: 'unavailable' });
  rerender({ space: 'A', active: true });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(16000);
  });
  expect(join).not.toHaveBeenCalled();
  await act(async () => {
    result.current.join();
  });
  expect(join).toHaveBeenCalledExactlyOnceWith('A');
  unmount();
});

it('releases a playing preview and prevents delayed auto-join when the meeting tab is hidden', async () => {
  const { result, rerender, releasePreview, join, unmount } = setup();
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  act(() => result.current.firstFrame());
  await act(async () => {
    fake.events.get('timeUpdate')?.({ currentTime: 0 });
    await vi.advanceTimersByTimeAsync(250);
    fake.events.get('timeUpdate')?.({ currentTime: 0.25 });
  });
  expect(result.current.state.phase).toBe('playing');
  await act(async () => {
    rerender({ space: 'A', active: false });
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20000);
  });
  expect(releasePreview).toHaveBeenCalledWith('lease');
  expect(fake.player.replaceAsync).toHaveBeenLastCalledWith(null);
  expect(join).not.toHaveBeenCalled();
  expect(result.current.state.phase).toBe('idle');
  unmount();
});
it('releases the lease and stops renewal when playback fails', async () => {
  const { result, releasePreview, unmount } = setup();
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  await act(async () => { fake.events.get('statusChange')?.({ status: 'error', error: new Error('HLS failed') }); });
  expect(result.current.availability).toBe('loading');
  expect(releasePreview).toHaveBeenCalledWith('lease');
  expect(fake.player.replaceAsync).toHaveBeenLastCalledWith(null);
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  expect(fake.player.play).toHaveBeenCalledTimes(2);
  expect(releasePreview).toHaveBeenCalledTimes(1);
  unmount();
});

it('keeps iOS at normal speed and allows manual join during a short stall', async () => {
  const { result, releasePreview, join, unmount } = setup();
  await act(async () => { await vi.advanceTimersByTimeAsync(300); });
  act(() => result.current.firstFrame());
  const tick = (bufferedPosition: number) => act(() =>
    fake.events.get('timeUpdate')?.({ currentTime: 10, currentOffsetFromLive: 5, bufferedPosition }),
  );
  tick(12);
  expect(result.current.player.playbackRate).toBe(1);
  tick(10.3);
  expect(result.current.player.playbackRate).toBe(1);
  await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
  expect(releasePreview).not.toHaveBeenCalled();
  expect(join).not.toHaveBeenCalled();
  await act(async () => { result.current.join(); });
  expect(join).toHaveBeenCalledExactlyOnceWith('A');
  await act(async () => { await vi.advanceTimersByTimeAsync(1500); });
  expect(releasePreview).toHaveBeenCalledExactlyOnceWith('lease');
  expect(fake.player.play).toHaveBeenCalledTimes(2);
  unmount();
});

it('stops automatic recovery after two retries and permits manual retry', async () => {
  const { result, preview, unmount } = setup();
  const advance = async (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  for (const delay of [500, 1000, 2000]) {
    await advance(300);
    act(() => fake.events.get('statusChange')?.({ status: 'error' }));
    await advance(delay);
  }
  expect(result.current.availability).toBe('error');
  expect(preview).toHaveBeenCalledTimes(3);
  act(() => result.current.retry());
  await advance(300);
  expect(preview).toHaveBeenCalledTimes(4);
  unmount();
});
