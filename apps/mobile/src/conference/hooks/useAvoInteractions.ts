import { useEffect, useState } from 'react';
import type { NativeRoom } from '../room';
import type { useConferenceChat } from '../../chat/hooks/useConferenceChat';

export function useAvoInteractions(room: NativeRoom, chat: ReturnType<typeof useConferenceChat>) {
  const [pops, setPops] = useState<Record<string, number>>({});
  useEffect(() => {
    setPops({});
    return chat.onControl((event, value) => {
      if (event !== 'avo_pop' || !value || typeof value !== 'object') return;
      const { space, senderId, receiverId } = value as Record<string, unknown>;
      const directory = room.getDirectory();
      const ids = directory?.rooms.find((entry) => entry.name === directory.current)?.participantIds;
      if (space !== room.raw.name || senderId === room.raw.localParticipant.identity ||
          typeof senderId !== 'string' || typeof receiverId !== 'string' ||
          !ids?.includes(senderId) || !ids.includes(receiverId)) return;
      setPops((previous) => ({ ...previous, [receiverId]: (previous[receiverId] || 0) + 1 }));
    });
  }, [room, chat.onControl]);
  return { pops, pop: chat.pop };
}
