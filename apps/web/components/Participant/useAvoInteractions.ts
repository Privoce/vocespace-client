import { useEffect, useState } from 'react';
import { socket } from '@/lib/realtime/socket';

export function useAvoInteractions(space: string | undefined, selfId: string | undefined, memberIds: string[]) {
  const [pops, setPops] = useState<Record<string, number>>({});
  const members = memberIds.join('\0');
  useEffect(() => {
    setPops({});
    const receive = (data: unknown) => {
      if (!data || typeof data !== 'object') return;
      const { space: name, senderId, receiverId } = data as Record<string, unknown>;
      const ids = members.split('\0');
      if (name !== space || senderId === selfId || typeof senderId !== 'string' ||
          typeof receiverId !== 'string' || !ids.includes(senderId) || !ids.includes(receiverId)) return;
      setPops((previous) => ({ ...previous, [receiverId]: (previous[receiverId] || 0) + 1 }));
    };
    socket.on('mouse_click_response', receive);
    return () => { socket.off('mouse_click_response', receive); };
  }, [space, selfId, members]);
  return { pops, pop: (receiverId: string) => {
    if (space && selfId) socket.emit('mouse_click', { space, receiverId });
  } };
}
