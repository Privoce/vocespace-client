import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({
  os: 'android',
  progress: vi.fn(),
  player: {
    status: 'readyToPlay',
    playbackRate: 1,
    playing: true,
    targetOffsetFromLive: 0,
    bufferOptions: {} as any,
    replaceAsync: vi.fn(),
    pause: vi.fn(),
    play: vi.fn(),
    addListener: vi.fn((event: string, callback: (data: unknown) => void) => {
      if (event === 'timeUpdate') fake.progress.mockImplementation(callback);
      return { remove: vi.fn() };
    }),
  },
}));
vi.mock('../src/analytics', () => ({ analytics: { track: vi.fn() } }));
vi.mock('react-native', () => ({
  Platform: {
    get OS() {
      return fake.os;
    },
  },
  AppState: { currentState: 'active', addEventListener: () => ({ remove: vi.fn() }) },
}));
vi.mock('expo-video', () => ({
  useVideoPlayer: (_source: unknown, initialize: (player: unknown) => void) => {
    initialize(fake.player);
    return fake.player;
  },
}));
import { useSpacePreview } from '../src/conference/hooks/useSpacePreview';
const model = { preview: vi.fn(), releasePreview: vi.fn(), renewPreview: vi.fn() };
const preferences = { autoJoin: false, previewMuted: true } as any;
const join = vi.fn();
const ready = { status: 'ready', leaseId: 'lease', url: 'https://test.invalid/live.m3u8' };
beforeEach(() => {
  vi.useFakeTimers();
  fake.player.replaceAsync.mockReset().mockResolvedValue(undefined);
  fake.os = 'android';
  model.renewPreview.mockReset().mockResolvedValue(undefined);
  model.preview.mockReset();
  model.releasePreview.mockReset().mockResolvedValue(undefined);
});
afterEach(async () => {
  await act(async () => cleanup());
  vi.useRealTimers();
});
it('polls a starting encoder every half second and plays as soon as a lease is ready', async () => {
  model.preview.mockResolvedValueOnce({ status: 'starting' }).mockResolvedValue(ready);
  renderHook(() =>
    useSpacePreview({ model: model as any, preferences, space: 'demo', active: true, join }),
  );
  expect(fake.player.bufferOptions).toEqual({
    preferredForwardBufferDuration: 4,
    waitsToMinimizeStalling: false,
    minBufferForPlayback: 0.65,
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  expect(model.preview).toHaveBeenCalledTimes(1);
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(fake.player.replaceAsync).toHaveBeenCalledWith({
    uri: ready.url,
    contentType: 'hls',
    useCaching: false,
  });
  expect(fake.player.play).toHaveBeenCalled();
  expect(join).not.toHaveBeenCalled();
});
it('releases a late lease after leaving the preview without starting playback', async () => {
  let finish!: (value: unknown) => void;
  model.preview.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      }),
  );
  const view = renderHook(
    ({ active }) =>
      useSpacePreview({ model: model as any, preferences, space: 'demo', active, join }),
    { initialProps: { active: true } },
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  await act(async () => view.rerender({ active: false }));
  expect(model.preview.mock.calls[0][1].aborted).toBe(true);
  await act(async () => finish(ready));
  expect(model.releasePreview).toHaveBeenCalledWith('lease');
  expect(fake.player.replaceAsync).not.toHaveBeenCalledWith(
    expect.objectContaining({ uri: ready.url }),
  );
});

it('keeps an iOS preview through buffering and a temporary renewal failure', async () => {
  fake.os = 'ios';
  model.preview.mockResolvedValue(ready);
  model.renewPreview.mockRejectedValueOnce(new Error('network'));
  const view = renderHook(() =>
    useSpacePreview({ model: model as any, preferences, space: 'demo', active: true, join }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  expect(fake.player.bufferOptions.waitsToMinimizeStalling).toBe(true);
  expect(fake.player.targetOffsetFromLive).toBe(3);
  await act(async () => {
    view.result.current.firstFrame();
    fake.progress({ currentTime: 1, currentOffsetFromLive: 6, bufferedPosition: 5 });
    await vi.advanceTimersByTimeAsync(6000);
  });
  expect(view.result.current.availability).toBe('ready');
  expect(fake.player.playbackRate).toBe(1);
  await act(async () => {
    fake.progress({ currentTime: 2 });
    await vi.advanceTimersByTimeAsync(3600);
  });
  expect(model.renewPreview).toHaveBeenCalledTimes(2);
  expect(model.releasePreview).not.toHaveBeenCalled();
  expect(fake.player.replaceAsync).toHaveBeenCalledTimes(1);
  expect(view.result.current.state.phase).toBe('playing');
  await act(async () => {
    await vi.advanceTimersByTimeAsync(6600);
  });
  expect(model.releasePreview).toHaveBeenCalledWith(ready.leaseId);
});

it('does not tear down advancing playback or autojoin if a native frame event is missed', async () => {
  model.preview.mockResolvedValue(ready);
  renderHook(() =>
    useSpacePreview({
      model: model as any,
      preferences: { ...preferences, autoJoin: true },
      space: 'demo',
      active: true,
      join,
    }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
    for (let i = 1; i <= 28; i++) {
      await vi.advanceTimersByTimeAsync(500);
      fake.progress({ currentTime: i / 2 });
    }
  });
  expect(join).not.toHaveBeenCalled();
  expect(fake.player.replaceAsync).toHaveBeenCalledTimes(1);
});

it('retries a busy encoder quickly without requiring a directory refresh', async () => {
  model.preview
    .mockResolvedValueOnce({ status: 'unavailable' })
    .mockRejectedValueOnce({ status: 503 })
    .mockResolvedValue(ready);
  renderHook(() =>
    useSpacePreview({ model: model as any, preferences, space: 'B', active: true, join }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(2800);
  });
  expect(model.preview).toHaveBeenCalledTimes(3);
  expect(fake.player.play).toHaveBeenCalled();
});

it('switches immediately even if the old native asset load has not completed', async () => {
  let finish!: () => void;
  fake.player.replaceAsync.mockImplementationOnce(
    () =>
      new Promise<void>((resolve) => {
        finish = resolve;
      }),
  );
  model.preview
    .mockResolvedValueOnce(ready)
    .mockResolvedValue({ ...ready, leaseId: 'second', url: 'https://test.invalid/b.m3u8' });
  const view = renderHook(
    ({ space }) => useSpacePreview({ model: model as any, preferences, space, active: true, join }),
    { initialProps: { space: 'A' } },
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  view.rerender({ space: 'B' });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  expect(model.releasePreview).toHaveBeenCalledWith('lease');
  expect(fake.player.replaceAsync).toHaveBeenLastCalledWith(
    expect.objectContaining({ uri: 'https://test.invalid/b.m3u8' }),
  );
  expect(fake.player.play).toHaveBeenCalledOnce();
  await act(async () => finish());
  expect(fake.player.play).toHaveBeenCalledOnce();
});

it('aborts an unresponsive preview request and retries automatically', async () => {
  model.preview.mockImplementationOnce(() => new Promise(() => {})).mockResolvedValue(ready);
  renderHook(() =>
    useSpacePreview({ model: model as any, preferences, space: 'A', active: true, join }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(10700);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(150);
  });
  expect(model.preview.mock.calls[0][1].aborted).toBe(true);
  expect(fake.player.play).toHaveBeenCalledOnce();
});
