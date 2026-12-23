import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({
  os: 'android',
  spare: undefined as any,
  count: 0,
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
vi.mock('expo-video', async () => {
  const { useState } = await import('react');
  return {
    useVideoPlayer: (_source: unknown, initialize: (player: unknown) => void) => {
      return useState(() => {
        const p = fake.count++ % 2 ? (fake.spare ?? fake.player) : fake.player;
        initialize(p);
        return p;
      })[0];
    },
  };
});
import { analytics } from '../src/analytics';
import { useSpacePreview } from '../src/conference/hooks/useSpacePreview';
const model = { preview: vi.fn(), releasePreview: vi.fn(), renewPreview: vi.fn() };
const preferences = { autoJoin: false, previewMuted: true } as any;
const join = vi.fn();
const ready = { status: 'ready', leaseId: 'lease', url: 'https://test.invalid/live.m3u8' };
beforeEach(() => {
  vi.useFakeTimers();
  fake.player.replaceAsync.mockReset().mockResolvedValue(undefined);
  fake.os = 'android';
  fake.count = 0;
  fake.spare = undefined;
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

it('silently warms the first stream, swaps both players, and preserves the countdown on bounce', async () => {
  const spare = {
    ...fake.player,
    muted: true,
    play: vi.fn(),
    pause: vi.fn(),
    replaceAsync: vi.fn().mockResolvedValue(undefined),
  };
  fake.spare = spare;
  const dual = {
    ...model,
    preloadPreview: vi.fn(async (name: string) => ({ ...ready, leaseId: name })),
    promotePreview: vi.fn().mockResolvedValue(undefined),
  };
  const initialProps = { space: 'A', adjacent: 'B', warmOnly: true, dragging: false };
  const view = renderHook(
    (props) =>
      useSpacePreview({
        model: dual as any,
        preferences: { ...preferences, previewMuted: false, autoJoin: true },
        active: true,
        join,
        ...props,
      }),
    { initialProps },
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  expect(spare.muted).toBe(true);
  expect(spare.play).toHaveBeenCalledOnce();
  expect(view.result.current.state.phase).toBe('idle');
  const plaza = { ...initialProps, warmOnly: false };
  await act(async () => view.rerender(plaza));
  expect(view.result.current.player).toBe(spare);
  expect(spare.muted).toBe(false);
  expect(dual.preloadPreview.mock.calls.map((args) => args[0])).toEqual(['A', 'B']);
  act(() => view.result.current.firstFrame());
  const tick = async (n: number) =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(500);
      fake.progress({ currentTime: n });
    });
  await tick(1);
  await tick(1.5);
  const remaining = view.result.current.state.remainingMs;
  expect(remaining).toBe(9500);
  view.rerender({ ...plaza, dragging: true });
  for (let n = 2; n < 6; n++) await tick(n);
  view.rerender(plaza);
  await tick(6);
  expect(view.result.current.state.remainingMs).toBe(remaining);
  expect(spare.replaceAsync).toHaveBeenCalledTimes(1);
  await act(async () => view.rerender({ ...plaza, space: 'B', adjacent: 'C' }));
  expect(dual.promotePreview.mock.calls.map((args) => args[0])).toEqual(['A', 'B']);
  expect(view.result.current.player).toBe(fake.player);
  expect(spare.muted).toBe(true);
  expect(dual.releasePreview).toHaveBeenCalledWith('A');
  expect(dual.preview).not.toHaveBeenCalled();
  act(() => view.result.current.firstFrame());
  expect(analytics.track).toHaveBeenCalledWith(
    'space_preview',
    expect.objectContaining({ phase: 'playing', preload_hit: true, switch_ms: expect.any(Number) }),
  );
  await act(async () => view.unmount());
  expect(dual.releasePreview).toHaveBeenCalledWith('B');
  expect(dual.releasePreview).toHaveBeenCalledWith('C');

  expect(join).not.toHaveBeenCalled();
});

it('releases silent preheat after 20s on My meetings', async () => {
  fake.spare = { ...fake.player };
  const dual = { ...model, preloadPreview: vi.fn().mockResolvedValue(ready) };
  renderHook(() =>
    useSpacePreview({
      model: dual as any,
      preferences,
      space: 'A',
      active: true,
      warmOnly: true,
      join,
    }),
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(20500);
  });
  expect(model.releasePreview).toHaveBeenCalledExactlyOnceWith('lease');
  expect(join).not.toHaveBeenCalled();
});

it('falls back to active playback if another viewer claimed the speculative slot', async () => {
  fake.spare = { ...fake.player, play: vi.fn() };
  const dual = {
    ...model,
    preloadPreview: vi.fn().mockResolvedValue({ ...ready, leaseId: 'warm' }),
    promotePreview: vi.fn().mockRejectedValue({ status: 410 }),
  };
  model.preview.mockResolvedValue(ready);
  const view = renderHook(
    ({ warmOnly }) =>
      useSpacePreview({
        model: dual as any,
        preferences,
        space: 'A',
        active: true,
        warmOnly,
        join,
      }),
    { initialProps: { warmOnly: true } },
  );
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
  await act(async () => view.rerender({ warmOnly: false }));
  expect(dual.releasePreview).toHaveBeenCalledWith('warm');
  await act(async () => {
    await vi.advanceTimersByTimeAsync(500);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(150);
  });
  expect(model.preview).toHaveBeenCalledOnce();
  expect(view.result.current.availability).toBe('ready');
});

it('keeps only the muted current stream across tabs, then expires it after 20 seconds', async () => {
  model.preview.mockResolvedValue(ready);
  fake.spare = { ...fake.player, replaceAsync: vi.fn().mockResolvedValue(undefined) };
  const dual = {
    ...model,
    preloadPreview: vi.fn().mockResolvedValue({ ...ready, leaseId: 'neighbor' }),
  };
  const view = renderHook(
    ({ hidden }) => useSpacePreview({
      model: dual as any, preferences: { ...preferences, autoJoin: true, previewMuted: false },
      active: true, hidden, space: 'A', adjacent: 'B', join,
    }),
    { initialProps: { hidden: false } },
  );
  await act(async () => { await vi.advanceTimersByTimeAsync(200); });
  act(() => view.result.current.firstFrame());
  const player = view.result.current.player;
  expect(player.muted).toBe(false);
  await act(async () => view.rerender({ hidden: true }));
  expect(player.muted).toBe(true);
  expect(model.releasePreview).toHaveBeenCalledWith('neighbor');
  const advance = (seconds: number) => act(async () => {
    for (let i = 0; i < seconds * 2; i++) {
      await vi.advanceTimersByTimeAsync(500);
      fake.progress({ currentTime: Date.now() / 1000 });
    }
  });
  await advance(12);
  expect(join).not.toHaveBeenCalled();
  expect(model.releasePreview).not.toHaveBeenCalledWith('lease');
  await act(async () => view.rerender({ hidden: false }));
  expect(view.result.current.player).toBe(player);
  expect(player.muted).toBe(false);
  expect(model.preview).toHaveBeenCalledOnce();
  expect(fake.player.replaceAsync).toHaveBeenCalledOnce();
  await act(async () => view.rerender({ hidden: true }));
  await advance(20);
  expect(model.releasePreview).toHaveBeenCalledWith('lease');
  expect(fake.player.replaceAsync).toHaveBeenLastCalledWith(null);
  expect(view.result.current.state.phase).toBe('idle');
});

it('does not start a hidden preview or restore it behind a meeting', async () => {
  model.preview.mockResolvedValue(ready);
  const view = renderHook(
    (props) => useSpacePreview({ model: model as any, preferences, space: 'A', join, ...props }),
    { initialProps: { active: true, hidden: true } },
  );
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  expect(model.preview).not.toHaveBeenCalled();
  view.rerender({ active: true, hidden: false });
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  view.rerender({ active: true, hidden: true });
  view.rerender({ active: false, hidden: true });
  expect(model.releasePreview).toHaveBeenCalledWith('lease');
  view.rerender({ active: true, hidden: true });
  await act(async () => { await vi.advanceTimersByTimeAsync(500); });
  expect(model.preview).toHaveBeenCalledOnce();
});
