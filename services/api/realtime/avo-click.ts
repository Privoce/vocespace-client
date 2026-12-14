import type { SpaceInfo } from '@vocespace/domain/space';

export function sameInteractionRoom(info: SpaceInfo, first: string, second: string) {
  if (!Object.prototype.hasOwnProperty.call(info.participants, first) || !Object.prototype.hasOwnProperty.call(info.participants, second)) return false;
  const room = (id: string) => info.children.find((child) => child.participants.includes(id))?.name;
  return room(first) === room(second);
}

export function avoClick(info: SpaceInfo, space: string, senderId: string, receiverId: unknown) {
  if (typeof receiverId !== 'string' || !sameInteractionRoom(info, senderId, receiverId))
    throw new Error('INVALID_TARGET');
  return { space, senderId, receiverId, senderName: info.participants[senderId].name };
}
