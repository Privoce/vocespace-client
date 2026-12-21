import { reconcileSpaceBans } from '../lib/server/moderation-worker';
import { reconcilePreviews } from '../preview/source';
import { randomUUID } from 'node:crypto';
import { getSpaceRedisClient } from '../lib/server/space-redis';
import { userHeartbeat } from '../lib/server/space-heartbeat';
import { runDueCleanTasks } from '../lib/s3-clean';

/** Each lane keeps its own lease and in-flight guard; a stalled auxiliary job cannot stop heartbeat. */
function startLeasedLoop(key: string, work: (canContinue: () => boolean) => Promise<void>, intervalMs = 15_000) {
  const owner = randomUUID();
  let stopped = false;
  let busy = false;
  const tick = async () => {
    if (stopped || busy) return;
    busy = true;
    let redis: ReturnType<typeof getSpaceRedisClient> = null;
    let leaseOwned = true;
    const canContinue = () => !stopped && leaseOwned;
    let renew: ReturnType<typeof setInterval> | undefined;
    try {
      redis = getSpaceRedisClient();
      if (!redis || !await redis.set(key, owner, 'EX', 90, 'NX')) return;
      const client = redis;
      renew = setInterval(() => {
        void client.eval("if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('EXPIRE',KEYS[1],90) end return 0", 1, key, owner)
          .then((renewed) => { if (renewed !== 1) leaseOwned = false; })
          .catch(() => { leaseOwned = false; });
      }, 30_000);
      if (canContinue()) await work(canContinue);
    } catch { console.error(`Worker task ${key} failed; pending work will retry`); }
    finally {
      if (renew) clearInterval(renew);
      try {
        await redis?.eval("if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end return 0", 1, key, owner);
      } catch { /* Lease expiry permits a later retry. */ }
      finally { busy = false; }
    }
  };
  const timer = setInterval(() => { void tick(); }, intervalMs);
  void tick();
  return () => { stopped = true; clearInterval(timer); };
}

/** One API deployment owns local files. Retain the existing lease key for heartbeat compatibility. */
export function startWorker() {
  let lastHeartbeat: number | undefined;
  let lastFileCleanup: number | undefined;
  const stopHeartbeat = startLeasedLoop('v1:worker:lease', async (canContinue) => {
    if (lastHeartbeat !== undefined && Date.now() - lastHeartbeat < 5 * 60_000) return;
    await userHeartbeat(canContinue);
    if (canContinue()) lastHeartbeat = Date.now();
  });
  const stopAuxiliary = startLeasedLoop('v1:worker:auxiliary:lease', async (canContinue) => {
    await reconcileSpaceBans();
    if (canContinue() && (lastFileCleanup === undefined || Date.now() - lastFileCleanup >= 5 * 60_000)) {
      await runDueCleanTasks();
      if (canContinue()) lastFileCleanup = Date.now();
    }
  });
  const stopPreviews = startLeasedLoop('v1:worker:preview:lease', reconcilePreviews, 5000);
  return () => { stopHeartbeat(); stopAuxiliary(); stopPreviews(); };
}
