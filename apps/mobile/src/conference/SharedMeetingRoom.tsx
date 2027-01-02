import { memberCountLabel } from './meetingLabels';
import { FullscreenViewport } from './FullscreenViewport';
import { landscapeShare } from '@vocespace/ui';
import { useAvoInteractions } from './hooks/useAvoInteractions';
import { useMeetingTools } from './tools/useMeetingTools';
import { MemberModeration } from './MemberModeration';
import type { MeetingTile } from '@vocespace/ui';
import { FeedbackDialog } from '../feedback/FeedbackDialog';
import { TileWidgets } from './TileWidgets';
import { MeetingAvo } from '../ui/MeetingAvo';

import { ParticipantApps } from './ParticipantApps';
import { useEffect, useState } from 'react';
import Drawer from '@ant-design/react-native/lib/drawer';
import { ChannelDrawer } from './ChannelDrawer';
import { RoomNavigation } from './RoomNavigation';
import {
  Modal,
  Text,
  View,
  Pressable,
  Keyboard,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import { VideoTrack, isTrackReference } from '@livekit/react-native';
import { Track } from 'livekit-client';
import {
  PhoneMeeting,
  MeetingControls,
  MeetingMembers,
  MeetingMenu,
  MeetingShare,
  MeetingDock,
  MeetingRaisedHand,
} from '@vocespace/ui';
import {
  MeetingButton as Button,
  MeetingIcon as Icon,
  MeetingSettingsInput as Input,
} from '../ui/meeting';
import { SharedConferenceChat } from '../chat/SharedConferenceChat';
import { ui } from '../theme';
import { useSharedMeetingRoom } from './hooks/useSharedMeetingRoom';
import { RoomSettings } from './RoomSettings';
import { mediaFailure } from './mediaFailure';
import type { useConference } from './hooks/useConference';
import type { NativeRoom } from './room';
export function SharedMeetingRoom({
  conference,
  accountEmail,
  room,
  onBrowse,
}: {
  conference: ReturnType<typeof useConference>;
  room: NativeRoom;
  accountEmail?: string;
  onBrowse?: (direction: number) => Promise<void>;
}) {
  const { width, height } = useWindowDimensions();
  const model = useSharedMeetingRoom(conference, room);
  const reactions = useAvoInteractions(room, conference.chat);
  const avatarIdentity = (id: string) => model.allTracks.find((track) => model.key(track) === id)?.participant.identity;
  const avatarProps = (id: string) => {
    const identity = avatarIdentity(id);
    return { onPop: () => { if (identity) void reactions.pop(identity); }, remotePopKey: identity ? reactions.pops[identity] : undefined };
  };
  const [toolsOpen, setToolsOpen] = useState(false);
  const tools = useMeetingTools(room, conference.chat, model.t, () => setToolsOpen(false));
  useEffect(() => {
    if (!toolsOpen) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      setToolsOpen(false);
      return true;
    });
    return () => subscription.remove();
  }, [toolsOpen]);
  const [memberTarget, setMemberTarget] = useState<MeetingTile>();
  const self = model.members.find((item) => item.local);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const [fullscreen, setFullscreen] = useState<string>();
  const [appsId, setAppsId] = useState<string>();
  const fullscreenTile = model.tiles.find((item) => item.id === fullscreen);
  const fullscreenTrack = model.allTracks.find((item) => model.key(item) === fullscreen);
  const currentMember = memberTarget && model.members.find((item) => item.id === memberTarget.id);
  const showMember = ({ id, name }: MeetingTile) => {
    if (
      !id ||
      id === conference.state.joined?.identity ||
      id === room.raw.localParticipant.identity
    )
      return;
    Keyboard.dismiss();
    setFullscreen(undefined);
    setMemberTarget({ id, name });
  };
  const openMember = (tile: MeetingTile) => {
    if (tile.local) return;
    const id = model.allTracks.find((track) => model.key(track) === tile.id)?.participant.identity;
    const member = model.members.find((entry) => entry.id === id);
    if (member) showMember(member);
  };
  useEffect(() => {
    if (fullscreen && !fullscreenTile) setFullscreen(undefined);
  }, [fullscreen, !!fullscreenTile]);
  const video = (id: string) => {
    const track = model.allTracks.find((item) => model.key(item) === id);
    return track && isTrackReference(track) ? (
      <VideoTrack
        key={track.publication.trackSid}
        trackRef={track}
        style={{ width: '100%', height: '100%' }}
        objectFit={track.source === Track.Source.ScreenShare ? 'contain' : 'cover'}
      />
    ) : null;
  };
  return (
    <RoomNavigation
      conference={conference}
      directory={model.directory}
      allowRoomSwipe={false}
      enabled={
        !toolsOpen &&
        model.panel === 'stage' &&
        !focused &&
        !tools.open &&
        !fullscreen &&
        !feedbackOpen &&
        !memberTarget
      }
      onBrowse={onBrowse}
    >
      {({ move, busy }) => (
        <Drawer
          open={model.panel === 'channel'}
          drawerWidth={width > height ? Math.min(375, width) : width}
          drawerLockMode="locked-closed"
          onOpenChange={(open) => {
            if (!open && model.panel === 'channel') model.open('stage');
          }}
          drawerBackgroundColor="#1e1e1e"
          sidebar={
            <View
              style={{ flex: 1, overflow: 'hidden' }}
              pointerEvents={model.panel === 'channel' ? 'auto' : 'none'}
              accessibilityElementsHidden={model.panel !== 'channel'}
              importantForAccessibility={model.panel === 'channel' ? 'auto' : 'no-hide-descendants'}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  padding: 12,
                }}
              >
                <Text style={[ui.subtitle, { flex: 1 }]} numberOfLines={1} ellipsizeMode="tail">
                  {conference.state.spaceName}
                </Text>
                <Button
                  appearance="icon"
                  label={model.settings.t('common.close')}
                  onPress={() => model.open('stage')}
                >
                  <Icon name="close" />
                </Button>
              </View>
              <ChannelDrawer
                active={model.panel === 'channel'}
                renderMedia={(id) => {
                  const track = model.channelTracks.find(
                    (item) =>
                      item.participant.identity === id && item.source === Track.Source.Camera,
                  );
                  return track &&
                    isTrackReference(track) &&
                    track.publication.track &&
                    !track.publication.isMuted ? (
                    <VideoTrack
                      trackRef={track}
                      style={{ width: '100%', height: '100%' }}
                      objectFit="cover"
                    />
                  ) : null;
                }}
                directory={model.directory}
                space={conference.state.spaceName || room.raw.name}
                busy={busy}
                onJoin={async (name) => {
                  model.open('stage');
                  await move(name);
                }}
              />
            </View>
          }
        >
          {memberTarget && (
            <MemberModeration
              key={memberTarget.id}
              member={
                currentMember ?? { ...memberTarget, status: model.t('dashboard.status.offline') }
              }
              room={room}
              canBlock={!!(self?.owner || self?.manager) && !!currentMember && !currentMember.owner}
              accountEmail={accountEmail}
              onClose={() => setMemberTarget(undefined)}
            />
          )}
          <FeedbackDialog
            open={feedbackOpen}
            accountEmail={accountEmail}
            room={room}
            onClose={() => setFeedbackOpen(false)}
          />
          {tools.dialog}
          <PhoneMeeting
            extraTiles={tools.extraTiles}
            fullscreenTileId={tools.fullscreenTileId}
            interactionLocked={tools.drawing}
            handLabel={model.t('more.app.raise.title')}
            lowerHandLabel={model.t('more.app.raise.cancel')}
            onLowerHand={
              model.raising
                ? undefined
                : () => {
                    void model.raise();
                  }
            }
            leadingAction={{
              id: 'channel',
              icon: 'menu',
              label: model.settings.t('more.channel'),
              onPress: () => model.open('channel'),
            }}
            onFocusedChange={setFocused}
            avoidKeyboard={false}
            name={conference.state.spaceName || room.raw.name}
            connected={model.connected}
            status={model.connected ? model.t('mobile_ui.online', { count: model.participants.length }) : model.t('common.socket_reconnect')}
            labels={{
              grid: model.t('phone_meeting.grid'),
              focusLayout: model.t('phone_meeting.focus_layout'),
              page: model.t('phone_meeting.page'),
              previous: model.t('shared_meeting.previous'),
              next: model.t('shared_meeting.next'),
              focus: model.t('phone_meeting.focus_layout'),
              unfocus: model.t('phone_meeting.grid'),
              cameraOff: model.t('shared_meeting.camera_off'),
              empty: model.t('shared_meeting.empty'),
              chat: model.t('phone_meeting.chat'),
              close: model.t('common.close'),
            }}
            Button={Button}
            Icon={Icon}
            tiles={model.tiles}
            onMemberLongPress={openMember}
            onLocalStatusPress={() => {
              model.settings.select('general');
              model.open('settings');
            }}
            renderAvatar={(item, compact) => (
              <View
                style={
                  compact
                    ? { width: 34, height: 34 }
                    : {
                        width: '100%',
                        height: '100%',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }
                }
              >
                <MeetingAvo
                  interactive
                  {...avatarProps(item.id)}
                  onLongPress={!item.local ? () => openMember(item) : undefined}
                  avo={item.screen ? undefined : item.avo}
                  level={
                    model.allTracks.find((track) => model.key(track) === item.id)?.participant
                      .audioLevel
                  }
                  animate={!fullscreen}
                />
              </View>
            )}
            renderTileActions={(item, focused, toggle) => {
              const track = model.allTracks.find((track) => model.key(track) === item.id);
              const id = track?.participant.identity;
              const apps = id ? model.directory?.participants?.[id]?.apps : undefined;
              return (
                <TileWidgets
                  focused={focused}
                  onFocus={toggle}
                  onFullscreen={() => setFullscreen(item.id)}
                  onAvo={
                    item.local && !item.screen
                      ? () => {
                          model.settings.select('profile');
                          model.open('settings');
                        }
                      : undefined
                  }
                  onApps={
                    !item.screen && (item.local || (apps && Object.keys(apps).length))
                      ? () => {
                          setAppsId(id);
                          model.open('apps');
                        }
                      : undefined
                  }
                />
              );
            }}
            headerActions={[
              {
                id: 'share',
                icon: 'copy',
                label: model.t('phone_meeting.share'),
                onPress: () => {
                  model.open('share');
                },
              },
              {
                id: 'members',
                icon: 'members',
                label: model.t('phone_meeting.members'),
                onPress: () => model.open('participants'),
              },
            ]}
            renderVideo={(id) => (id === fullscreen ? null : video(id))}
            panel={{
              backLabel: model.t('common.back'),
              variant: model.panel === 'settings' ? 'settings' : undefined,
              open:
                model.panel === 'participants' ||
                model.panel === 'more' ||
                model.panel === 'settings' ||
                model.panel === 'apps' ||
                model.panel === 'share',
              height:
                model.panel === 'more' || model.panel === 'share'
                  ? '76%'
                  : model.panel === 'participants' && model.members.length <= 4
                    ? '62%'
                    : '88%',
              subtitle:
                model.panel === 'more'
                  ? undefined
                  : model.panel === 'participants'
                    ? memberCountLabel(model.t, model.members.length)
                    : undefined,
              onBack:
                model.panel === 'settings' && model.settings.selected
                  ? () => model.settings.select(undefined)
                  : undefined,
              title:
                model.panel === 'share'
                  ? model.t('phone_meeting.share')
                  : model.panel === 'participants'
                    ? model.t('phone_meeting.members')
                    : model.panel === 'apps'
                      ? model.settings.t('more.app.title')
                      : model.panel === 'settings'
                        ? model.settings.panels.find((p) => p.id === model.settings.selected)
                            ?.label || model.settings.t('settings.title')
                        : model.t('phone_meeting.more_title'),
              onClose: () => model.open('stage'),
              content:
                model.panel === 'share' ? (
                  <MeetingShare
                    Button={Button}
                    Icon={Icon}
                    name={conference.state.spaceName || room.raw.name}
                    title={model.t('phone_meeting.share_title')}
                    description={model.t('phone_meeting.share_link_description')}
                    copyLabel={model.t('more.participant.invite.ok')}
                    onCopy={() => {
                      void model.share();
                    }}
                    extra={model.shareError && <Text style={ui.body}>{model.shareError}</Text>}
                  />
                ) : model.panel === 'apps' ? (
                  <ParticipantApps
                    key={appsId}
                    room={room}
                    identity={appsId || room.raw.localParticipant.identity}
                    directory={model.directory}
                    configuredApps={model.settings.snapshot?.room?.apps}
                  />
                ) : model.panel === 'settings' ? (
                  <RoomSettings model={model.settings} />
                ) : model.panel === 'participants' ? (
                  <MeetingMembers
                    Button={Button}
                    Icon={Icon}
                    Input={Input}
                    searchLabel={model.settings.t('more.participant.search')}
                    hostLabel={model.settings.t('more.participant.host')}
                    managerLabel={model.settings.t('more.participant.manager')}
                    inviteLabel={model.t('phone_meeting.invite')}
                    onInvite={() => {
                      model.open('share');
                    }}
                    selfLabel={model.t('phone_meeting.self')}
                    speakingLabel={model.t('phone_meeting.speaking')}
                    onlineLabel={model.t('phone_meeting.online')}
                    members={model.members}
                    onMemberPress={showMember}
                  />
                ) : (
                  <MeetingMenu
                    Button={Button}
                    Icon={Icon}
                    actions={[
                      ...model.menu,
                      {
                        id: 'feedback',
                        icon: 'chat',
                        label: model.t('channel.feedback.title'),
                        onPress: () => {
                          model.open('stage');
                          setFeedbackOpen(true);
                        },
                      },
                    ]}
                    footer={model.t('phone_meeting.media_hint')}
                  />
                ),
            }}
            notice={
              <>
                {model.invitations.map((item) => (
                  <View key={item.id} style={ui.card}>
                    <Text style={ui.body}>
                      {model.t(`mobile_ui.invite_${item.device}`, { name: item.senderName })}
                    </Text>
                    <Button
                      disabled={!model.connected || !!model.media.busy}
                      onPress={() => {
                        void model.accept(item.device);
                      }}
                    >
                      {model.t('mobile_ui.accept')}
                    </Button>
                  </View>
                ))}
                {model.media.error != null && (
                  <Text accessibilityRole="alert" style={ui.body}>
                    {mediaFailure(model.media.error, model.t)}
                  </Text>
                )}
              </>
            }
            dock={
              <MeetingDock
                Button={Button}
                Icon={Icon}
                chatLabel={model.t('common.chat')}
                expandLabel={model.t(
                  model.panel === 'chat' ? 'phone_meeting.exit_fullscreen' : 'common.full_screen',
                )}
                unread={conference.chat.state.messages.length}
                expanded={model.panel === 'chat'}
                onExpand={() => model.open(model.panel === 'chat' ? 'stage' : 'chat')}
                toolsOpen={toolsOpen}
                tools={tools.panel}
                chat={
                  <SharedConferenceChat
                    compact={model.panel !== 'chat'}
                    toolsOpen={toolsOpen}
                    onToggleTools={() => {
                      Keyboard.dismiss();
                      setToolsOpen(!toolsOpen);
                    }}
                    model={conference.chat}
                    onSenderPress={showMember}
                    identity={conference.state.joined!.identity}
                  />
                }
              />
            }
            controls={<MeetingControls Button={Button} Icon={Icon} actions={model.actions} />}
          />
          <Modal
            visible={!!fullscreenTile}
            animationType="fade"
            onRequestClose={() => setFullscreen(undefined)}
            supportedOrientations={['portrait', 'landscape']}
          >
            <FullscreenViewport key={fullscreenTile?.id}
              landscape={fullscreenTile?.screen ? landscapeShare(fullscreenTrack?.publication?.dimensions) : undefined}
              rotateLabel={model.t('phone_meeting.rotate_screen')}
              closeLabel={model.t('common.close')}
              onClose={() => setFullscreen(undefined)}>
              <Pressable
                onLongPress={fullscreenTile ? () => openMember(fullscreenTile) : undefined}
                delayLongPress={500}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
              >
                {fullscreenTile &&
                  (fullscreenTile.video ? (
                    video(fullscreenTile.id)
                  ) : (
                    <MeetingAvo
                      interactive
                      {...avatarProps(fullscreenTile.id)}
                      onLongPress={
                        !fullscreenTile.local ? () => openMember(fullscreenTile) : undefined
                      }
                      avo={fullscreenTile.screen ? undefined : fullscreenTile.avo}
                      level={
                        model.allTracks.find((track) => model.key(track) === fullscreenTile.id)
                          ?.participant.audioLevel
                      }
                    />
                  ))}
                <MeetingRaisedHand
                  raised={fullscreenTile?.raiseHand}
                  label={model.t(
                    fullscreenTile?.local ? 'more.app.raise.cancel' : 'more.app.raise.title',
                  )}
                  Icon={Icon}
                  disabled={model.raising}
                  onLower={
                    fullscreenTile?.local
                      ? () => {
                          void model.raise();
                        }
                      : undefined
                  }
                />
              </Pressable>
            </FullscreenViewport>
          </Modal>
        </Drawer>
      )}
    </RoomNavigation>
  );
}
