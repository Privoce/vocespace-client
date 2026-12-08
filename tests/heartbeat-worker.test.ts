// @vitest-environment node
import { afterEach, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({
  heartbeat: vi.fn(), bans: vi.fn(), previews: vi.fn(), cleanup: vi.fn(),
  redis: { set: vi.fn(async () => 'OK'), eval: vi.fn(async () => 0) },
}));
vi.mock('../services/api/lib/server/moderation-worker', () => ({ reconcileSpaceBans: state.bans }));
vi.mock('../services/api/preview/source', () => ({ reconcilePreviews: state.previews }));
vi.mock('../services/api/lib/server/space-redis', () => ({ getSpaceRedisClient: () => state.redis }));
vi.mock('../services/api/lib/server/space-heartbeat', () => ({ userHeartbeat: state.heartbeat }));
vi.mock('../services/api/lib/s3-clean', () => ({ runDueCleanTasks: state.cleanup }));
import { startWorker } from '../services/api/worker';
afterEach(() => vi.useRealTimers());
it('retries on a later tick after a failed lease renewal instead of permanently stopping', async () => {
  vi.useFakeTimers();
  let finish!: () => void;
  state.heartbeat.mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
  const stop = startWorker();
  try {
    await vi.advanceTimersByTimeAsync(30_001);
    expect(state.heartbeat).toHaveBeenCalledTimes(1);
    expect(state.heartbeat.mock.calls[0][0]()).toBe(false);
    finish();
    await vi.advanceTimersByTimeAsync(15_000);
    expect(state.heartbeat).toHaveBeenCalledTimes(2);
    expect(state.cleanup).toHaveBeenCalledTimes(1);
  } finally { stop(); }
});
it('runs due heartbeat even when preview reconciliation fails', async () => {
  vi.useFakeTimers();
  state.heartbeat.mockResolvedValue(undefined);
  state.previews.mockRejectedValueOnce(new Error('fixture preview unavailable'));
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  const stop = startWorker();
  try {
    await vi.advanceTimersByTimeAsync(1);
    expect(state.heartbeat).toHaveBeenCalledTimes(1);
    expect(state.previews).toHaveBeenCalledTimes(1);
  } finally { stop(); error.mockRestore(); }
});

it.each(['previews', 'cleanup'] as const)('keeps heartbeat running when %s never settles', async (task) => {
  vi.useFakeTimers();
  state.redis.eval.mockResolvedValue(1);
  state.heartbeat.mockResolvedValue(undefined);
  let finish!: () => void;
  state[task].mockImplementationOnce(() => new Promise<void>((resolve) => { finish = resolve; }));
  const stop = startWorker();
  try {
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 15_000);
    expect(state.heartbeat).toHaveBeenCalledTimes(2);
    expect(state[task]).toHaveBeenCalledTimes(1);
    stop(); finish();
    await vi.advanceTimersByTimeAsync(1);
  } finally { stop(); }
});
