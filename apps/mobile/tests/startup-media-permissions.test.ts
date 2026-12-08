import { expect, it, vi } from 'vitest';
import { requestMediaPermission } from '../src/permissions/media-permission';
it.each(['microphone', 'camera'] as const)('requests only the selected %s permission', async (name) => {
  const ports = { query: vi.fn().mockResolvedValue('prompt'), request: vi.fn().mockResolvedValue('granted') };
  await requestMediaPermission(ports, name);
  expect(ports.query).toHaveBeenCalledExactlyOnceWith({ name });
  expect(ports.request).toHaveBeenCalledExactlyOnceWith({ name });
});
it('does not prompt again after permission was granted', async () => {
  const ports = { query: vi.fn().mockResolvedValue('granted'), request: vi.fn() };
  await requestMediaPermission(ports, 'microphone');
  expect(ports.request).not.toHaveBeenCalled();
});
it('reports denial without requesting an unrelated permission', async () => {
  const ports = { query: vi.fn().mockResolvedValue('denied'), request: vi.fn().mockResolvedValue('denied') };
  await expect(requestMediaPermission(ports, 'microphone')).rejects.toMatchObject({ name: 'NotAllowedError' });
  expect(ports.request).toHaveBeenCalledExactlyOnceWith({ name: 'microphone' });
});
