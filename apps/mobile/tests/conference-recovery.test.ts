import { expect, it, vi } from 'vitest';
import { createConferenceController } from '../src/conference/controller';
function fixture() {
  let background = false;
  let disconnected!: (recoverable?: boolean) => void;
  let id = 0;
  const room = { connect: vi.fn().mockResolvedValue(undefined), subscribe: vi.fn().mockResolvedValue(undefined),
    disconnect: vi.fn().mockResolvedValue(undefined) };
  const prepare = vi.fn(async (spaceName, nickname, joinId, _signal, childRoom) => ({
    joinId, identity: joinId, spaceName, participantName: nickname, childRoom,
    roomName: spaceName, serverUrl: 'wss://rtc.invalid', participantToken: 'test',
  }));
  const controller = createConferenceController({
    ensureSession: async () => {}, prepare, confirm: async () => {}, leave: vi.fn().mockResolvedValue(undefined),
    createRoom: (callback) => { disconnected = callback; return room; },
    newId: () => `attempt-${++id}`, background: () => background,
  });
  return { controller, prepare, room, disconnected: (recoverable = true) => disconnected(recoverable),
    background(value: boolean) { background = value; if (value) controller.markBackground(); } };
}
it('retains a disconnected background meeting and rejoins the same child room on return', async () => {
  const f = fixture();
  await f.controller.join('demo', 'visitor', 'Room A');
  f.background(true);
  f.disconnected();
  expect(f.controller.getSnapshot().phase).toBe('joined');
  expect(f.room.disconnect).not.toHaveBeenCalled();
  f.background(false);
  await f.controller.resume();
  expect(f.prepare).toHaveBeenCalledTimes(2);
  expect(f.prepare.mock.calls[1].slice(0, 3)).toEqual(['demo', 'visitor', 'attempt-2']);
  expect(f.prepare.mock.calls[1][4]).toBe('Room A');
  expect(f.controller.getSnapshot().phase).toBe('joined');
});
it('never rejoins after a moderator removal or an explicit leave', async () => {
  const f = fixture();
  await f.controller.join('demo', 'visitor');
  f.background(true);
  f.disconnected(false);
  await vi.waitFor(() => expect(f.controller.getSnapshot().phase).toBe('idle'));
  f.background(false);
  await f.controller.resume();
  expect(f.prepare).toHaveBeenCalledOnce();
  await f.controller.join('demo', 'visitor');
  f.background(true);
  f.disconnected();
  await f.controller.leave();
  f.background(false);
  await f.controller.resume();
  expect(f.prepare).toHaveBeenCalledTimes(2);
});
it('a user leave during recovery cleanup cancels the automatic rejoin', async () => {
  const f = fixture();
  await f.controller.join('demo', 'visitor');
  f.background(true); f.disconnected(); f.background(false);
  let release!: () => void;
  f.room.disconnect.mockImplementationOnce(() => new Promise<void>((resolve) => { release = resolve; }));
  const recovery = f.controller.resume();
  await vi.waitFor(() => expect(f.room.disconnect).toHaveBeenCalled());
  const leave = f.controller.leave();
  release();
  await Promise.all([recovery, leave]);
  expect(f.prepare).toHaveBeenCalledOnce();
  expect(f.controller.getSnapshot().phase).toBe('idle');
});
