import { analytics } from '../../analytics';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AppState, Platform } from 'react-native';
import { createStandby } from '../standby-preview';
import { useVideoPlayer, type VideoPlayer } from 'expo-video';
import type { LocalSettings } from '../../settings/model';
import type { useConference } from './useConference';
import { createPreviewController } from '../preview-controller';

// Keep the lease active before the local worker's 15-second idle cutoff.
const RENEW_INTERVAL_MS = 8000;

function configure(player: VideoPlayer) {
  player.muted = true;
  player.timeUpdateEventInterval = 0.25;
  player.audioMixingMode = 'mixWithOthers';
  player.allowsExternalPlayback = false;
  player.staysActiveInBackground = false;
  // Real Egress segments can be ~1.5s. Leave enough room for two complete segments.
  player.bufferOptions = {
    preferredForwardBufferDuration: 4,
    waitsToMinimizeStalling: Platform.OS === 'ios',
    minBufferForPlayback: 0.65,
  };
}

export function useSpacePreview({
  model,
  space,
  adjacent,
  warmOnly = false,
  hidden = false,
  dragging = false,
  fastSwipe = false,
  active: enabled,
  preferences,
  join,
  inactiveReason = 'swipe',
}: {
  model: ReturnType<typeof useConference>;
  space?: string;
  adjacent?: string;
  warmOnly?: boolean;
  hidden?: boolean;
  dragging?: boolean;
  fastSwipe?: boolean;
  active: boolean;
  preferences: LocalSettings;
  join: (space: string, automatic?: boolean) => Promise<void>;
  inactiveReason?: 'swipe' | 'tab_change';
}) {
  const first = useVideoPlayer(null, configure);
  const second = useVideoPlayer(null, configure);
  const selected = useRef(first);
  const [visiblePlayer, setVisiblePlayer] = useState(first);
  const standby = useRef<ReturnType<typeof createStandby> | undefined>(undefined);
  const clearStandby = useCallback(async () => {
    const old = standby.current;
    standby.current = undefined;
    await old?.dispose();
  }, []);
  const latest = useRef({ model, join, preferences, hidden, enabled });
  latest.current = { model, join, preferences, hidden, enabled };
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  // Only a previously visible source may survive a tab change. Switching
  // between two other tabs must not extend the deadline or start another room.
  const [retained, setRetained] = useState<string>();
  const active = enabled && (!hidden || (!!space && retained === space));
  useEffect(() => {
    if (!enabled || !foreground || !space || (hidden && retained !== space)) {
      setRetained(undefined);
      return;
    }
    if (!hidden) {
      setRetained(space);
      return;
    }
    const expiry = setTimeout(() => setRetained(undefined), 20_000);
    return () => clearTimeout(expiry);
  }, [enabled, foreground, space, hidden, retained]);
  const recoveries = useRef(0);
  const [revision, retry] = useState(0);
  const [availability, setAvailability] = useState<'loading' | 'unavailable' | 'error' | 'ready'>(
    'loading',
  );
  const current = useRef<
    | {
        abort: AbortController;
        lease?: string;
        timer?: ReturnType<typeof setTimeout>;
        generation: number;
        frame: boolean;
        confirmed: boolean;
        player: VideoPlayer;
      }
    | undefined
  >(undefined);
  const recovery = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const queue = useRef(Promise.resolve());
  const stop = useCallback(async () => {
    clearTimeout(recovery.current);
    const previous = current.current;
    current.current = undefined;
    if (!previous) return queue.current;
    previous.abort.abort();
    clearTimeout(previous?.timer);
    if (previous?.lease)
      void latest.current.model.releasePreview(previous.lease).catch(() => undefined);
    const player = previous.player;
    player.muted = true;
    player.pause();
    // Clearing the native item cancels an in-flight AVAsset load. Waiting behind
    // that old load would block every subsequent card, including manual retry.
    queue.current = player.replaceAsync(null);
    await queue.current;
  }, []);
  const [controller] = useState(() =>
    createPreviewController({
      analytics,
      now: Date.now,
      stop: async () => {
        await Promise.all([stop(), clearStandby()]);
      },
      join: async (name, automatic) => {
        if (latest.current.enabled && !latest.current.hidden)
          await latest.current.join(name, automatic);
      },
    }),
  );
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const exitReason = useRef(inactiveReason);
  exitReason.current = inactiveReason;
  const cancel = useCallback(
    (reason: 'swipe' | 'background' | 'tab_change' = exitReason.current) => {
      controller.suspend(reason);
      void stop().catch(() => undefined);
    },
    [controller, stop],
  );
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      if (next !== 'active') {
        setRetained(undefined);
        cancel('background');
        void clearStandby().catch(() => undefined);
      }
      setForeground(next === 'active');
    });
    return () => subscription.remove();
  }, [cancel, clearStandby]);
  useEffect(() => {
    controller.pauseCountdown(hidden || dragging);
    const run = current.current;
    if (!run?.confirmed) return;
    if (hidden) run.frame = false;
    run.player.muted = hidden || preferences.previewMuted || fastSwipe;
  }, [controller, hidden, dragging, fastSwipe, preferences.previewMuted]);
  const mute = useRef(true);
  mute.current = hidden || preferences.previewMuted || fastSwipe;
  useEffect(
    () => () => {
      void clearStandby().catch(() => undefined);
    },
    [clearStandby],
  );
  useEffect(() => {
    recoveries.current = 0;
  }, [active, foreground, space]);
  useEffect(() => {
    if (!active || !space || !foreground || warmOnly) {
      cancel();
      return;
    }
    const warm = standby.current;
    const promoted = warm?.space === space ? warm.take() : undefined;
    if (promoted && warm) {
      selected.current = warm.player;
      standby.current = undefined;
    } else void clearStandby().catch(() => undefined);
    const player = selected.current;
    setVisiblePlayer(player);
    const run = {
      player,
      confirmed: false,
      abort: new AbortController(),
      generation: controller.activate(space, preferences.autoJoin, !!promoted),
      frame: false,
      lease: promoted,
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
    };
    current.current = run;
    setAvailability('loading');
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();
    let lastPosition = -1;
    const fail = (error: unknown) => {
      if (current.current !== run) return;
      clearTimeout(watchdog);
      player.pause();
      controller.fail(run.generation, error);
      setAvailability('error');
      void stop().catch(() => undefined);
    };
    const recover = (error: unknown) => {
      if (current.current !== run) return;
      if (latest.current.hidden) {
        setRetained(undefined);
        return;
      }
      if (recoveries.current >= 2) return fail(error);
      const delay = 500 * ++recoveries.current;
      clearTimeout(watchdog);
      controller.buffering(run.generation);
      setAvailability('loading');
      void stop().catch(() => undefined);
      recovery.current = setTimeout(() => retry((value) => value + 1), delay);
    };
    let resuming = false;
    const watch = () => {
      clearTimeout(watchdog);
      watchdog = setTimeout(
        () => {
          if (current.current !== run) return;
          if (resuming || lastPosition < 0) return recover(new Error('PREVIEW_STALLED'));
          // Keep the current item and its last frame during short network stalls.
          resuming = true;
          controller.buffering(run.generation);
          player.playbackRate = 1;
          player.play();
          watch();
        },
        lastPosition < 0 ? 12000 : 5000,
      );
    };
    const renew = async (retried = false) => {
      if (current.current !== run || !run.lease) return;
      try {
        await latest.current.model.renewPreview(run.lease, run.abort.signal);
        if (current.current === run)
          run.timer = setTimeout(() => {
            void renew();
          }, RENEW_INTERVAL_MS);
      } catch (error) {
        if (current.current !== run) return;
        const status = (error as { status?: number } | null)?.status;
        if (!retried && (!status || status >= 500)) {
          run.timer = setTimeout(() => void renew(true), 1500);
          return;
        }
        recover(error);
      }
    };
    const play = () => {
      if (current.current !== run) return;
      if (Platform.OS === 'ios') player.targetOffsetFromLive = 3;
      player.playbackRate = 1;
      player.muted = mute.current;
      run.confirmed = true;
      player.play();
      watch();
      setAvailability('ready');
      run.timer = setTimeout(() => void renew(), RENEW_INTERVAL_MS);
    };
    let unavailableCount = 0;
    const load = async () => {
      if (current.current !== run) return;
      try {
        watchdog = setTimeout(() => recover(new Error('PREVIEW_REQUEST_TIMEOUT')), 10000);
        const result = await latest.current.model.preview(space, run.abort.signal);
        if (current.current !== run) {
          if (result.status === 'ready')
            void latest.current.model.releasePreview(result.leaseId).catch(() => undefined);
          return;
        }
        clearTimeout(watchdog);
        if (result.status !== 'ready') {
          if (result.status === 'starting' && Date.now() - started > 25000)
            return recover(new Error('PREVIEW_START_TIMEOUT'));
          if (result.status === 'starting') unavailableCount = 0;
          setAvailability(result.status === 'starting' ? 'loading' : 'unavailable');
          run.timer = setTimeout(
            () => {
              void load();
            },
            result.status === 'starting' ? 500 : Math.min(5000, 500 * 2 ** unavailableCount++),
          );
          return;
        }
        run.lease = result.leaseId;
        // replaceAsync itself may hang before the first-frame watchdog starts.
        watchdog = setTimeout(() => recover(new Error('PREVIEW_LOAD_TIMEOUT')), 10000);
        queue.current = queue.current
          .catch(() => undefined)
          .then(async () => {
            if (current.current !== run) return;
            await player.replaceAsync({ uri: result.url, contentType: 'hls', useCaching: false });
            play();
          });
        await queue.current;
      } catch (error) {
        if (current.current !== run) return;
        clearTimeout(watchdog);
        const status = (error as { status?: number } | null)?.status;
        // A worker may still be finishing the previous source after stopEgress.
        // Give the next encoder time to start without spending player retries.
        if (!run.lease && status && status >= 500 && Date.now() - started < 25000) {
          run.timer = setTimeout(() => void load(), Math.min(4000, 1000 * 2 ** unavailableCount++));
          return;
        }
        recover(error);
      }
    };
    // Stability window avoids starting Egress while a page merely crosses the viewport.
    if (promoted) {
      watchdog = setTimeout(() => recover(new Error('PROMOTION_TIMEOUT')), 4000);
      void latest.current.model
        .promotePreview(promoted, run.abort.signal)
        .then(play)
        .catch(recover);
    } else {
      run.timer = setTimeout(() => void load(), 150);
    }
    const status = player.addListener('statusChange', ({ status, error }) => {
      if (status === 'error' && run.lease) recover(error);
    });
    const progress = player.addListener(
      'timeUpdate',
      ({ currentTime, currentOffsetFromLive, bufferedPosition }) => {
        if (
          current.current !== run ||
          !run.confirmed ||
          !Number.isFinite(currentTime) ||
          !player.playing
        )
          return;
        // A native view may miss the first-frame event. Advancing media time still
        // proves liveness, but only a rendered frame can start the join countdown.
        if (currentTime > lastPosition) {
          lastPosition = currentTime;
          resuming = false;
          watch();
        }
        if (!run.frame || player.status !== 'readyToPlay') return;
        // Avoid draining the last buffered segment on a slow network.
        const rate =
          Platform.OS !== 'ios' &&
          currentOffsetFromLive != null &&
          currentOffsetFromLive > 5 &&
          bufferedPosition - currentTime > 2.5
            ? 1.08
            : 1;
        if (player.playbackRate !== rate) player.playbackRate = rate;
        controller.progress(run.generation, currentTime);
      },
    );
    return () => {
      clearTimeout(watchdog);
      clearTimeout(recovery.current);
      status.remove();
      progress.remove();
      cancel();
    };
  }, [
    active,
    cancel,
    controller,
    foreground,
    warmOnly,
    preferences.autoJoin,
    revision,
    space,
    stop,
    clearStandby,
  ]);
  // Start speculative work only after the selected stream owns its active slot.
  const preheatExpired = useRef(false);
  useEffect(() => {
    preheatExpired.current = false;
    if (!warmOnly || !active || !foreground) return;
    const expiry = setTimeout(() => {
      preheatExpired.current = true;
      void clearStandby().catch(() => undefined);
    }, 20000);
    return () => clearTimeout(expiry);
  }, [warmOnly, active, foreground, clearStandby]);
  const target = hidden ? undefined : warmOnly ? space : adjacent;
  useEffect(() => {
    if (
      !active ||
      !foreground ||
      preheatExpired.current ||
      !target ||
      state.phase === 'joining' ||
      (!warmOnly && (!current.current?.confirmed || target === space))
    ) {
      void clearStandby().catch(() => undefined);
      return;
    }
    if (standby.current?.space !== target) {
      void clearStandby().catch(() => undefined);
      const spare = selected.current === first ? second : first;
      if (spare !== selected.current)
        standby.current = createStandby(target, spare, latest.current.model);
    }
  }, [
    active,
    foreground,
    target,
    warmOnly,
    availability,
    state.phase,
    space,
    first,
    second,
    clearStandby,
  ]);
  return {
    player: visiblePlayer,
    state,
    availability: state.phase === 'error' ? 'error' : availability,
    cancel,
    firstFrame: () => {
      if (
        !hidden &&
        current.current &&
        current.current.player === visiblePlayer &&
        current.current.confirmed &&
        state.space === space
      ) {
        current.current.frame = true;
        controller.firstFrame(current.current.generation);
      }
    },
    join: () => {
      if (!hidden) void controller.join();
    },
    retry: () => {
      recoveries.current = 0;
      retry((value) => value + 1);
    },
  };
}
