/** Backgrounding is a media policy change, never an explicit leave request. */
export function createConferenceBackgroundPolicy(ports: {
  background(): boolean;
  systemInteraction(): boolean;
  room(): { setBackground(value: boolean): Promise<void> } | undefined;
  resume(): Promise<unknown>;
}) {
  let disposed = false;
  let previous: ReturnType<typeof ports.room>;
  let background: boolean | undefined;
  return {
    check() {
      if (disposed) return;
      const next = ports.background();
      const room = ports.room();
      if (next && ports.systemInteraction()) return;
      if (room === previous && next === background) return;
      previous = room;
      background = next;
      void room?.setBackground(next);
      if (!next) void ports.resume();
    },
    dispose() { disposed = true; },
  };
}
