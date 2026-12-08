/** A native display track may be live before ReplayKit has obtained user consent. */
export async function publishConfirmedScreen<T extends { stop(): void; mediaStreamTrack: { readyState: string } }>(ports: {
  signal: AbortSignal;
  prepare(): Promise<void>;
  create(): Promise<T[]>;
  showPicker(): Promise<void>;
  confirm(): Promise<boolean>;
  cancel(): Promise<void>;
  publish(track: T): Promise<unknown>;
  unpublish(track: T): Promise<unknown>;
}) {
  let tracks: T[] = [];
  const abort = () => { void ports.cancel().catch(() => {}); };
  ports.signal.addEventListener('abort', abort, { once: true });
  let completed = false;
  try {
    if (ports.signal.aborted) return;
    await ports.prepare();
    if (ports.signal.aborted) return;
    tracks = await ports.create();
    if (ports.signal.aborted) return;
    await ports.showPicker();
    if (!(await ports.confirm()) || ports.signal.aborted) return;
    if (!tracks.length || tracks.some((track) => track.mediaStreamTrack.readyState !== 'live')) return;
    for (const track of tracks) {
      if (ports.signal.aborted) return;
      await ports.publish(track);
    }
    completed = !ports.signal.aborted;
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    if (!ports.signal.aborted && name !== 'NotAllowedError' && name !== 'AbortError') throw error;
  } finally {
    ports.signal.removeEventListener('abort', abort);
    await ports.cancel().catch(() => {});
    if (!completed) {
      await Promise.allSettled(tracks.map((track) => ports.unpublish(track)));
      tracks.forEach((track) => track.stop());
    }
  }
}
