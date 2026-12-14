import { useMemberModeration } from './hooks/useMemberModeration';
import {
  MouseMove,
  useVideoBlur,
  WsBase,
  WsWhiteboardClearAll,
  WsWhiteboardSync,
  WsMouseClick,
  WsMouseMove,
  WsWave,
} from '@/lib/std/device';
import {
  AudioTrack,
  isTrackReference,
  LockLockedIcon,
  ParticipantName,
  ParticipantPlaceholder,
  PinState,
  ScreenShareIcon,
  TrackMutedIndicator,
  TrackReferenceOrPlaceholder,
  useEnsureTrackRef,
  useFeatureContext,
  useIsEncrypted,
  useLocalParticipant,
  useMaybeLayoutContext,
  VideoTrack,
} from '@livekit/components-react';
import { ParticipantTile } from './core';
import { ConnectionState, Participant, Track } from 'livekit-client';
import React, { useEffect, useMemo, useState } from 'react';
import VirtualRoleCanvas from '../VirtualRole/live2d';
import { useUserStore, useRoomStore, useSpaceStore } from '@/lib/store';
import { socket } from '@/lib/realtime/socket';
import styles from '@/components/Controller/index.module.scss';
import { SvgResource } from '@/components/Icon/index';
import { useI18n } from '@/lib/i18n/i18n';
import { isSpaceManager } from '@/lib/std';
import { MessageInstance } from 'antd/es/message/interface';
import {
  ChildRoom,
  DEFAULT_PARTICIPANT_SETTINGS,
  ParticipantHandWriting,
  ParticipantAvoParams,
  ParticipantSettings,
} from '@/lib/std/space';
import { StatusInfo, useStatusInfo } from './status';
import { ControlRKeyMenu, useControlRKeyMenu, UseControlRKeyMenuProps } from './menu';
import { AppFlotIconCollect } from '../Apps/appPin';
import { getAvoPrimaryColor, ParticipantAvoPlaceholder } from './avo';
import { ParticipantTileMiniProps } from './mini';
import { NotificationInstance } from 'antd/es/notification/interface';
import { Popover, Slider, Tooltip } from 'antd';
import {
  getPointerMappingRect,
  ParticipantMouseEffect,
  PointerMappingTarget,
  ScreenShareWhiteboardOverlay,
  TileWhiteboardOverlay,
} from './effect';
import { TileActionCollect } from '@/components/Widgets/tile_action_pin';
import { isTrackReferencePlaceholder } from '@livekit/components-core';

export interface ParticipantItemProps extends ParticipantTileMiniProps {
  messageApi: MessageInstance;
  noteApi?: NotificationInstance;
  isFocus?: boolean;
  selfRoom?: ChildRoom;
}

export const ParticipantItem: (
  props: ParticipantItemProps & React.RefAttributes<HTMLDivElement>,
) => React.ReactNode = React.forwardRef<HTMLDivElement, ParticipantItemProps>(
  function ParticipantItem(
    {
      trackRef,
      settings,
      toSettings,
      messageApi,
      noteApi,
      setUserStatus,
      isFocus,
      space,
      updateSettings,
      toRenameSettings,
      showFlotApp,
      selfRoom,
    }: ParticipantItemProps,
    ref,
  ) {
    const { t } = useI18n();
    const { localParticipant } = useLocalParticipant();
    const videoRef = React.useRef<HTMLVideoElement>(null);
    const avoContainerRef = React.useRef<HTMLDivElement>(null);
    const uState = useUserStore();
    // const [uRoomStatusState, setURoomStatusState] = useRecoilState(roomStatusState);
    const appsData = useRoomStore((s) => s.remoteApp);
    const trackReference = useEnsureTrackRef(trackRef);
    const moderation = useMemberModeration({ spaceName: space.name,
      actorRole: settings.ownerId === localParticipant.identity ? 'owner' : settings.managers.includes(localParticipant.identity) ? 'admin' : undefined,
      targetId: trackReference.participant.identity,
      name: settings.participants[trackReference.participant.identity]?.name || trackReference.participant.name || '',
      disabled: trackReference.participant.identity === localParticipant.identity,
      canBlock: (settings.ownerId === localParticipant.identity || settings.managers.includes(localParticipant.identity)) &&
        settings.ownerId !== trackReference.participant.identity,
    });
    const isEncrypted = useIsEncrypted(trackReference.participant);
    const layoutContext = useMaybeLayoutContext();
    const isFullScreen = useSpaceStore((state) => state.isFullScreen);
    const setFullScreen = useSpaceStore((state) => state.setIsFullScreen);
    const autoManageSubscription = useFeatureContext()?.autoSubscription;
    const isLocal = React.useMemo(() => {
      return localParticipant.identity === trackReference.participant.identity;
    }, [localParticipant, trackReference]);
    const [lastMousePos, setLastMousePos] = React.useState({ x: 0, y: 0 });
    const [remotePopKey, setRemotePopKey] = React.useState(0);
    const [virtualReady, setVirtualReady] = React.useState(false);
    const virtualMask = useRoomStore((s) => s.virtualMask);
    const [remoteMask, setRemoteMask] = React.useState(false);
    const [deleyMask, setDelayMask] = React.useState(virtualMask);
    const isScreenShare =
      trackReference.source === Track.Source.ScreenShare ||
      trackReference.source === Track.Source.ScreenShareAudio;
    /**
     * 设置举手状态
     * @param raise
     */
    const setIsKeepRaise = async (raise: boolean) => {
      await updateSettings({
        raiseHand: raise,
      });
      socket.emit('update_user_status', {
        space: space.name,
      } as WsBase);
    };

    useEffect(() => {
      // reload virtual socket event ----------------------------------------------
      socket.on(
        'reload_virtual_response',
        (msg: { identity: string; reloading: boolean; roomId: string }) => {
          if (space.name == msg.roomId) {
            if (msg.identity != localParticipant.identity) {
              setRemoteMask(msg.reloading);
            }
          }
        },
      );

      return () => {
        socket.off('reload_virtual_response');
      };
    }, [space, localParticipant.identity]);

    useEffect(() => {
      if (isLocal) {
        if (virtualMask) {
          setDelayMask(virtualMask);
        } else {
          if (virtualReady) {
            setTimeout(() => {
              setDelayMask(virtualMask);
            }, 1500);
          } else {
            setTimeout(() => {
              setDelayMask(virtualMask);
            }, 1500);
          }
        }
      } else {
        setVirtualReady(false);
        if (remoteMask) {
          setDelayMask(true);
        } else {
          setTimeout(() => {
            setDelayMask(false);
          }, 3500);
        }
      }
    }, [virtualMask, virtualReady, isLocal, remoteMask]);

    useEffect(() => {
      setVirtualReady(false);
    }, [uState.virtual]);

    // 存储所有观众的鼠标位置
    const [remoteCursors, setRemoteCursors] = React.useState<{
      [participantId: string]: MouseMove;
    }>({});
    const { blurValue, setVideoBlur } = useVideoBlur({
      videoRef,
      initialBlur: 0.0,
    });
    const [loading, setLoading] = React.useState(true);
    const [screenShareVolume, setScreenShareVolume] = React.useState(100);
    const currentParticipant: ParticipantSettings | undefined = useMemo(() => {
      return settings.participants[trackReference.participant.identity];
    }, [settings.participants, trackReference.participant.identity]);
    const localAvo = useMemo(() => {
      const list = !isLocal
        ? currentParticipant?.avoList
        : uState.avoList || currentParticipant?.avoList;

      const effectiveList: ParticipantAvoParams[] =
        list && list.length > 0 ? list : DEFAULT_PARTICIPANT_SETTINGS.avoList!;
      const active = effectiveList.find((a) => a.isUsed) ?? effectiveList[0];
      return active.enabled ? active : undefined;
    }, [currentParticipant?.avoList, isLocal, uState.avoList]);
    const localCursorColor = useMemo(() => {
      const localParticipantSettings = settings.participants[localParticipant.identity];
      const localAvoList = uState.avoList || localParticipantSettings?.avoList;
      const effectiveList =
        localAvoList && localAvoList.length > 0
          ? localAvoList
          : DEFAULT_PARTICIPANT_SETTINGS.avoList!;
      const active = effectiveList.find((item) => item.isUsed) ?? effectiveList[0];

      return getAvoPrimaryColor(active, localParticipant.name || localParticipant.identity);
    }, [localParticipant.identity, localParticipant.name, settings.participants, uState.avoList]);
    const handWritingByParticipant = useMemo(() => {
      return Object.fromEntries(
        Object.entries(settings.participants).map(([participantId, participantSettings]) => [
          participantId,
          participantSettings.handWriting,
        ]),
      ) as Record<string, ParticipantHandWriting | undefined>;
    }, [settings.participants]);
    const [screenShareHandWritingByParticipant, setScreenShareHandWritingByParticipant] =
      useState<Record<string, ParticipantHandWriting | undefined>>({});
    const [avoHandWritingByParticipant, setAvoHandWritingByParticipant] = useState<
      Record<string, ParticipantHandWriting | undefined>
    >({});
    const isLocalScreenShareOwner = useMemo(() => {
      return (
        trackReference.source === Track.Source.ScreenShare &&
        trackReference.participant.identity === localParticipant.identity
      );
    }, [localParticipant.identity, trackReference.participant.identity, trackReference.source]);
    const effectiveHandWritingByParticipant = useMemo(() => {
      if (trackReference.source === Track.Source.ScreenShare) {
        return screenShareHandWritingByParticipant;
      }

      if (trackReference.source === Track.Source.Camera && localAvo) {
        return avoHandWritingByParticipant;
      }

      return handWritingByParticipant;
    }, [
      avoHandWritingByParticipant,
      handWritingByParticipant,
      localAvo,
      screenShareHandWritingByParticipant,
      trackReference.source,
    ]);
    const avoRenderKey = useMemo(() => {
      if (!localAvo) {
        return 'placeholder';
      }

      return `${localAvo.variant ?? 'none'}:${localAvo.hue ?? 'none'}:${localAvo.style ?? 'none'}:${localAvo.energy ?? 'none'}`;
    }, [localAvo]);
    const pointerMappingTarget = useMemo<PointerMappingTarget | null>(() => {
      if (trackReference.source === Track.Source.ScreenShare) {
        return 'screen-share';
      }

      if (trackReference.source === Track.Source.Camera && localAvo) {
        return 'avo';
      }

      return null;
    }, [trackReference.source, localAvo]);
    const primaryRemoteCursor = useMemo(() => {
      const entries = Object.values(remoteCursors);
      if (!entries.length) {
        return null;
      }

      return entries.reduce((latest, current) =>
        current.timestamp > latest.timestamp ? current : latest,
      );
    }, [remoteCursors]);

    const userType = useMemo(() => {
      return isSpaceManager(settings, trackReference.participant.identity).ty;
    }, [settings, trackReference.participant.identity]);

    useEffect(() => {
      if (settings.participants && Object.keys(settings.participants).length > 0) {
        if (trackReference.source === Track.Source.Camera) {
          setVideoBlur(currentParticipant?.blur ?? 0.0);
        } else {
          setVideoBlur(currentParticipant?.screenBlur ?? 0.0);
        }
        setLoading(false);
      }
    }, [currentParticipant]);

    useEffect(() => {
      const localScreenShareVolumes =
        settings.participants[localParticipant.identity]?.screenShareVolumes || {};
      setScreenShareVolume(localScreenShareVolumes[trackReference.participant.identity] ?? 100);
    }, [localParticipant.identity, settings.participants, trackReference.participant.identity]);

    useEffect(() => {
      if (trackReference.source !== Track.Source.ScreenShare) {
        return;
      }

      setScreenShareHandWritingByParticipant({});
    }, [space.name, trackReference.participant.identity, trackReference.source]);

    useEffect(() => {
      if (trackReference.source !== Track.Source.ScreenShare) {
        return;
      }

      const handleWhiteboardSyncResponse = ({
        senderId,
        receiverId,
        handWriting,
        space: spaceName,
      }: WsWhiteboardSync) => {
        if (
          space.name !== spaceName ||
          receiverId !== trackReference.participant.identity ||
          (selfRoom && !selfRoom.participants.includes(senderId))
        ) {
          return;
        }

        setScreenShareHandWritingByParticipant((prev) => ({
          ...prev,
          [senderId]: handWriting,
        }));
      };

      const handleWhiteboardClearAllResponse = ({
        receiverId,
        space: spaceName,
      }: WsWhiteboardClearAll) => {
        if (space.name !== spaceName || receiverId !== trackReference.participant.identity) {
          return;
        }

        setScreenShareHandWritingByParticipant({});
      };

      socket.on('whiteboard_sync_response', handleWhiteboardSyncResponse);
      socket.on('whiteboard_clear_all_response', handleWhiteboardClearAllResponse);

      return () => {
        socket.off('whiteboard_sync_response', handleWhiteboardSyncResponse);
        socket.off('whiteboard_clear_all_response', handleWhiteboardClearAllResponse);
      };
    }, [selfRoom, space.name, trackReference.participant.identity, trackReference.source]);

    useEffect(() => {
      if (trackReference.source !== Track.Source.Camera || !localAvo) {
        return;
      }

      setAvoHandWritingByParticipant({});
    }, [localAvo, space.name, trackReference.participant.identity, trackReference.source]);

    useEffect(() => {
      if (trackReference.source !== Track.Source.Camera || !localAvo) {
        return;
      }

      const handleWhiteboardSyncResponse = ({
        senderId,
        receiverId,
        handWriting,
        space: spaceName,
      }: WsWhiteboardSync) => {
        if (
          space.name !== spaceName ||
          receiverId !== trackReference.participant.identity ||
          (selfRoom && !selfRoom.participants.includes(senderId))
        ) {
          return;
        }

        setAvoHandWritingByParticipant((prev) => ({
          ...prev,
          [senderId]: handWriting,
        }));
      };

      const handleWhiteboardClearAllResponse = ({
        receiverId,
        space: spaceName,
      }: WsWhiteboardClearAll) => {
        if (space.name !== spaceName || receiverId !== trackReference.participant.identity) {
          return;
        }

        setAvoHandWritingByParticipant({});
      };

      socket.on('whiteboard_sync_response', handleWhiteboardSyncResponse);
      socket.on('whiteboard_clear_all_response', handleWhiteboardClearAllResponse);

      return () => {
        socket.off('whiteboard_sync_response', handleWhiteboardSyncResponse);
        socket.off('whiteboard_clear_all_response', handleWhiteboardClearAllResponse);
      };
    }, [localAvo, selfRoom, space.name, trackReference.participant.identity, trackReference.source]);

    const handleScreenShareVolumeChange = React.useCallback(
      async (value: number) => {
        const currentLocalParticipant = settings.participants[localParticipant.identity];
        await updateSettings({
          screenShareVolumes: {
            ...(currentLocalParticipant?.screenShareVolumes || {}),
            [trackReference.participant.identity]: value,
          },
        });
      },
      [
        localParticipant.identity,
        settings.participants,
        trackReference.participant.identity,
        updateSettings,
      ],
    );

    const handleSubscribe = React.useCallback(
      (subscribed: boolean) => {
        if (
          trackReference.source &&
          !subscribed &&
          layoutContext &&
          layoutContext.pin.dispatch &&
          isTrackReferencePinned(trackReference, layoutContext.pin.state)
        ) {
          layoutContext.pin.dispatch({ msg: 'clear_pin' });
        }
      },
      [trackReference, layoutContext],
    );

    const videoFilter = React.useMemo(() => {
      return (settings.participants[trackReference.participant.identity]?.virtual?.enabled ?? false)
        ? `none`
        : `blur(${blurValue}px)`;
    }, [settings.participants, trackReference.participant.identity, blurValue]);

    const deviceTrack = React.useMemo(() => {
      if (isTrackReference(trackReference) && !loading) {
        if (trackReference.source === Track.Source.Camera) {
          return (
            <div
              style={{
                height: '100%',
                width: '100%',
              }}
            >
              {deleyMask && (
                <div
                  className="lk-participant-placeholder"
                  style={{ opacity: 1, zIndex: 1000, height: '100%', width: '100%' }}
                >
                  <ParticipantPlaceholder />
                </div>
              )}
              {isLocal && uState.virtual.enabled && !virtualMask && (
                <div
                  className={styles.virtual_video_box_canvas}
                  style={{ visibility: 'hidden', zIndex: '111' }}
                >
                  <VirtualRoleCanvas
                    video_ele={videoRef}
                    model_bg={uState.virtual.bg}
                    model_role={uState.virtual.role}
                    enabled={uState.virtual.enabled}
                    messageApi={messageApi}
                    trackRef={trackReference}
                    isLocal={isLocal}
                    isReplace={true}
                    onReady={() => {
                      setVirtualReady(true);
                    }}
                    onDestroy={() => {
                      setVirtualReady(false);
                    }}
                  ></VirtualRoleCanvas>
                </div>
              )}
              <VideoTrack
                ref={videoRef}
                style={{
                  WebkitFilter: videoFilter,
                  filter: videoFilter,
                  transition: 'filter 0.2s ease-in-out',
                  zIndex: '11',
                }}
                trackRef={trackReference}
                onSubscriptionStatusChanged={handleSubscribe}
                manageSubscription={autoManageSubscription}
              />

              {/** 暂停使用WebGL虚化 */}
              {/* {localParticipant.identity === trackReference.participant.identity &&
              uState.virtual.enabled ? (
                <div className={styles.virtual_video_box_canvas} style={{ visibility: 'hidden' }}>
                  <VirtualRoleCanvas
                    video_ele={videoRef}
                    model_bg={uState.virtual.bg}
                    model_role={uState.virtual.role}
                    enabled={uState.virtual.enabled}
                    messageApi={messageApi}
                    trackRef={trackReference}
                    isLocal={trackReference.participant.identity === localParticipant.identity}
                  ></VirtualRoleCanvas>
                </div>
              ) : (
                blurValue > 0 && <BlurVideo blur={blurValue}></BlurVideo>
              )} */}
            </div>
          );
        } else if (trackReference.source === Track.Source.ScreenShare) {
          return (
            <div style={{ height: '100%', width: '100%', position: 'relative' }}>
              <VideoTrack
                ref={videoRef}
                style={{
                  filter: `blur(${blurValue}px)`,
                  transition: 'filter 0.2s ease-in-out',
                }}
                trackRef={trackReference}
                onSubscriptionStatusChanged={handleSubscribe}
                manageSubscription={autoManageSubscription}
              />
              <ParticipantMouseEffect
                enabled={true}
                mappingTarget="screen-share"
                videoRef={videoRef}
                remoteCursors={remoteCursors}
              />
              <ScreenShareWhiteboardOverlay
                enabled={true}
                videoRef={videoRef}
                overlayId={`screen-share:${trackReference.participant.identity}`}
                localParticipantId={localParticipant.identity}
                localColor={localCursorColor}
                canClearAll={isLocalScreenShareOwner}
                handWritingByParticipant={effectiveHandWritingByParticipant}
                onSave={async (nextValue) => {
                  setScreenShareHandWritingByParticipant((prev) => ({
                    ...prev,
                    [localParticipant.identity]: nextValue,
                  }));
                  socket.emit('whiteboard_sync', {
                    space: space.name,
                    senderId: localParticipant.identity,
                    receiverId: trackReference.participant.identity,
                    handWriting: nextValue,
                  } as WsWhiteboardSync);
                }}
                onClearAll={
                  isLocalScreenShareOwner
                    ? async () => {
                        setScreenShareHandWritingByParticipant({});
                        socket.emit('whiteboard_clear_all', {
                          space: space.name,
                          senderId: localParticipant.identity,
                          receiverId: trackReference.participant.identity,
                        } as WsWhiteboardClearAll);
                      }
                    : undefined
                }
              />
            </div>
          );
        } else {
          return (
            <AudioTrack trackRef={trackReference} onSubscriptionStatusChanged={handleSubscribe} />
          );
        }
      }
    }, [
      trackReference,
      loading,
      blurValue,
      videoRef,
      uState.virtual,
      remoteCursors,
      effectiveHandWritingByParticipant,
      isLocalScreenShareOwner,
      settings,
      virtualMask,
      remoteMask,
      isLocal,
      localAvo,
      currentParticipant?.name,
      avoRenderKey,
      deleyMask,
      virtualReady,
      videoFilter,
    ]);

    // [status] ------------------------------------------------------------
    const { items, setStatusLabel, userStatusDisply, defineStatus } = useStatusInfo({
      username: localParticipant.name || '',
      trackReference,
      settings,
      toRenameSettings,
      toSettings,
      t,
      setUserStatus,
      disabled: trackReference.participant.identity !== localParticipant.identity,
    });
    // 使用ws向服务器发送消息，告诉某个人打招呼
    const wsWave = useMemo(() => {
      return {
        space: space.name,
        senderName: localParticipant.name,
        senderId: localParticipant.identity,
        receiverId: trackReference.participant.identity,
        socketId: settings.participants[trackReference.participant.identity]?.socketId,
      } as WsWave;
    }, [space, localParticipant, trackReference, settings.participants]);

    // 处理当前用户如果是演讲者并且当前track source是screen share，那么就需要获取其他用户的鼠标位置
    useEffect(() => {
      const cleanupCallbacks: Array<() => void> = [];
      const canSendPointer =
        pointerMappingTarget === 'avo' ||
        (pointerMappingTarget === 'screen-share' && !isLocal && !localParticipant.isSpeaking);

      if (pointerMappingTarget && canSendPointer) {
        const pointerSourceElement =
          pointerMappingTarget === 'avo' ? avoContainerRef.current : videoRef.current;

        if (!pointerSourceElement) {
          return;
        }

        const emitMouseRemove = () => {
          setRemoteCursors((prev) => {
            const newCursors = { ...prev };
            delete newCursors[localParticipant.identity];
            return newCursors;
          });
          socket.emit('mouse_remove', {
            space: space.name,
            senderName: localParticipant.name || localParticipant.identity,
            senderId: localParticipant.identity,
            receiverId: trackReference.participant.identity,
            socketId: settings.participants[trackReference.participant.identity]?.socketId,
          } as WsWave);
        };

        // 此时说明当前参与者正在观看屏幕共享，当这个观看者希望引导演讲者时（鼠标在窗口中移动，点击），需要将鼠标位置发送给演讲者
        const handleMouseMove = (e: MouseEvent) => {
          const containerRect = pointerSourceElement.getBoundingClientRect();
          const actualVideoRect = getPointerMappingRect({
            mappingTarget: pointerMappingTarget,
            videoElement: videoRef.current,
            containerElement: avoContainerRef.current,
          });
          if (!actualVideoRect) return;

          // 检查鼠标是否在视频显示区域内
          if (
            e.clientX >= containerRect.left + actualVideoRect.left &&
            e.clientX <= containerRect.left + actualVideoRect.left + actualVideoRect.width &&
            e.clientY >= containerRect.top + actualVideoRect.top &&
            e.clientY <= containerRect.top + actualVideoRect.top + actualVideoRect.height
          ) {
            // 计算归一化坐标 (0-1范围内)
            const x =
              (e.clientX - (containerRect.left + actualVideoRect.left)) / actualVideoRect.width;
            const y =
              (e.clientY - (containerRect.top + actualVideoRect.top)) / actualVideoRect.height;

            // 降低变化阈值，提高灵敏度
            if (Math.abs(x - lastMousePos.x) < 0.005 && Math.abs(y - lastMousePos.y) < 0.005) {
              return;
            } else {
              setLastMousePos({ x, y });
            }
            let data = {
              space: space.name,
              x,
              y,
              color: localCursorColor,
              senderName: localParticipant.name || localParticipant.identity,
              senderId: localParticipant.identity,
              receiverId: trackReference.participant.identity,
              socketId: settings.participants[trackReference.participant.identity]?.socketId,
              realVideoRect: actualVideoRect,
            } as WsMouseMove;

            setRemoteCursors((prev) => ({
              ...prev,
              [data.senderId]: {
                space: data.space,
                x: data.x,
                y: data.y,
                name: data.senderName,
                color: data.color,
                timestamp: Date.now(),
                realVideoRect: data.realVideoRect,
              },
            }));
            socket.emit('mouse_move', data);
          } else {
            emitMouseRemove();
          }
        };
        const handleMouseDown = (e: MouseEvent) => {
          const containerRect = pointerSourceElement.getBoundingClientRect();
          const actualVideoRect = getPointerMappingRect({
            mappingTarget: pointerMappingTarget,
            videoElement: videoRef.current,
            containerElement: avoContainerRef.current,
          });
          if (!actualVideoRect) return;

          const inside =
            e.clientX >= containerRect.left + actualVideoRect.left &&
            e.clientX <= containerRect.left + actualVideoRect.left + actualVideoRect.width &&
            e.clientY >= containerRect.top + actualVideoRect.top &&
            e.clientY <= containerRect.top + actualVideoRect.top + actualVideoRect.height;

          if (!inside) {
            return;
          }

          socket.emit('mouse_click', {
            space: space.name,
            senderName: localParticipant.name || localParticipant.identity,
            senderId: localParticipant.identity,
            receiverId: trackReference.participant.identity,
            socketId: settings.participants[trackReference.participant.identity]?.socketId,
          } as WsMouseClick);
        };
        const handleMouseLeave = () => {
          emitMouseRemove();
        };
        const handlePointerSourceMouseMove: EventListener = (event) => {
          handleMouseMove(event as MouseEvent);
        };
        const handlePointerSourceMouseDown: EventListener = (event) => {
          handleMouseDown(event as MouseEvent);
        };
        // 300ms触发一次, 节流
        const throttledMouseMove = throttle(handleMouseMove, 300);
        const throttledPointerSourceMouseMove: EventListener = (event) => {
          throttledMouseMove(event as MouseEvent);
        };
        pointerSourceElement.addEventListener('mousemove', throttledPointerSourceMouseMove);
        if (pointerMappingTarget !== 'avo') pointerSourceElement.addEventListener('mousedown', handlePointerSourceMouseDown);
        pointerSourceElement.addEventListener('mouseleave', handleMouseLeave);

        cleanupCallbacks.push(() => {
          pointerSourceElement.removeEventListener('mousemove', throttledPointerSourceMouseMove);
          pointerSourceElement.removeEventListener('mousedown', handlePointerSourceMouseDown);
          pointerSourceElement.removeEventListener('mouseleave', handleMouseLeave);
        });
      }

      // 如果当前用户是演讲者并且当前track source是screen share，那么就需要获取其他用户的鼠标位置
      if (pointerMappingTarget) {
        const handleMouseMoveResponse = (data: WsMouseMove) => {
          // 获取之后需要将别人的鼠标位置在演讲者的屏幕上进行显示
          const {
            senderId,
            senderName,
            receiverId,
            x,
            y,
            color,
            realVideoRect,
            space: spaceName,
          } = data;
          // 更新状态
          if (
            space.name == spaceName &&
            receiverId === trackReference.participant.identity &&
            (!selfRoom || selfRoom.participants.includes(senderId))
          ) {
            setRemoteCursors((prev) => ({
              ...prev,
              [senderId]: {
                space: spaceName,
                x,
                y,
                name: senderName,
                color,
                timestamp: Date.now(),
                realVideoRect,
              },
            }));
          }
        };
        const handleMouseClickResponse = ({
          senderId,
          receiverId,
          space: spaceName,
        }: WsMouseClick) => {
          if (
            space.name == spaceName &&
            receiverId === trackReference.participant.identity &&
            senderId !== localParticipant.identity &&
            (!selfRoom || selfRoom.participants.includes(senderId))
          ) {
            setRemotePopKey(Date.now());
          }
        };
        const handleMouseRemoveResponse = ({ senderId, receiverId, space: spaceName }: WsWave) => {
          // 删除状态
          if (space.name == spaceName && receiverId === trackReference.participant.identity) {
            setRemoteCursors((prev) => {
              const newCursors = { ...prev };
              delete newCursors[senderId];
              return newCursors;
            });
          }
        };

        socket.on('mouse_move_response', handleMouseMoveResponse);
        socket.on('mouse_click_response', handleMouseClickResponse);
        socket.on('mouse_remove_response', handleMouseRemoveResponse);

        cleanupCallbacks.push(() => {
          socket.off('mouse_move_response', handleMouseMoveResponse);
          socket.off('mouse_click_response', handleMouseClickResponse);
          socket.off('mouse_remove_response', handleMouseRemoveResponse);
        });
      }

      if (!cleanupCallbacks.length) {
        return;
      }

      return () => {
        cleanupCallbacks.forEach((cleanup) => cleanup());
      };
    }, [
      pointerMappingTarget,
      isLocal,
      trackReference.participant.identity,
      localParticipant.identity,
      localParticipant.isSpeaking,
      localParticipant.name,
      lastMousePos.x,
      lastMousePos.y,
      localCursorColor,
      selfRoom,
      settings.participants,
      space.name,
    ]);
    const [selectedParticipant, setSelectedParticipant] = useState<Participant | null>(null);
    const [username, setUsername] = useState<string>('');
    const { optItems, handleOptClick, optOpen, optSelfItems, handleSelfOptClick } =
      useControlRKeyMenu({
        space,
        spaceInfo: settings,
        selectedParticipant,
        setSelectedParticipant,
        setUsername,
        updateSettings,
        toRenameSettings,
        isSelf: trackReference.participant.identity === localParticipant.identity,
        messageApi,
        isScreenShare,
      } as UseControlRKeyMenuProps);
    // 右键菜单可以使用：当不是自己的时候且source不是屏幕分享
    const showSelfControlMenu = useMemo(() => {
      return trackReference.participant.identity === localParticipant.identity;
    }, [trackReference, localParticipant.identity]);

    const showApp = () => {
      showFlotApp(
        trackReference.participant.identity,
        trackReference.participant.name,
        currentParticipant.appAuth,
      );
    };

    return (
      <ControlRKeyMenu
        menu={
          showSelfControlMenu
            ? {
                items: optSelfItems,
                onClick: handleSelfOptClick,
              }
            : {
                items: optItems,
                onClick: handleOptClick,
              }
        }
        isRKey={true}
        onOpenChange={(open) => {
          optOpen(open, space.getParticipantByIdentity(trackReference.participant.identity)!);
        }}

      >{
          <ParticipantTile ref={ref} trackRef={trackReference} {...moderation.handlers}>
            {moderation.modal}
            {deviceTrack}
            <div
              className="lk-participant-placeholder"
              ref={avoContainerRef}
              style={{ pointerEvents: trackReference.source === Track.Source.Camera &&
                !trackReference.participant.isCameraEnabled && localAvo ? 'auto' : 'none' }}

            >
              {localAvo ? (
                <ParticipantAvoPlaceholder
                  key={`main-${avoRenderKey}`}
                  name={currentParticipant?.name || trackReference.participant.name || 'guest'}
                  avo={localAvo}
                  audioLevel={trackReference.participant.audioLevel}
                  participant={trackReference.participant}
                  interactive={true}
                  isFocused={!!isFocus}
                  remotePointer={
                    primaryRemoteCursor
                      ? {
                          x: primaryRemoteCursor.x,
                          y: primaryRemoteCursor.y,
                          speed: 4,
                        }
                      : null
                  }
                  remotePopKey={remotePopKey}
                  onPop={() => socket.emit('mouse_click', {
                    space: space.name,
                    receiverId: trackReference.participant.identity,
                  })}
                />
              ) : (
                <ParticipantPlaceholder />
              )}
              <ParticipantMouseEffect
                enabled={pointerMappingTarget === 'avo' && !!localAvo}
                mappingTarget="avo"
                containerRef={avoContainerRef}
                remoteCursors={remoteCursors}
              />
              {/* AVO 工具栏已禁用，当前只使用屏幕分享工具栏 */}
              {/* <TileWhiteboardOverlay
                enabled={pointerMappingTarget === 'avo' && !!localAvo}
                mappingTarget="avo"
                containerRef={avoContainerRef}
                overlayId={`avo:${trackReference.participant.identity}`}
                localParticipantId={localParticipant.identity}
                localColor={localCursorColor}
                handWritingByParticipant={effectiveHandWritingByParticipant}
                onSave={async (nextValue) => {
                  setAvoHandWritingByParticipant((prev) => ({
                    ...prev,
                    [localParticipant.identity]: nextValue,
                  }));
                  socket.emit('whiteboard_sync', {
                    space: space.name,
                    senderId: localParticipant.identity,
                    receiverId: trackReference.participant.identity,
                    handWriting: nextValue,
                  } as WsWhiteboardSync);
                }}
                onClearAll={
                  isLocal
                    ? async () => {
                        setAvoHandWritingByParticipant({});
                        socket.emit('whiteboard_clear_all', {
                          space: space.name,
                          senderId: localParticipant.identity,
                          receiverId: trackReference.participant.identity,
                        } as WsWhiteboardClearAll);
                      }
                    : undefined
                }
              /> */}
            </div>
            <div
              className="lk-participant-metadata"
              style={{
                zIndex: 4,
                width: 'fit-content',
                maxWidth: '44%',
                overflow: 'hidden',
                padding: 4,
                height: 24,
                backgroundColor: '#00000080',
                display: 'flex',
                borderRadius: 4,
              }}
            >
              <StatusInfo
                disabled={trackReference.participant.identity != localParticipant.identity}
                items={items}

              >{
                  <Tooltip
                    placement="right"
                    title={
                      trackReference.source === Track.Source.ScreenShare &&
                      `${trackReference.participant.name}'s screen`
                    }
                  >
                    <div
                      className="lk-participant-metadata-item"
                      style={{
                        whiteSpace: 'nowrap',
                        width: 'fit-content',
                        padding: 0,
                        minWidth: 0,
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        backgroundColor: 'transparent',
                      }}
                    >
                      {trackReference.source === Track.Source.Camera ? (
                        <>
                          {isEncrypted && <LockLockedIcon style={{ marginRight: '0.25rem' }} />}
                          <TrackMutedIndicator
                            trackRef={{
                              participant: trackReference.participant,
                              source: Track.Source.Microphone,
                            }}
                            show={'muted'}
                          ></TrackMutedIndicator>

                          <div style={{ marginRight: 4 }}>
                            {userType === 'Owner' ? (
                              <SvgResource type="host" color="#FFAA33" svgSize={18}></SvgResource>
                            ) : userType === 'Manager' ? (
                              <SvgResource
                                type="manager"
                                color="#FFAA33"
                                svgSize={18}
                              ></SvgResource>
                            ) : (
                              <></>
                            )}
                          </div>
                          <ParticipantName />
                        </>
                      ) : (
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'flex-start',
                          }}
                        >
                          <ScreenShareIcon style={{ marginRight: '0.25rem' }} />
                          <ParticipantName>&apos;s screen</ParticipantName>
                          {trackReference.source === Track.Source.ScreenShare && (
                            <Popover
                              style={{ background: 'transparent' }}
                              content={
                                <Slider
                                  vertical
                                  style={{ height: 100, margin: '0 8px' }}
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={screenShareVolume}
                                  onChange={(value) => {
                                    setScreenShareVolume(value);
                                  }}
                                  onChangeComplete={(value) => {
                                    setScreenShareVolume(value);
                                    void handleScreenShareVolumeChange(value);
                                  }}
                                ></Slider>
                              }
                            >
                              <div style={{ margin: 'auto 4px', cursor: 'pointer' }}>
                                <SvgResource type="volume" svgSize={20}></SvgResource>
                              </div>
                            </Popover>
                          )}
                        </div>
                      )}
                    </div>
                  </Tooltip>
                }</StatusInfo>

              {/* <ConnectionQualityIndicator className="lk-participant-metadata-item" /> */}
            </div>
            <div
              className="lk-participant-metadata"
              style={{ zIndex: 4, right: 4, left: 'unset', width: 'fit-content', maxWidth: '48%' }}
            >
              {space.state !== ConnectionState.Connecting && userStatusDisply.tag}
            </div>
            {currentParticipant && (
              <TileActionCollect
                wsWave={wsWave}
                spaceInfo={settings}
                participantId={trackReference.participant.identity}
                setIsKeepRaise={setIsKeepRaise}
                localParticipant={localParticipant}
              />
            )}
            <AppFlotIconCollect
              showApp={showApp}
              participant={currentParticipant}
              trackReference={trackReference}
              spaceName={space.name}
              updateSettings={updateSettings}
            ></AppFlotIconCollect>
          </ParticipantTile>
        }</ControlRKeyMenu>
    );
  },
);

export function isTrackReferencePinned(
  trackReference: TrackReferenceOrPlaceholder,
  pinState: PinState | undefined,
): boolean {
  if (typeof pinState === 'undefined') {
    return false;
  }
  if (isTrackReference(trackReference)) {
    return pinState.some(
      (pinnedTrackReference) =>
        pinnedTrackReference.participant.identity === trackReference.participant.identity &&
        isTrackReference(pinnedTrackReference) &&
        pinnedTrackReference.publication.trackSid === trackReference.publication.trackSid,
    );
  } else if (isTrackReferencePlaceholder(trackReference)) {
    return pinState.some(
      (pinnedTrackReference) =>
        pinnedTrackReference.participant.identity === trackReference.participant.identity &&
        isTrackReferencePlaceholder(pinnedTrackReference) &&
        pinnedTrackReference.source === trackReference.source,
    );
  } else {
    return false;
  }
}

// 节流函数 - 限制函数调用频率
function throttle<T extends (...args: any[]) => any>(func: T, limit: number) {
  let lastFunc: ReturnType<typeof setTimeout>;
  let lastRan: number = 0;

  return function (this: any, ...args: Parameters<T>) {
    const context = this;
    const now = Date.now();

    if (now - lastRan >= limit) {
      func.apply(context, args);
      lastRan = now;
    } else {
      clearTimeout(lastFunc);
      lastFunc = setTimeout(
        () => {
          if (Date.now() - lastRan >= limit) {
            func.apply(context, args);
            lastRan = Date.now();
          }
        },
        limit - (now - lastRan),
      );
    }
  };
}
