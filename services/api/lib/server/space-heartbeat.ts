import { ParticipantInfo, ParticipantInfo_State, Room, RoomServiceClient } from 'livekit-server-sdk';
import { planSpaceHeartbeat, type HeartbeatMediaMember } from '@vocespace/server-core';
import { getConfig } from './config';
import { SpaceManager } from './legacy-space-manager';
import { notifyParticipantReinit } from '../realtime/server';
import { SPACE_LIST_KEY } from './space-repository';
import { applyHeartbeatPlan, heartbeatRedis, readHeartbeatSpace } from './heartbeat-storage';

export interface HeartbeatMedia {
  listRooms: RoomServiceClient['listRooms'];
  listParticipants: RoomServiceClient['listParticipants'];
}

// The installed SDK has no request timeout. Use its signing/parsing with an abortable read transport.
export function createHeartbeatMedia(url: string, key: string, secret: string): HeartbeatMedia {
  const client = new RoomServiceClient(url, key, secret);
  const read = async (method: string, body: object, grant: Parameters<typeof client.authHeader>[0]) => {
    const headers = await client.authHeader(grant);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await fetch(new URL(`/twirp/livekit.RoomService/${method}`, url), {
        method: 'POST', headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(body), signal: controller.signal,
      });
      if (!response.ok) throw new Error('Heartbeat media query failed');
      return await response.json();
    } finally { clearTimeout(timer); }
  };
  return {
    listRooms: async (names) => {
      const result = await read('ListRooms', { names: names || [] }, { roomList: true });
      return (result.rooms || []).map((room: Parameters<typeof Room.fromJson>[0]) =>
        Room.fromJson(room, { ignoreUnknownFields: true }));
    },
    listParticipants: async (room) => {
      const result = await read('ListParticipants', { room }, { roomAdmin: true, room });
      return (result.participants || []).map((member: Parameters<typeof ParticipantInfo.fromJson>[0]) =>
        ParticipantInfo.fromJson(member, { ignoreUnknownFields: true }));
    },
  };
}

async function readMediaRoom(media: HeartbeatMedia, name: string) {
  // A successful room listing is required before interpreting absence. A failed RPC is never [].
  if (!(await media.listRooms([name])).some((room) => room.name === name)) return null;
  return (await media.listParticipants(name)).map((member) => ({
    identity: member.identity,
    state: ParticipantInfo_State[member.state].toLowerCase() as HeartbeatMediaMember['state'],
    system: member.kind !== 0 || !!member.permission?.hidden || !!member.permission?.recorder,
    joinedAt: Number(member.joinedAt) * 1000,
  }));
}

export async function reconcileSpaceHeartbeat(media: HeartbeatMedia, canContinue = () => true) {
  const startedAt = Date.now();
  const log = SpaceManager.addHeartbeatLog.bind(SpaceManager);
  await log('开始执行用户心跳检测（LiveKit 实时连接对账）');
  // Strict reads: a Redis/LiveKit failure aborts instead of masquerading as an empty deployment.
  const rooms = await media.listRooms();
  const names = await heartbeatRedis().smembers(SPACE_LIST_KEY);
  await log(`本轮扫描 ${names.length} 个业务房间，LiveKit 返回 ${rooms.length} 个房间`);
  let checked = 0, failed = 0, conflicts = 0, removed = 0, deleted = 0, reinitialized = 0;
  for (const name of names) {
    if (!canContinue()) { await log('心跳任务租约失效，停止本轮对账', 'warn'); return; }
    try {
      const snapshot = await readHeartbeatSpace(name);
      if (!snapshot) continue;
      const space = {
        startAt: snapshot.space.startAt,
        persistence: snapshot.space.persistence,
        participants: Object.fromEntries(Object.entries(snapshot.space.participants).map(([id, p]) => [id, {
          startAt: p.startAt, online: p.online,
          retainOffline: p.auth?.platform === 'vocespace' || p.auth?.platform === 'space',
        }])),
      };
      let members = await readMediaRoom(media, name);
      let plan = planSpaceHeartbeat(space, members, Date.now());
      if (plan.remove.length || plan.deleteSpace) {
        // Confirm immediately before writing; also CAS the room/history to protect concurrent joins.
        members = await readMediaRoom(media, name);
        plan = planSpaceHeartbeat(space, members, Date.now());
      }
      if (!canContinue()) return;
      checked++;
      const states = members?.map((member) => `${member.identity}:${member.state}`) || [];
      await log(`房间 [${name}] LiveKit ${members === null ? '不存在' : `成员状态 [${states.join(', ')}]`}; ` +
        `业务在线 ${Object.values(space.participants).filter((p) => p.online).length}, ` +
        `待清理 ${plan.remove.length}, 待恢复在线 ${plan.online.length}`);
      if (plan.remove.length || plan.online.length || plan.deleteSpace) {
        if (!await applyHeartbeatPlan(name, snapshot, plan, Date.now())) {
          conflicts++;
          await log(`房间 [${name}] 数据已变化，本轮跳过写入，下轮重试`, 'warn');
          continue;
        }
        removed += plan.remove.length;
        if (plan.deleteSpace) deleted++;
        if (plan.remove.length || plan.deleteSpace) {
          await SpaceManager.addCleanupRecord(name, plan.remove.length,
            snapshot.space.persistence ? 'persistent_room_cleanup' :
              plan.deleteSpace ? 'ghost_room' : 'redis_no_livekit');
        }
        await log(`房间 [${name}] 对账已保存：清理 ${plan.remove.length} 个离线成员` +
          (plan.deleteSpace ? '，删除空业务房间' : snapshot.space.persistence ? '，保留持久化配置' : ''));
      }
      for (const identity of plan.reinitialize) {
        notifyParticipantReinit({ space: name, participantId: identity });
        reinitialized++;
      }
    } catch {
      failed++;
      // Do not leak external RPC URLs/credentials in the public task log.
      await log(`房间 [${name}] 对账失败，未确认的状态不执行清理，下轮重试`, 'error');
    }
  }
  await log(`心跳检测完成: 耗时 ${((Date.now() - startedAt) / 1000).toFixed(2)}s, ` +
    `检查 ${checked}/${names.length} 个房间, 失败 ${failed}, 并发变化 ${conflicts}, ` +
    `删除 ${deleted} 个空房间, 清理 ${removed} 个离线成员, 重新初始化通知 ${reinitialized}`, failed ? 'warn' : 'info');
}

export async function userHeartbeat(canContinue = () => true) {
  try {
    const { livekit } = getConfig();
    if (!livekit.url || !livekit.key || !livekit.secret) {
      await SpaceManager.addHeartbeatLog('LiveKit API 配置未设置，跳过心跳检测', 'warn');
      return;
    }
    const url = livekit.url.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
    await reconcileSpaceHeartbeat(createHeartbeatMedia(url, livekit.key, livekit.secret), canContinue);
  } catch {
    await SpaceManager.addHeartbeatLog('心跳检测失败：无法读取 LiveKit 或 Redis，本轮停止清理，下轮重试', 'error');
  }
}
