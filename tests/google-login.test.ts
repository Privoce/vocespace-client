// @vitest-environment node
import { createHash } from 'node:crypto';
import { expect, it, vi } from 'vitest';
import { ApiRequest } from '../services/api/http';
import { accountEndpoint } from '../services/api/account/endpoint';

const exchange = vi.hoisted(() => vi.fn());
vi.mock('../services/api/account/supabase', () => ({
  accountConfig: () => ({ url: 'https://auth.example.test' }),
  createSupabaseAccountProvider: () => ({ exchange }),
}));
vi.mock('../services/api/account/flow-store', () => {
  const store = new Map();
  return { accountFlows: {
    allow: async () => true,
    write: async (key: string, data: unknown) => store.set(key, data),
    take: async (key: string) => {
      const value = store.get(key);
      store.delete(key);
      return value;
    },
  } };
});
function request(action: string, body = {}, browser = false) {
  return accountEndpoint(new ApiRequest('https://api.example.test/api/v1/account/' + action, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(browser ? { origin: 'https://api.example.test' } : {}) },
  }), action);
}
it('binds mobile Google authorization to one exchange and rejects browser requests', async () => {
  const { flowId, url } = await (await request('google-start')).json();
  const params = new URL(url).searchParams;
  expect(params.get('provider')).toBe('google');
  expect(params.get('redirect_to')).toBe('vocespace://auth/google');
  expect(url).not.toContain(flowId);
  const body = { flowId, code: 'sample' };
  expect((await request('google-exchange', body, true)).status).toBe(403);
  exchange.mockResolvedValue({ accessToken: 'example' });
  expect((await request('google-exchange', body)).status).toBe(200);
  const verifier = exchange.mock.calls[0][1];
  expect(params.get('code_challenge')).toBe(createHash('sha256').update(verifier).digest('base64url'));
  expect((await request('google-exchange', body)).status).toBe(401);
  expect(exchange).toHaveBeenCalledOnce();
});
