import { memberCountLabel } from '../meetingLabels';
import { mobileConfig } from '../../config';
import { spaceInviteLink } from '../../conference/space-input';
import { analytics } from '../../analytics';
import { useI18n } from '../../i18n';
import { useEffect, useState } from 'react';
import { Alert, BackHandler, Clipboard } from 'react-native';
import Toast from '@ant-design/react-native/lib/toast';
import { mediaFailure } from '../mediaFailure';
import { isTrackReference } from '@livekit/react-native';
import { Track } from 'livekit-client';
import type { MeetingAction, MeetingTile } from '@vocespace/ui';
import type { useConference } from './useConference';
import type { NativeRoom } from '../room';
import { useMeetingRoom } from './useMeetingRoom';
import { useRoomSettings } from './useRoomSettings';
export function useSharedMeetingRoom(
  conference: ReturnType<typeof useConference>,
  room: NativeRoom,
) {
  const { t } = useI18n();
  const model = useMeetingRoom(conference, room);
  const connected = model.connection === 'connected';
  useEffect(() => {
    if (model.media.error == null) return;
    const message = mediaFailure(model.media.error, t);
    const id = Toast.info(message, 3, undefined, false);
    return () => Toast.remove(id);
  }, [model.media.error, t]);
  const [shareError, setShareError] = useState('');
  const tiles: MeetingTile[] = model.allTracks.map((track) => ({
    id: model.key(track),
    name:
      model.directory?.participants?.[track.participant.identity]?.name ||
      track.participant.name ||
      t('mobile_ui.participant'),
    raiseHand: model.directory?.participants?.[track.participant.identity]?.raiseHand,
    owner: model.directory?.participants?.[track.participant.identity]?.owner,
    manager: model.directory?.participants?.[track.participant.identity]?.manager,
    avo: model.directory?.participants?.[track.participant.identity]?.avo,
    avatarColor:
      model.directory?.participants?.[track.participant.identity]?.hue !== undefined
        ? `hsl(${model.directory.participants[track.participant.identity].hue},52%,54%)`
        : undefined,
    screen: track.source === Track.Source.ScreenShare,
    speaking: track.participant.isSpeaking,
    local: track.participant.isLocal,
    microphone: track.participant.isMicrophoneEnabled,
    status: connected
      ? t(
          model.directory?.participants?.[track.participant.identity]?.status ||
            'settings.general.status.online',
        )
      : t('common.socket_reconnect'),
    statusColor: connected ? '#28C776' : '#E5A54B',
    video:
      isTrackReference(track) &&
      (track.source === Track.Source.ScreenShare || !!track.publication.track) &&
      !track.publication.isMuted,
  }));
  const members: MeetingTile[] = model.directory?.participants
    ? Object.entries(model.directory.participants).map(([id, person]) => {
        const rtc = room.raw.getParticipantByIdentity(id);
        return {
          id,
          name: person.name,
          owner: person.owner,
          manager: person.manager,
          local: id === room.raw.localParticipant.identity,
          speaking: rtc?.isSpeaking,
          microphone: rtc?.isMicrophoneEnabled,
          video: rtc?.isCameraEnabled,
        };
      })
    : tiles
        .map((tile, index) => ({ ...tile, id: model.allTracks[index].participant.identity }))
        .filter((tile) => !tile.screen);
  const open = (
    panel: 'stage' | 'chat' | 'participants' | 'more' | 'settings' | 'channel' | 'apps' | 'share',
  ) => {
    if (panel === 'share') setShareError('');
    model.setPanel(panel);
  };
  const actions: MeetingAction[] = (['microphone', 'camera', 'screen'] as const).map((device) => ({
    id: device,
    icon: device,
    label: device === 'screen'
      ? t(model.media.screen ? 'common.stop_share' : 'common.share_screen')
      : t(`mobile_ui.${model.media[device] ? 'off' : 'on'}_${device}`),
    active: model.media[device],
    restricted: !conference.signedIn && device !== 'microphone',
    muted: !model.media[device],
    loading: model.media.busy === device,
    // A failed/stale status fetch must not permanently disable every control.
    // The server revalidates membership and the requested source before any capture is started.
    disabled: !connected || !!model.media.busy,
    onPress: () => {
      if (!conference.signedIn && device !== 'microphone' && !model.media[device]) {
        Alert.alert(t('common.alert'), t('native_settings.media_login_required'));
        return;
      }
      void model.toggle(device);
    },
  }));
  actions.push(
    { id: 'more', icon: 'more', label: t('more.title'), onPress: () => open('more') },
    {
      id: 'leave',
      icon: 'leave',
      label: t('native_home.leave'),
      danger: true,
      onPress: () => {
        void conference.leave();
      },
    },
  );
  const settings = useRoomSettings(room, model, actions, conference.state.joined?.participantName);
  useEffect(() => {
    if (model.panel === 'stage') return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (model.panel === 'settings' && settings.selected) settings.select(undefined);
      else model.setPanel(model.panel === 'settings' ? 'more' : 'stage');
      return true;
    });
    return () => subscription.remove();
  }, [model.panel, model.setPanel, settings.selected, settings.select]);
  const share = async () => {
    setShareError('');
    try {
      Clipboard.setString(
        spaceInviteLink(conference.state.spaceName || room.raw.name, mobileConfig.mobile.apiUrl),
      );
      analytics.track('space_share', { method: 'copy_link', result: 'success', source: 'meeting' });
      setShareError(t('phone_meeting.link_copied'));
    } catch {
      analytics.track('space_share', { method: 'copy_link', result: 'failure', source: 'meeting' });
      setShareError(t('common.copy.error'));
    }
  };
  const menu: MeetingAction[] = [
    {
      id: 'settings',
      icon: 'settings',
      label: settings.t('settings.title'),
      description: t('phone_meeting.settings_hint'),

      onPress: () => {
        settings.retry();
        settings.select(undefined);
        open('settings');
      },
    },
    {
      id: 'members',
      icon: 'members',
      label: t('phone_meeting.members'),
      description: memberCountLabel(t, members.length),
      onPress: () => open('participants'),
    },
    {
      id: 'hand',
      icon: 'hand',
      label: t(model.raised ? 'more.app.raise.cancel' : 'phone_meeting.hand'),
      description: t('phone_meeting.hand_hint'),
      disabled: model.raising || conference.chat.state.connection !== 'connected',
      onPress: () => {
        open('stage');
        void model.raise();
      },
    },
    {
      id: 'share',
      icon: 'link',
      label: t('phone_meeting.share'),
      description: t('phone_meeting.share_hint'),
      onPress: () => {
        open('share');
      },
    },
    {
      id: 'apps',
      icon: 'app',
      label: t('more.app.title'),
      description: t('phone_meeting.apps_hint'),
      onPress: () => {
        settings.retry();
        settings.select('app');
        open('settings');
      },
    },
  ];
  return {
    ...model,
    t,
    members,
    connected,
    tiles,
    actions,
    menu,
    shareError,
    share,
    open,
    settings,
  };
}
