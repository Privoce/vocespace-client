import type { createMediaController } from './media-controller';
type Media = ReturnType<typeof createMediaController>;

/** One decision path for AppState, media changes and native dialog completion. */
export function createConferenceBackgroundPolicy(ports: {
  background(): boolean;
  systemInteraction(): boolean;
  media(): Media | undefined;
  leave(): Promise<unknown>;
}) {
  let disposed = false;
  let suspended: Media | undefined;
  let sharingVisit: Media | undefined;
  let leaving = false;
  const leave = () => {
    if (disposed || leaving) return;
    leaving = true;
    void ports.leave().finally(() => {
      leaving = false;
    });
  };
  return {
    check() {
      if (disposed) return;
      if (!ports.background()) {
        suspended = undefined;
        sharingVisit = undefined;
        return;
      }
      const media = ports.media();
      const current = media?.getSnapshot();
      // Remember why this background visit started, even while the system picker
      // owns the screen. A stopped/temporarily unpublished projection is not a
      // request to leave the meeting. Reset on foreground or a different Room.
      if (sharingVisit !== media) sharingVisit = undefined;
      if (media?.isScreenSharing() || current?.screen || current?.busy === 'screen')
        sharingVisit = media;
      if (ports.systemInteraction()) return;
      if (media && sharingVisit === media) {
        if (suspended === media) return;
        suspended = media;
        void media.suspendCameraAndMicrophone().catch(() => {
          if (!disposed && ports.background() && ports.media() === media) leave();
        });
      } else leave();
    },
    dispose() {
      disposed = true;
    },
  };
}
