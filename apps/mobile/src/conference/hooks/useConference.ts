import type { AccountModel } from '../../account/hooks/useAccount';
import { ApiError } from '@vocespace/client-sdk';
import { systemInteraction } from '../../ui/system-interaction';
import { createConferenceBackgroundPolicy } from '../background-policy';
import { analytics } from '../../analytics';
import { sendFeedback, type FeedbackBody } from '../../feedback/client';
import { atJoinStage } from '../join-error';
import { useI18n } from '../../i18n';
import { useCallback, useEffect, useState, useSyncExternalStore, useRef } from 'react';
import { Alert, AppState, BackHandler } from 'react-native';
import * as Crypto from 'expo-crypto';
import { createConfiguredApi } from '../../api';
import { createConferenceController } from '../controller';
import { createLeaveGuard } from '../leave-guard';
import { NativeRoom } from '../room';
import { useConferenceChat } from '../../chat/hooks/useConferenceChat';

export function useConference(account: AccountModel) {
  const accountRef = useRef(account);
  accountRef.current = account;
  const { t } = useI18n();
  const translate = useRef(t);
  translate.current = t;
  const [api] = useState(createConfiguredApi);
  const [controller] = useState(() =>
    createConferenceController({
      analytics,
      background: () => AppState.currentState !== 'active',
      ensureSession: async () => {
        if (!api) throw new Error('SERVICE_NOT_CONFIGURED');
        await api.ensureSession();
      },
      prepare: async (spaceName, nickname, joinId, signal, childRoom, createIfMissing) => {
        if (createIfMissing) {
          const operation = analytics.begin('space_create', { space_type: 'meeting' });
          try {
            const result = await atJoinStage('create', () =>
              api!.sdk.native.createSpace(spaceName, signal),
            );
            operation.end(result.created ? 'success' : 'cancelled');
          } catch (error) {
            operation.fail(error);
            throw error;
          }
        }
        return api!.sdk.native.prepare({ spaceName, nickname, joinId, childRoom }, signal);
      },
      confirm: (id, signal) => api!.sdk.native.confirm(id, signal),
      leave: (id) => api!.sdk.native.leave(id),
      createRoom: (onDisconnected) => {
        const room = new NativeRoom(onDisconnected, api!, async () => {
        if (!accountRef.current.signedIn) throw new ApiError(403, 'MEDIA_LOGIN_REQUIRED', 'Login required');
        return accountRef.current.mediaAccessToken();
        });
        room.setAudioNotification(translate.current('native_settings.background_audio'));
        return room;
      },
      newId: () => Crypto.randomUUID(),
    }),
  );
  const [leave] = useState(() =>
    createLeaveGuard({
      current: () => controller.getSnapshot().room,
      protected: () =>
        !!controller.getSnapshot().room?.isOwner ||
        !!controller.getSnapshot().room?.media.protected(),
      leave: controller.leave,
      confirm: () =>
        new Promise<boolean>((resolve) =>
          Alert.alert(
            translate.current('mobile_ui.leave_title'),
            controller.getSnapshot().room?.isOwner
              ? translate.current('native_settings.owner_leave_confirm')
              : translate.current('mobile_ui.leave_body'),
            [
              { text: translate.current('mobile_ui.stay'), style: 'cancel', onPress: () => resolve(false) },
              { text: translate.current('native_home.leave'), style: 'destructive', onPress: () => resolve(true) },
            ],
            { cancelable: true, onDismiss: () => resolve(false) },
          ),
        ),
    }),
  );
  const wasSignedIn = useRef(account.signedIn);
  useEffect(() => {
    if (wasSignedIn.current && !account.signedIn) void controller.leave('user');
    wasSignedIn.current = account.signedIn;
  }, [account.signedIn, controller]);
  const state = useSyncExternalStore(controller.subscribe, controller.getSnapshot);
  const chat = useConferenceChat(api, state.phase === 'joined' ? state.joined : undefined);
  const { onControl } = chat;
  useEffect(() => {
    const policy = createConferenceBackgroundPolicy({
      background: () => AppState.currentState !== 'active',
      systemInteraction: systemInteraction.active,
      room: () => controller.getSnapshot().room,
      resume: () => controller.resume(),
    });
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'background') controller.markBackground();
      policy.check();
    });
    const stopInteractions = systemInteraction.subscribe(policy.check);
    let media = controller.getSnapshot().room?.media;
    let stopMedia = media?.subscribe(policy.check);
    const stopController = controller.subscribe(() => {
      const next = controller.getSnapshot().room?.media;
      if (next === media) return;
      stopMedia?.();
      media = next;
      stopMedia = media?.subscribe(policy.check);
      policy.check();
    });
    return () => {
      policy.dispose();
      listener.remove();
      stopInteractions();
      stopController();
      stopMedia?.();
      void controller.leave();
    };
  }, [controller]);
  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!controller.hasPendingCleanup()) return false;
      void leave();
      return true;
    });
    return () => back.remove();
  }, [controller, leave]);
  useEffect(() => {
    if (state.phase !== 'joined' || !state.room) return;
    const media = state.room.media;
    return onControl((event, value) => {
      if (event === 'invitation') void media.refresh();
      if (event === 'revoked') {
        const device = (value as { device?: unknown })?.device;
        if (device === 'camera' || device === 'microphone' || device === 'screen')
          void media.revoke(device);
      }
    });
  }, [onControl, state.phase, state.room]);
  useEffect(() => {
    if (state.phase === 'joined' && chat.state.connection === 'connected')
      void state.room?.media.refresh();
    if (state.phase === 'joined' && chat.state.connection === 'denied' &&
        !controller.isRecoveryPending() &&
        !(controller.wasBackgrounded() && state.room?.raw.state !== 'connected'))
      void controller.leave('disconnected');
  }, [chat.state.connection, controller, state.phase, state.room]);
  const listSpaces = useCallback(
    async (signal: AbortSignal) => {
      if (!api) return [];
      await api.ensureSession();
      return api.sdk.native.spaces(signal);
    },
    [api],
  );
  const preview = useCallback(
    async (space: string, signal: AbortSignal) => {
      if (!api) throw new Error('SERVICE_NOT_CONFIGURED');
      await api.ensureSession();
      return api.sdk.native.preview(space, signal);
    },
    [api],
  );
  const releasePreview = useCallback(
    async (id: string) => {
      await api?.sdk.native.releasePreview(id);
    },
    [api],
  );
  const renewPreview = useCallback(
    async (id: string, signal: AbortSignal) => {
      await api?.sdk.native.renewPreview(id, signal);
    },
    [api],
  );
  return {
    signedIn: account.signedIn,
    feedback: async (body: FeedbackBody) => {
      if (!api) throw new Error('SERVICE_NOT_CONFIGURED');
      await api.ensureSession();
      return sendFeedback(api, body);
    },
    preview,
    preloadPreview: async (space: string, signal: AbortSignal) => {
      if (!api) throw new Error('SERVICE_NOT_CONFIGURED');
      await api.ensureSession();
      return api.sdk.native.preloadPreview(space, signal);
    },
    promotePreview: async (id: string, signal: AbortSignal) => {
      if (!api) throw new Error('SERVICE_NOT_CONFIGURED');
      await api.sdk.native.promotePreview(id, signal);
    },
    releasePreview,
    renewPreview,
    state,
    chat,
    configured: !!api,
    listSpaces,
    hasPendingCleanup: controller.hasPendingCleanup(),
    join: controller.join,
    leave,
  };
}
