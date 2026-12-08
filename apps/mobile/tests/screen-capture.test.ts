import { expect, it, vi } from 'vitest';
import { publishConfirmedScreen } from '../src/conference/screen-capture';
function fixture() {
  const abort = new AbortController();
  const track = { mediaStreamTrack: { readyState: 'live' }, stop: vi.fn() };
  let confirm!: (value: boolean) => void;
  const waiting = new Promise<boolean>((resolve) => { confirm = resolve; });
  const ports = { signal: abort.signal, prepare: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockResolvedValue([track]), showPicker: vi.fn().mockResolvedValue(undefined),
    confirm: () => waiting, cancel: vi.fn(async () => { confirm(false); }),
    publish: vi.fn().mockResolvedValue(undefined), unpublish: vi.fn().mockResolvedValue(undefined) };
  return { abort, track, ports, confirm };
}
it('does not publish a live but unconfirmed iOS display track; cancellation stops it', async () => {
  const f = fixture();
  const pending = publishConfirmedScreen(f.ports);
  await vi.waitFor(() => expect(f.ports.showPicker).toHaveBeenCalled());
  expect(f.ports.publish).not.toHaveBeenCalled();
  f.confirm(false);
  await pending;
  expect(f.ports.publish).not.toHaveBeenCalled();
  expect(f.track.stop).toHaveBeenCalledOnce();
});
it('publishes only after actual capture confirmation', async () => {
  const f = fixture();
  const pending = publishConfirmedScreen(f.ports);
  f.confirm(true);
  await pending;
  expect(f.ports.publish).toHaveBeenCalledExactlyOnceWith(f.track);
  expect(f.track.stop).not.toHaveBeenCalled();
});
it('exit aborts pending confirmation and never publishes late tracks', async () => {
  const f = fixture();
  const pending = publishConfirmedScreen(f.ports);
  await vi.waitFor(() => expect(f.ports.showPicker).toHaveBeenCalled());
  f.abort.abort();
  await pending;
  expect(f.ports.publish).not.toHaveBeenCalled();
  expect(f.track.stop).toHaveBeenCalledOnce();
});
it('stops a track that ended between confirmation and publishing', async () => {
  const f = fixture();
  f.track.mediaStreamTrack.readyState = 'ended';
  f.confirm(true);
  await publishConfirmedScreen(f.ports);
  expect(f.ports.publish).not.toHaveBeenCalled();
  expect(f.track.stop).toHaveBeenCalledOnce();
});
