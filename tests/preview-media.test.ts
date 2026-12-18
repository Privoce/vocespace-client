// @vitest-environment node
import { beforeEach, expect, it, vi } from 'vitest';
const fake = vi.hoisted(() => ({
  object: vi.fn(),
  touch: vi.fn(),
  expire: vi.fn(),
  principal: { id: 'session' } as object | null,
  job: { id: 'job', status: 'active', space: 'demo' },
  exists: true,
}));
vi.mock('../services/api/lib/server/config', () => ({ getConfig: () => ({}) }));
vi.mock('../services/api/lib/server/host-authorization', () => ({ verifyHostToken: () => false }));
vi.mock('../services/api/lib/server/sessions', () => ({
  sessions: { read: async () => fake.principal },
}));
vi.mock('../services/api/native-auth', () => ({
  requireNative: async () => ({ token: 'token', principal: { id: 'session' } }),
}));
vi.mock('../services/api/preview/source', () => ({
  ensurePreview: async () => fake.job,
  previewObject: fake.object,
  validJob: async () => true,
  readJob: async () => fake.job,
  viewerKey: (job: string) => 'v1:preview:viewers:' + job,
  touchJob: fake.touch,
  previewRedis: () => ({
    get: async () => JSON.stringify({ job: 'job', session: 'token', sessionId: 'session' }),
    set: async () => undefined,
    expire: fake.expire,
    eval: async () => 1,
    exists: async () => fake.exists,
  }),
}));
import { nativePreviewEndpoint, previewMediaEndpoint } from '../services/api/native-preview';
import { ApiRequest } from '../services/api/http';
const id = 'b'.repeat(64);
const req = () =>
  new ApiRequest('https://meeting.invalid/api/v1/native/preview', {
    method: 'POST',
    body: '{"spaceName":"demo"}',
  });
beforeEach(() => {
  fake.principal = { id: 'session' };
  fake.exists = true;
  fake.object
    .mockReset()
    .mockResolvedValue(new TextEncoder().encode('#EXTM3U\n#EXTINF:2,\nsegment_00001.ts\n'));
});
it('reports missing HLS as starting but exposes storage failure as a retriable server error', async () => {
  fake.object.mockRejectedValueOnce({ name: 'NoSuchKey', $metadata: { httpStatusCode: 404 } });
  expect(await (await nativePreviewEndpoint(req())).json()).toEqual({ status: 'starting' });
  fake.object.mockRejectedValueOnce({ name: 'AccessDenied', $metadata: { httpStatusCode: 403 } });
  await expect(nativePreviewEndpoint(req())).rejects.toMatchObject({
    status: 503,
    code: 'PREVIEW_STORAGE_UNAVAILABLE',
  });
});
it('returns a same-origin Platform URL for browser playback', async () => {
  const response = await nativePreviewEndpoint(req(), {
    token: 'cookie',
    principal: { id: 'session' } as any,
  });
  expect((await response.json()).url).toMatch(
    /^\/api\/platform\/preview\/media\/[a-f0-9]{64}\/live.m3u8$/,
  );
});
it('supports player HEAD probes and protects GET media with live membership checks', async () => {
  const request = new ApiRequest('https://meeting.invalid/api/preview/media', { method: 'HEAD' });
  const response = await previewMediaEndpoint(request, id, 'live.m3u8');
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toBe('application/vnd.apple.mpegurl');
  expect(await response.text()).toBe('');
  fake.principal = null;
  await expect(previewMediaEndpoint(request, id, 'live.m3u8')).rejects.toMatchObject({
    status: 410,
  });
});
it('rechecks revocation after storage I/O and never passes external segment URLs to a player', async () => {
  fake.object.mockImplementationOnce(async () => {
    fake.exists = false;
    return new Uint8Array([1]);
  });
  await expect(
    previewMediaEndpoint(new ApiRequest('https://meeting.invalid/media'), id, 'segment.ts'),
  ).rejects.toMatchObject({ status: 410 });
  fake.exists = true;
  fake.object.mockResolvedValue(
    new TextEncoder().encode('#EXTM3U\nhttps://evil.invalid/segment.ts\n'),
  );
  await expect(
    previewMediaEndpoint(new ApiRequest('https://meeting.invalid/media'), id, 'live.m3u8'),
  ).rejects.toThrow('INVALID_PREVIEW_ASSET');
});

it('keeps the newest four complete TS segments with their timing and correct sequence', async () => {
  const lines = ['#EXTM3U', '#EXT-X-TARGETDURATION:1', '#EXT-X-MEDIA-SEQUENCE:40'];
  for (let i = 0; i < 7; i++) lines.push(
    '#EXT-X-PROGRAM-DATE-TIME:2026-12-16T00:00:0' + i + 'Z', '#EXTINF:1.0,', 's' + i + '.ts',
  );
  fake.object.mockResolvedValue(new TextEncoder().encode(lines.join('\n')));
  const request = new ApiRequest('https://meeting.invalid/media');
  const response = await previewMediaEndpoint(request, id, 'live.m3u8');
  const playlist = await response.text();
  expect(playlist).toContain('#EXT-X-MEDIA-SEQUENCE:43');
  expect(playlist).toContain('#EXT-X-START:TIME-OFFSET=-3.0');
  const platform = new ApiRequest('https://meeting.invalid/api/platform/preview/media/' + id + '/live.m3u8');
  expect(await (await previewMediaEndpoint(platform, id, 'live.m3u8')).text())
    .toContain('#EXT-X-START:TIME-OFFSET=-2.0');
  expect(playlist.match(/s\d.ts/g)).toEqual(['s3.ts', 's4.ts', 's5.ts', 's6.ts']);
  expect(playlist).not.toContain('00:00:02Z');
  expect(playlist).toContain('00:00:03Z');
  expect(response.headers.get('cache-control')).toContain('no-store');
  lines.splice(3, 0, '#EXT-X-DISCONTINUITY');
  fake.object.mockResolvedValue(new TextEncoder().encode(lines.join('\n')));
  expect(await (await previewMediaEndpoint(request, id, 'live.m3u8')).text()).toBe(lines.join('\n'));
});

it('retries a missing segment during upload without caching the failure', async () => {
  fake.object.mockRejectedValueOnce({ name: 'NoSuchKey' }).mockResolvedValue(new Uint8Array([42]));
  const result = await previewMediaEndpoint(new ApiRequest('https://meeting.invalid/media'), id, 's.ts');
  expect(new Uint8Array(await result.arrayBuffer())).toEqual(new Uint8Array([42]));
  expect(fake.object).toHaveBeenCalledTimes(2);
});

it('keeps a valid viewer active during buffering and refuses renewal by another session', async () => {
  const renew = () => nativePreviewEndpoint(new ApiRequest(req().url, {
    method: 'PUT',
    body: JSON.stringify({ leaseId: id }),
  }));
  expect((await renew()).status).toBe(200);
  expect(fake.touch).toHaveBeenCalledWith('job');
  expect(fake.expire).toHaveBeenCalledTimes(2);
  await expect(nativePreviewEndpoint(new ApiRequest(req().url, {
    method: 'PUT', body: JSON.stringify({ leaseId: id }),
  }), { token: 'other', principal: { id: 'other' } as any })).rejects.toMatchObject({ status: 403 });
  expect(fake.touch).toHaveBeenCalledTimes(1);
});
