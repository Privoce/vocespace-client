// @vitest-environment node
import { createServer } from 'node:http';
import { io as connect, type Socket } from 'socket.io-client';
import { expect, it, vi } from 'vitest';
import { startRealtime } from '../services/api/realtime/server';
const fixture = vi.hoisted(() => ({
  revoked: false,
  info: { participants: { native: { name: 'Native' }, web: { name: 'Web' }, hidden: { name: 'Hidden' } },
    children: [{ name: 'private', participants: ['hidden'] }] },
}));
vi.mock('../services/api/lib/server/config', () => ({ getConfig: () => ({ deployment: { basePath: '', publicOrigin: 'http://localhost' } }) }));
vi.mock('../services/api/lib/server/sessions', () => ({
  sessionToken: (headers: Headers) => headers.get('authorization')?.replace('Bearer ', ''),
  sessions: { read: async (id: string) => id ? { id, client: id === 'native' ? 'native' : 'web', identities: { space: id } } : undefined },
}));
vi.mock('../services/api/lib/server/native-chat', () => ({ requireNativeChatMember: async () => {
  if (fixture.revoked) throw new Error('MEMBERSHIP_REVOKED');
  return { spaceName: 'space', roomName: 'space' };
} }));
vi.mock('../services/api/lib/server/native-media', () => ({ bindNativeSocket: vi.fn(), inviteNativeMedia: vi.fn(), revokeNativeMedia: vi.fn() }));
vi.mock('../services/api/lib/server/native-hand', () => ({ setNativeHand: vi.fn() }));
vi.mock('../services/api/lib/server/media-members', () => ({ removeMediaMember: vi.fn() }));
vi.mock('../services/api/lib/server/space-redis', () => ({ getSpaceRedisClient: () => null }));
vi.mock('../services/api/access', () => ({
  AccessError: class extends Error {}, safeSegment: (value: unknown) => typeof value === 'string' && !!value,
  membership: async (principal: { id: string }) => ({ id: principal.id, info: fixture.info,
    participant: fixture.info.participants[principal.id as keyof typeof fixture.info.participants], manager: false }),
}));
it('authorizes Native clicks, canonicalizes identity, routes to Web and back, and excludes other rooms', async () => {
  const http = createServer();
  const server = startRealtime(http);
  const clients: Socket[] = [];
  fixture.revoked = false;
  try {
    await new Promise<void>((resolve) => http.listen(0, '127.0.0.1', resolve));
    const port = (http.address() as { port: number }).port;
    async function join(id: string) {
      const client = connect(`http://127.0.0.1:${port}`, { transports: ['websocket'], reconnection: false,
        auth: { token: id, joinId: '00000000-0000-4000-8000-000000000001' },
        extraHeaders: id === 'native' ? { 'x-vocespace-client': 'native' } : {},
      });
      clients.push(client);
      await new Promise<void>((resolve, reject) => { client.once('connect', resolve); client.once('connect_error', reject); });
      return client;
    }
    const native = await join('native'), web = await join('web'), hidden = await join('hidden');
    const privateReceive = vi.fn();
    hidden.on('mouse_click_response', privateReceive);
    const received = new Promise((resolve) => web.once('mouse_click_response', resolve));
    expect(await native.timeout(2000).emitWithAck('mouse_click', { space: 'space', senderId: 'spoofed', senderName: 'spoofed', receiverId: 'web', injected: true })).toEqual({ ok: true });
    expect(await received).toEqual({ space: 'space', senderId: 'native', senderName: 'Native', receiverId: 'web' });
    const back = new Promise((resolve) => native.once('mouse_click_response', resolve));
    expect(await web.timeout(2000).emitWithAck('mouse_click', { space: 'space', receiverId: 'native' })).toEqual({ ok: true });
    expect(await back).toMatchObject({ senderId: 'web', receiverId: 'native' });
    expect(await native.timeout(2000).emitWithAck('mouse_click', { space: 'space', receiverId: 'hidden' })).toMatchObject({ ok: false, code: 'INVALID_TARGET' });
    expect(await native.timeout(2000).emitWithAck('mouse_move', { space: 'space', receiverId: 'web' })).toMatchObject({ ok: false, code: 'NATIVE_EVENT_UNSUPPORTED' });
    fixture.revoked = true;
    expect(await native.timeout(2000).emitWithAck('mouse_click', { space: 'space', receiverId: 'web' })).toMatchObject({ ok: false, code: 'MEMBERSHIP_REVOKED' });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(privateReceive).not.toHaveBeenCalled();
  } finally {
    clients.forEach((client) => client.disconnect());
    await new Promise<void>((resolve) => server.close(() => resolve()));
    fixture.revoked = false;
  }
});
