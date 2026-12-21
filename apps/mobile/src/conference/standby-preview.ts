import type { VideoPlayer } from 'expo-video';
import type { useConference } from './hooks/useConference';

type Model = Pick<
  ReturnType<typeof useConference>,
  'preloadPreview' | 'releasePreview' | 'renewPreview'
>;

// Play silently without a VideoView so the live window advances while off screen.
// This slot never owns the join controller or a formal RTC session.
export function createStandby(space: string, player: VideoPlayer, model: Model) {
  const abort = new AbortController();
  const { signal } = abort;
  let lease: string | undefined;
  let loaded = false;
  let timer: ReturnType<typeof setTimeout>;
  let timeout: ReturnType<typeof setTimeout>;
  const release = (id: string) => void model.releasePreview(id).catch(() => undefined);
  const detach = () => {
    clearTimeout(timer);
    clearTimeout(timeout);
    abort.abort();
  };
  const dispose = async () => {
    if (signal.aborted) return;
    detach();
    if (lease) release(lease);
    player.muted = true;
    player.pause();
    await player.replaceAsync(null);
  };
  const tick = async () => {
    if (signal.aborted) return;
    timeout = setTimeout(() => void dispose().catch(() => undefined), 10000);
    try {
      if (lease) {
        if (player.status === 'error') throw new Error('PRELOAD_FAILED');
        await model.renewPreview(lease, signal);
      } else {
        const result = await model.preloadPreview(space, signal);
        if (signal.aborted) {
          if (result.status === 'ready') release(result.leaseId);
          return;
        }
        if (result.status !== 'ready') {
          timer = setTimeout(tick, result.status === 'starting' ? 500 : 4000);
          return;
        }
        lease = result.leaseId;
        player.muted = true;
        await player.replaceAsync({ uri: result.url, contentType: 'hls', useCaching: false });
        if (signal.aborted) return;
        player.playbackRate = 1;
        player.play();
        loaded = true;
      }
      if (!signal.aborted) timer = setTimeout(tick, 8000);
    } catch {
      if (!signal.aborted) await dispose().catch(() => undefined);
    } finally {
      clearTimeout(timeout);
    }
  };
  void tick();
  return {
    space,
    player,
    dispose,
    take() {
      if (
        !lease ||
        !loaded ||
        signal.aborted ||
        player.status === 'error' ||
        (player.currentOffsetFromLive ?? 0) > 8
      )
        return;
      detach();
      return lease;
    },
  };
}
