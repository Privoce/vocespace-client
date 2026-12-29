import { analyticsError } from '@vocespace/contracts';
import type { Analytics } from '@vocespace/client-sdk';
export interface PreviewState {
  space?: string;
  phase: 'idle' | 'loading' | 'playing' | 'joining' | 'error';
  error?: unknown;
}
interface PreviewPorts {
  analytics?: Analytics;
  now(): number;
  stop(): Promise<void>;
  join(space: string): Promise<void>;
}
/** Media readiness is supplied by the preview player, never by an RTC prejoin connection. */
export function createPreviewController(ports: PreviewPorts) {
  let state: PreviewState = { phase: 'idle' };
  let version = 0;
  let startedAt = 0;
  let lastProgressAt: number | undefined;
  let previousPosition: number | undefined;
  let totalPlayingMs = 0;
  let trackedPlaying = false;
  let paused = false;
  let preloadHit = false;
  let switched = false;
  let terminal = true;
  const playing = () => {
    if (trackedPlaying || terminal) return;
    trackedPlaying = true;
    ports.analytics?.track('space_preview', {
      phase: 'playing',
      preload_hit: preloadHit,
      ...(switched ? { switch_ms: ports.now() - startedAt } : {}),
      elapsed_ms: ports.now() - startedAt,
      source: 'plaza',
      valid_play_seconds: 0,
    });
  };
  const finish = (reason: string, error?: unknown) => {
    if (terminal) return;
    terminal = true;
    if (trackedPlaying || reason === 'error')
      ports.analytics?.track('space_preview', {
        phase: reason === 'error' ? 'failure' : 'ended',
        source: 'plaza',
        end_reason: reason,
        valid_play_seconds: totalPlayingMs / 1000,
        ...(reason === 'error' ? { error_code: analyticsError(error) } : {}),
      });
  };
  let allowed = true;
  let joinFlight: Promise<void> | undefined;
  const listeners = new Set<() => void>();
  const set = (patch: Partial<PreviewState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };
  const resetPlayback = () => {
    lastProgressAt = undefined;
    previousPosition = undefined;
  };
  const join = () => {
    if (joinFlight || !allowed || !state.space || state.phase === 'joining') return joinFlight;
    const space = state.space;
    const generation = version;
    finish('join');
    set({ phase: 'joining' });
    joinFlight = (async () => {
      try {
        // The player must be fully released before the formal RTC acquires audio/video resources.
        await ports.stop();
        if (!allowed || generation !== version || state.space !== space) return;
        await ports.join(space);
      } catch (error) {
        if (generation === version) set({ phase: 'error', error });
      }
    })().finally(() => {
      joinFlight = undefined;
    });
    return joinFlight;
  };
  return {
    getSnapshot: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    firstFrame(generation: number) {
      if (generation === version && allowed) playing();
    },
    pauseProgress(value: boolean) {
      if (paused === value) return;
      paused = value;
      previousPosition = undefined;
      lastProgressAt = undefined;
    },
    activate(space: string, hit = false) {
      switched = !!state.space && state.space !== space;
      preloadHit = hit;
      finish('swipe');
      startedAt = ports.now();
      trackedPlaying = false;
      terminal = false;
      totalPlayingMs = 0;
      version++;
      allowed = true;
      resetPlayback();
      set({ space, phase: 'loading', error: undefined });
      return version;
    },
    /** An obscuring dialog, inactive App or tab exit invalidate late player callbacks. */
    suspend(reason: 'swipe' | 'background' | 'tab_change' = 'swipe') {
      finish(reason);
      version++;
      allowed = false;
      resetPlayback();
      set({ phase: 'idle' });
    },
    progress(generation: number, positionSeconds: number) {
      if (
        paused ||
        generation !== version ||
        !allowed ||
        state.phase === 'joining' ||
        state.phase === 'error'
      )
        return;
      if (!Number.isFinite(positionSeconds)) return;
      const now = ports.now();
      if (
        previousPosition !== undefined &&
        positionSeconds > previousPosition &&
        lastProgressAt !== undefined
      ) {
        // A stalled player must not accumulate wall-clock time in playback metrics.
        if (now - lastProgressAt > 1000) {
          resetPlayback();
        } else {
          const delta = Math.min(now - lastProgressAt, (positionSeconds - previousPosition) * 1000);
          totalPlayingMs += delta;
        }
      }
      if (previousPosition !== undefined && positionSeconds <= previousPosition) return;
      previousPosition = positionSeconds;
      lastProgressAt = now;
      if (state.phase !== 'playing') set({ phase: 'playing' });
    },
    buffering(generation: number) {
      if (generation !== version || !allowed || state.phase === 'joining') return;
      resetPlayback();
      set({ phase: 'loading' });
    },
    fail(generation: number, error: unknown) {
      if (generation === version && allowed && state.phase !== 'joining') {
        resetPlayback();
        finish('error', error);
        set({ phase: 'error', error });
      }
    },
    join,
  };
}
