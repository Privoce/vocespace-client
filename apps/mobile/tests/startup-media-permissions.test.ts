import { expect, it, vi } from 'vitest';
import { createStartupMediaPermissions } from '../src/permissions/startup-media';

it('skips permissions that are already granted', async () => {
  const permissions = { query: vi.fn().mockResolvedValue('granted'), request: vi.fn() };
  await createStartupMediaPermissions(permissions)();
  expect(permissions.query).toHaveBeenCalledTimes(2);
  expect(permissions.request).not.toHaveBeenCalled();
});

it('requests missing permissions sequentially and only once across repeated startup calls', async () => {
  let resolve!: (value: boolean) => void;
  const permissions = {
    query: vi.fn().mockResolvedValue('prompt'),
    request: vi.fn().mockImplementationOnce(() => new Promise(r => { resolve = r; })).mockResolvedValue(true),
  };
  const start = createStartupMediaPermissions(permissions);
  const first = start();
  const second = start();
  await Promise.resolve();
  expect(permissions.request).toHaveBeenCalledExactlyOnceWith({ name: 'microphone' });
  resolve(false);
  await Promise.all([first, second]);
  expect(permissions.request).toHaveBeenNthCalledWith(2, { name: 'camera' });
  await start();
  expect(permissions.request).toHaveBeenCalledTimes(2);
});

it('still requests the camera when the microphone permission check fails', async () => {
  const permissions = {
    query: vi.fn().mockRejectedValueOnce(new Error('unavailable')).mockResolvedValue('prompt'),
    request: vi.fn().mockResolvedValue(false),
  };
  await createStartupMediaPermissions(permissions)();
  expect(permissions.request).toHaveBeenCalledExactlyOnceWith({ name: 'camera' });
});
