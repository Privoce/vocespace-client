import { afterEach, expect, it, vi } from 'vitest';

const events = vi.hoisted(() => new Map<string, (...args: unknown[]) => void>());
vi.mock('../services/api/node_modules/livekit-client', () => ({
  RoomEvent: {
    TrackSubscribed: 'attach',
    TrackUnsubscribed: 'detach',
    TrackMuted: 'mute',
    TrackUnmuted: 'unmute',
  },
  Track: { Kind: { Video: 'video' }, Source: { ScreenShare: 'share' } },
  Room: class {
    remoteParticipants = new Map([
      [
        'a',
        {
          trackPublications: new Map(),
          getTrackPublicationBySid: () => ({ isMuted: false }),
        },
      ],
    ]);
    on(event: string, callback: (...args: unknown[]) => void) {
      events.set(event, callback);
    }
    async connect() {}
    async disconnect() {}
  },
}));
afterEach(() => {
  window.dispatchEvent(new Event('pagehide'));
  document.body.replaceChildren();
  events.clear();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it.each([1, 3])(
  'gives a single share full width among %i participants and restores the grid',
  async (count) => {
    const tiles = document.createElement('main');
    tiles.id = 'tiles';
    document.body.append(tiles);
    const members = ['a', 'b', 'c'].slice(0, count).map((id) => ({ id, name: id }));
    vi.stubGlobal('fetch', async () => Response.json({ members }));
    await import('../services/api/preview/renderer');
    await vi.waitFor(() => expect(tiles.children.length).toBe(count));
    const columns = tiles.style.gridTemplateColumns;
    const video = document.createElement('video');
    video.play = vi.fn().mockResolvedValue(undefined);
    const track = { kind: 'video', source: 'share', attach: () => video, detach: () => [video] };
    events.get('attach')!(track, { trackSid: 's' }, { identity: 'a' });
    expect(tiles.style.gridTemplateColumns).toBe('minmax(0, 1fr)');
    expect(tiles.querySelectorAll('section:not([hidden])')).toHaveLength(1);
    expect(video.style.display).toBe('block');
    events.get('detach')!(track);
    expect(tiles.querySelectorAll('section:not([hidden])')).toHaveLength(count);
    expect(tiles.style.gridTemplateColumns).toBe(columns);
  },
);
