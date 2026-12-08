/** Media failures must throw at the adapter; null means confirmed room absence. */
export interface HeartbeatMediaMember {
  identity: string;
  state: 'joining' | 'joined' | 'active' | 'disconnected';
  system: boolean;
}

export interface HeartbeatSpace {
  startAt: number;
  persistence: boolean;
  participants: Record<string, { startAt: number; online: boolean; retainOffline: boolean }>;
}

export interface SpaceHeartbeatPlan {
  remove: string[];
  online: string[];
  reinitialize: string[];
  deleteSpace: boolean;
}

/** Protect newly admitted members while the RTC and business joins converge. */
export const HEARTBEAT_JOIN_GRACE_MS = 60_000;

export function planSpaceHeartbeat(
  space: HeartbeatSpace,
  media: HeartbeatMediaMember[] | null,
  now: number,
): SpaceHeartbeatPlan {
  const present = new Map((media || [])
    .filter((member) => member.state !== 'disconnected')
    .map((member) => [member.identity, member]));
  const remove: string[] = [];
  const online: string[] = [];
  for (const [id, member] of Object.entries(space.participants)) {
    if (present.has(id)) {
      if (!member.online && present.get(id)?.state === 'active') online.push(id);
    } else if (now - member.startAt >= HEARTBEAT_JOIN_GRACE_MS &&
      !(space.persistence && member.retainOffline && !member.online)) {
      remove.push(id);
    }
  }
  const reinitialize = [...present.values()]
    .filter((member) => !member.system && !space.participants[member.identity] &&
      !/^native_[a-f0-9]{24}$/.test(member.identity))
    .map((member) => member.identity);
  return {
    remove,
    online,
    reinitialize,
    deleteSpace: !space.persistence && present.size === 0 &&
      Object.keys(space.participants).every((id) => remove.includes(id)) &&
      now - space.startAt >= HEARTBEAT_JOIN_GRACE_MS,
  };
}
