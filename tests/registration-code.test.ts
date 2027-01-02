// @vitest-environment node
import { expect, it, vi } from 'vitest';
import { createAccountService } from '@vocespace/server-core';
import { createSupabaseAccountProvider } from '../services/api/account/supabase';

vi.mock('../services/api/lib/server/config', () => ({ getConfig: vi.fn() }));
const credentials = { email: 'test@example.com', password: 'test-password' };
const url = 'https://auth.example.test';

function setup(settings: unknown) {
  const fetcher = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json(settings))
    .mockResolvedValueOnce(Response.json({ id: 'pending' }));
  const service = createAccountService(createSupabaseAccountProvider({ url, key: 'test' }, fetcher));
  return { service, fetcher };
}

it.each([
  [{ mailer_autoconfirm: true }, 'EMAIL_CONFIRMATION_REQUIRED'],
  [{ disable_signup: true }, 'REGISTRATION_DISABLED'],
  [{ external: { email: false } }, 'REGISTRATION_DISABLED'],
  [{}, 'AUTH_UNAVAILABLE'],
])('prevents signup and resend when code delivery is unavailable (%j)', async (settings, code) => {
  for (const action of ['registrationCode', 'resendRegistration'] as const) {
    const { service, fetcher } = setup(settings);
    await expect(service[action](credentials)).rejects.toMatchObject({ code });
    expect(fetcher).toHaveBeenCalledExactlyOnceWith(
      url + '/auth/v1/settings', expect.objectContaining({ method: 'GET', body: undefined }),
    );
  }
});

it('sends signup only after confirming that email verification is enabled', async () => {
  const { service, fetcher } = setup({ mailer_autoconfirm: false });
  await service.registrationCode(credentials);
  expect(fetcher).toHaveBeenNthCalledWith(
    2, url + '/auth/v1/signup', expect.objectContaining({ method: 'POST' }),
  );
});
