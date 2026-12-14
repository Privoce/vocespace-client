import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { createChatController } from '../../apps/mobile/src/chat/controller';
import { useAvoInteractions as useNativeAvo } from '../../apps/mobile/src/conference/hooks/useAvoInteractions';
import { useAvoInteractions as useWebAvo } from '../../apps/web/components/Participant/useAvoInteractions';
import { avoClick, sameInteractionRoom } from '../../services/api/realtime/avo-click';
import type { SpaceInfo } from '@vocespace/domain/space';
const web = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn(), emit: vi.fn() }));
vi.mock('@/lib/realtime/socket', () => ({ socket: web }));
afterEach(cleanup);
const info = { participants: { web: { name: 'Web' }, native: { name: 'Native' }, hidden: { name: 'Hidden' } },
  children: [{ name: 'private', participants: ['hidden'] }] } as unknown as SpaceInfo;
it('allows only existing targets in the same business room and constructs the canonical sender', () => {
  expect(avoClick(info, 'space', 'native', 'web')).toEqual({ space: 'space', senderId: 'native', senderName: 'Native', receiverId: 'web' });
  for (const target of ['hidden', 'missing', '__proto__', null, {}])
    expect(() => avoClick(info, 'space', 'native', target)).toThrow('INVALID_TARGET');
  expect(sameInteractionRoom(info, 'native', 'web')).toBe(true);
  expect(sameInteractionRoom(info, 'hidden', 'web')).toBe(false);
});
it('delivers Web and Native clicks in both directions without echoing received reactions', async () => {
  const handlers = new Map<string, (value: unknown) => void>();
  const nativeSocket = {
    connected: true,
    on: (event: string, handler: (value: unknown) => void) => handlers.set(event, handler),
    off: (event: string) => handlers.delete(event),
    connect: vi.fn(), disconnect: vi.fn(),
    timeout: () => ({ emitWithAck: vi.fn(async (event: string, value: any) => {
      expect(event).toBe('mouse_click');
      expect(value).toEqual({ space: 'space', receiverId: 'web' });
      const receive = web.on.mock.calls.find(([name]) => name === 'mouse_click_response')![1];
      receive(avoClick(info, value.space, 'native', value.receiverId));
      return { ok: true };
    }) }),
  };
  const chat = createChatController({ socket: () => nativeSocket, history: async () => [], newId: () => 'id' });
  chat.start({ joinId: 'join', identity: 'native', participantName: 'Native', roomName: 'space' });
  const room = { raw: { name: 'space', localParticipant: { identity: 'native' } }, getDirectory: () => ({ current: 'space', rooms: [{ name: 'space', participantIds: ['web', 'native'] }] }) };
  const mobile = renderHook(() => useNativeAvo(room as any, chat as any));
  const browser = renderHook(() => useWebAvo('space', 'web', ['web', 'native']));
  web.emit.mockImplementation((event, value) => handlers.get('mouse_click_response')?.(avoClick(info, value.space, 'web', value.receiverId)));
  act(() => browser.result.current.pop('native'));
  expect(mobile.result.current.pops.native).toBe(1);
  await act(async () => { expect(await chat.pop('web')).toBe(true); });
  expect(browser.result.current.pops.web).toBe(1);
  expect(web.emit).toHaveBeenCalledOnce();
  act(() => {
    handlers.get('mouse_click_response')?.({ space: 'other', senderId: 'web', receiverId: 'native' });
    handlers.get('mouse_click_response')?.({ space: 'space', senderId: 'hidden', receiverId: 'native' });
    handlers.get('mouse_click_response')?.({ space: 'space', senderId: 'native', receiverId: 'web' });
  });
  expect(mobile.result.current.pops).toEqual({ native: 1 });
  const previous = handlers.get('mouse_click_response')!;
  chat.stop();
  act(() => previous({ space: 'space', senderId: 'web', receiverId: 'native' }));
  expect(mobile.result.current.pops.native).toBe(1);
  expect(handlers.size).toBe(0);
  expect(await chat.pop('web')).toBe(false);
  browser.unmount();
  expect(web.off).toHaveBeenCalledWith('mouse_click_response', expect.any(Function));
});
