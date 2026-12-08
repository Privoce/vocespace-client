import { randomUUID } from 'node:crypto';
import type { SpaceHeartbeatPlan } from '@vocespace/server-core';
import type { SpaceDateRecord, SpaceInfo } from '@vocespace/domain/space';
import { getSpaceRedisClient } from './space-redis';
import { SPACE_KEY_PREFIX, SPACE_LIST_KEY } from './space-repository';

export function heartbeatRedis() {
  const redis = getSpaceRedisClient();
  if (!redis) throw new Error('Heartbeat storage unavailable');
  return redis;
}

export async function readHeartbeatSpace(name: string) {
  const raw = await heartbeatRedis().get(`${SPACE_KEY_PREFIX}${name}`);
  if (!raw) return null;
  const space: SpaceInfo = JSON.parse(raw);
  if (!space.participants || !Array.isArray(space.children)) {
    throw new Error('Invalid heartbeat room data');
  }
  return { raw, space };
}

/** Compare both room and history snapshots: never overwrite a concurrent join or settings write. */
export const APPLY_HEARTBEAT = `
if (redis.call('GET',KEYS[1]) or '')~=ARGV[1] then return 0 end
if (redis.call('GET',KEYS[2]) or '')~=ARGV[2] then return 0 end
if ARGV[3]=='' then
  redis.call('DEL',KEYS[1],KEYS[4]); redis.call('SREM',KEYS[3],ARGV[5])
else
  redis.call('SET',KEYS[1],ARGV[3])
end
if ARGV[4]~='' then redis.call('SET',KEYS[2],ARGV[4]) end
redis.call('SET',KEYS[5],ARGV[6])
return 1`;

export function reconcileHeartbeatData(
  original: SpaceInfo,
  history: SpaceDateRecord | null,
  plan: SpaceHeartbeatPlan,
  now: number,
) {
  const space = structuredClone(original);
  const records = history ? structuredClone(history) : null;
  for (const id of plan.remove) {
    const member = space.participants[id];
    if (!member) throw new Error('Heartbeat participant changed');
    // Match the legacy persistence policy, but never delete persistent room configuration.
    const retain = space.persistence &&
      (member.auth?.platform === 'vocespace' || member.auth?.platform === 'space');
    if (retain) member.online = false;
    else delete space.participants[id];
    for (const child of space.children) {
      child.participants = child.participants.filter((identity) => identity !== id);
    }
    const sameNameStillOnline = Object.values(space.participants)
      .some((other) => other.name === member.name && other.online);
    for (const record of records?.participants[member.name] || []) {
      if (!record.end && (!sameNameStillOnline || record.start === member.startAt)) {
        record.end = now;
      }
    }
  }
  for (const id of plan.online) space.participants[id].online = true;
  if (!space.persistence && !space.participants[space.ownerId]) {
    const successor = Object.keys(space.participants).find((id) => !/^native_[a-f0-9]{24}$/.test(id));
    if (successor) {
      space.ownerId = successor;
      const member = space.participants[successor];
      member.auth = { ...member.auth, platform: member.auth?.platform || 'other', identity: 'owner' };
    }
  }
  if (plan.deleteSpace && records) {
    // Close unfinished records using the original session, not a new Date.now() start key.
    for (const record of [...records.space, ...Object.values(records.participants).flat()]) {
      if (!record.end) record.end = now;
    }
  }
  return { space, records };
}

export async function applyHeartbeatPlan(
  name: string,
  snapshot: NonNullable<Awaited<ReturnType<typeof readHeartbeatSpace>>>,
  plan: SpaceHeartbeatPlan,
  now: number,
) {
  const redis = heartbeatRedis();
  const historyKey = `space:date:records:${name}`;
  const historyRaw = await redis.get(historyKey);
  const { space, records } = reconcileHeartbeatData(
    snapshot.space, historyRaw ? JSON.parse(historyRaw) : null, plan, now,
  );
  const applied = await redis.eval(
    APPLY_HEARTBEAT, 5,
    `${SPACE_KEY_PREFIX}${name}`, historyKey, SPACE_LIST_KEY, `chat:${name}`,
    `v1:preview:epoch:${name}`,
    snapshot.raw, historyRaw || '', plan.deleteSpace ? '' : JSON.stringify(space),
    records ? JSON.stringify(records) : '', name, randomUUID(),
  );
  return applied === 1;
}
