'use client';
import { useAvoInteractions } from '@/components/Participant/useAvoInteractions';
import { ReloadOutlined } from '@ant-design/icons';
import { useFullscreenViewport } from '@/components/MeetingUI/useFullscreenViewport';
import { landscapeShare } from '@vocespace/ui';
import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { isTrackReference, VideoTrack, ParticipantPlaceholder } from '@livekit/components-react';
import { Track } from 'livekit-client';
import { ParticipantAvoPlaceholder } from '@/components/Participant/avo';
import { DEFAULT_PARTICIPANT_SETTINGS } from '@vocespace/domain/space';
import { useUserStore } from '@/lib/store';
import { socket } from '@/lib/realtime/socket';
import { PhoneMeeting, MeetingMembers, MeetingDock, MeetingParticipantTools } from '@vocespace/ui';
import {
  MeetingButton as Button,
  MeetingIcon as Icon,
  MeetingSettingsInput as Input,
} from '@/components/MeetingUI/primitives';
import { PhoneSheet } from '@/components/MeetingUI/PhoneSheet';
import { ShareInvitation } from '@/components/MeetingUI/ShareInvitation';
import { TilePlayerAdd } from '@/components/Participant/player';
import { SharedChat, chatFileTools } from '@/components/MeetingUI/SharedChat';
import { useSharedMeeting } from './useSharedMeeting';
import type { ConferenceModel } from './mediaStage';
import { renderConferenceEntity } from './entity';

export default function SharedMeeting({
  model,
  controls,
}: {
  model: ConferenceModel;
  controls: ReactNode;
}) {
  const { membersOpen, setMembersOpen, chat, tracks, key, t, tiles } = useSharedMeeting(model);
  const reactions = useAvoInteractions(model.space?.name, model.space?.localParticipant.identity,
    model.selfRoom?.participants || []);
  const localAvoList = useUserStore((state) => state.avoList);
  const [fullscreen, setFullscreen] = useState<string>();
  useEffect(() => {
    if (fullscreen && !tiles.some((item) => item.id === fullscreen) && !model.tilePlayerEntities.some((item) => item.id === fullscreen)) setFullscreen(undefined);
  }, [fullscreen, tiles, model.tilePlayerEntities]);
  const fullscreenTrack = tracks.find((track) => key(track) === fullscreen);
  const screenFullscreen = fullscreenTrack?.source === Track.Source.ScreenShare;
  const viewport = useFullscreenViewport(fullscreen,
    screenFullscreen ? landscapeShare(fullscreenTrack?.publication?.dimensions) : undefined);
  const [shareOpen, setShareOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  return (
    <div style={viewport.outer}>
      <div style={viewport.inner}>
        <PhoneMeeting
          handLabel={t('more.app.raise.title')}
          lowerHandLabel={t('more.app.raise.cancel')}
          onLowerHand={() => {
            void model
              .updateSettings({ raiseHand: false })
              .then((ok) => {
                if (!ok) throw new Error('HAND_UPDATE_FAILED');
                socket.emit('update_user_status', { space: model.space?.name });
                model.messageApi.info(t('phone_meeting.hand_lowered'));
              })
              .catch(() => model.messageApi.error(t('phone_meeting.hand_failed')));
          }}
          renderSheet={(props) => <PhoneSheet {...props}>{props.content}</PhoneSheet>}
          fullscreenTileId={fullscreen}
          name={model.space?.name || ''}
          status={`${model.onlineCount} ${t('channel.menu.active')}`}
          labels={{
            grid: t('phone_meeting.grid'),
            focusLayout: t('phone_meeting.focus_layout'),
            page: t('phone_meeting.page'),
            previous: t('shared_meeting.previous'),
            next: t('shared_meeting.next'),
            focus: t('phone_meeting.focus_layout'),
            unfocus: t('phone_meeting.grid'),
            cameraOff: t('shared_meeting.camera_off'),
            empty: t('shared_meeting.empty'),
            chat: t('phone_meeting.chat'),
            close: t('common.close'),
          }}
          Button={Button}
          Icon={Icon}
          tiles={tiles}
          renderAvatar={(item, compact) => {
            const participant = tracks.find((track) => key(track) === item.id)?.participant;
            const remoteList =
              participant && model.settings.participants[participant.identity]?.avoList;
            const list = item.local ? localAvoList || remoteList : remoteList;
            const effectiveList = list?.length ? list : DEFAULT_PARTICIPANT_SETTINGS.avoList!;
            const avo = effectiveList.find((value) => value.isUsed) ?? effectiveList[0];
            return (
              <div
                style={{
                  width: compact ? 34 : '100%',
                  height: compact ? 34 : '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {!item.screen && avo?.enabled ? (
                  <ParticipantAvoPlaceholder
                    interactive
                    onPop={() => participant && reactions.pop(participant.identity)}
                    remotePopKey={participant && reactions.pops[participant.identity]}
                    name={item.name}
                    avo={avo}
                    participant={participant}
                    audioLevel={participant?.audioLevel}
                  />
                ) : (
                  <ParticipantPlaceholder
                    style={{ width: '60%', height: '60%', maxWidth: 160, maxHeight: 160 }}
                  />
                )}
              </div>
            );
          }}
          renderTileActions={(item, focused, toggle) => {
            const participant = tracks.find((track) => key(track) === item.id)?.participant;
            const settings = participant && model.settings.participants[participant.identity];
            return (
              <MeetingParticipantTools
                Button={Button}
                Icon={Icon}
                focused={focused}
                fullscreen={fullscreen === item.id}
                onFocus={() => {
                  setFullscreen(undefined);
                  toggle();
                }}
                onFullscreen={() => setFullscreen(fullscreen === item.id ? undefined : item.id)}
                onAvatar={
                  item.local && !item.screen
                    ? () => {
                        setFullscreen(undefined);
                        model.toRenameSetting();
                      }
                    : undefined
                }
                onApps={
                  !item.screen && participant && settings?.sync?.length
                    ? () => {
                        setFullscreen(undefined);
                        model.showFlotApp(participant.identity, participant.name, settings.appAuth);
                      }
                    : undefined
                }
                labels={{
                  focus: t('phone_meeting.focus_layout'),
                  unfocus: t('phone_meeting.grid'),
                  fullscreen: t('common.full_screen'),
                  exitFullscreen: t('phone_meeting.exit_fullscreen'),
                  avatar: t('phone_meeting.avatar'),
                  apps: t('more.app.title'),
                }}
              />
            );
          }}
          leadingAction={
            model.showSideChannel
              ? {
                  id: 'channel',
                  icon: 'menu',
                  label: t('more.channel'),
                  onPress: model.toggleChannel,
                }
              : undefined
          }
          headerActions={[
            {
              id: 'copy',
              icon: 'copy',
              label: t('recording.copy.title'),
              onPress: () => setShareOpen(true),
            },
            {
              id: 'members',
              icon: 'members',
              label: t('more.participant.title'),
              onPress: () => setMembersOpen(true),
            },
          ]}
          focusedExtraTile={
            model.focusedTilePlayerId ? `tile-player:${model.focusedTilePlayerId}` : undefined
          }
          onFocusTrack={() => model.layoutContext.pin.dispatch?.({ msg: 'clear_pin' })}
          extraTiles={model.tilePlayerEntities
            .filter((entity) => entity.category !== 'tile-player-add')
            .map((entity) => ({
              id: entity.id,
              content: renderConferenceEntity(model, entity, {
                isFocus: entity.id === `tile-player:${model.focusedTilePlayerId}`,
                fullscreen: fullscreen === entity.id,
                onFullscreen: () => setFullscreen(fullscreen === entity.id ? undefined : entity.id),
              }),
            }))}
          renderVideo={(id) => {
            const track = tracks.find((item) => key(item) === id);
            return track && isTrackReference(track) ? (
              <VideoTrack
                trackRef={track}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: track.source === Track.Source.ScreenShare ? 'contain' : 'cover',
                }}
              />
            ) : null;
          }}
          dock={
            <MeetingDock
              Button={Button}
              Icon={Icon}
              chatLabel={t('common.chat')}
              expandLabel={t(model.chatOpen ? 'phone_meeting.exit_fullscreen' : 'common.full_screen')}
              unread={chat.chatMsg.msgs.length}
              expanded={model.chatOpen}
              onExpand={() => model.setChatOpen(!model.chatOpen)}
              toolsOpen={toolsOpen}
              tools={
                model.space && model.selfRoom ? (
                  <TilePlayerAdd
                    spaceName={model.space.name}
                    room={model.selfRoom.name}
                    myIdentity={model.space.localParticipant.identity}
                    messageApi={model.messageApi}
                    iframeUrls={model.settings.iframeUrls}
                    extraTools={chatFileTools(chat)}
                    onToolSelect={() => setToolsOpen(false)}
                    onCreated={() => {
                      void model.fetchTilePlayers();
                      void model.fetchSettings();
                    }}
                  />
                ) : undefined
              }
              chat={
                <SharedChat
                  compact={!model.chatOpen}
                  model={chat}
                  toolsOpen={toolsOpen}
                  onToggleTools={() => setToolsOpen(!toolsOpen)}
                />
              }
            />
          }
          controls={controls}
          panel={{
            open: membersOpen || shareOpen,
            height: shareOpen
              ? '76%'
              : tiles.filter((tile) => !tile.screen).length <= 4
                ? '62%'
                : '88%',
            subtitle: !shareOpen
              ? t('phone_meeting.members_count').replace(
                  '$count',
                  String(tiles.filter((tile) => !tile.screen).length),
                )
              : undefined,
            title: t(shareOpen ? 'phone_meeting.share' : 'phone_meeting.members'),
            onClose: () => {
              setMembersOpen(false);
              setShareOpen(false);
            },
            content: shareOpen ? (
              <ShareInvitation name={model.space?.name || ''} messageApi={model.messageApi} />
            ) : (
              <MeetingMembers
                Button={Button}
                Icon={Icon}
                Input={Input}
                searchLabel={t('more.participant.search')}
                hostLabel={t('more.participant.host')}
                managerLabel={t('more.participant.manager')}
                inviteLabel={t('phone_meeting.invite')}
                selfLabel={t('phone_meeting.self')}
                speakingLabel={t('phone_meeting.speaking')}
                onlineLabel={t('phone_meeting.online')}
                onInvite={() => {
                  setMembersOpen(false);
                  setShareOpen(true);
                }}
                members={tiles.filter((tile) => !tile.screen)}
              />
            ),
          }}
        />
        {screenFullscreen && <div style={{ position: 'absolute', top: 12, right: 12, zIndex: 20 }}>
          <Button appearance="icon" label={t('phone_meeting.rotate_screen')} onPress={viewport.rotate}>
            <ReloadOutlined />
          </Button>
        </div>}
      </div>
    </div>
  );
}
