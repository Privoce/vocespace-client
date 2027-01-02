import { requestMediaPermission } from '../permissions/media-permission';
import { AppState, Platform } from 'react-native';
import { permissions } from '@livekit/react-native-webrtc';
import { meetingLifecycle } from './native-lifecycle';
import { publishConfirmedScreen } from './screen-capture';
import { combineAbortSignals } from '../api/abort';
import { systemInteraction } from '../ui/system-interaction';
import { analytics } from '../analytics';
import { sendFeedback, type FeedbackBody } from '../feedback/client';
import { ApiError } from '@vocespace/client-sdk';
import type {
  NativeSettingsPatch,
  NativeSettingsSnapshot,
  NativeRoomDirectory,
  NativeWidgetAction,
} from '@vocespace/contracts';
import { AudioSession } from '@livekit/react-native';
import { ConnectionState, DisconnectReason, ParticipantEvent, Room, RoomEvent, Track } from 'livekit-client';
import type { createNativeApi } from '../api/session';
import { createMediaController } from './media-controller';
import type { NativeDevice, NativeJoin } from '@vocespace/contracts';
import type { ConferenceRoom } from './controller';

export class NativeRoom implements ConferenceRoom {
  readonly raw = new Room({ adaptiveStream: { pixelDensity: 'screen' }, dynacast: true });
  private subscribed = false;
  private background = false;
  private audioNotification = '';
  setAudioNotification(text: string) { this.audioNotification = text; }
  setBackground(value: boolean) {
    this.background = value;
    this.onPublication();
    if (!value && this.raw.state !== ConnectionState.Connected) return Promise.resolve();
    return this.media.setBackground(value);
  }
  private directory?: NativeRoomDirectory;
  private directoryTimer?: ReturnType<typeof setInterval>;
  private directoryFlight?: Promise<void>;
  private directoryListeners = new Set<() => void>();
  getDirectory = () => this.directory;
  subscribeDirectory = (listener: () => void) => {
    this.directoryListeners.add(listener);
    return () => {
      this.directoryListeners.delete(listener);
    };
  };
  feedback(body: FeedbackBody) {
    return sendFeedback(
      this.api,
      body instanceof FormData ? body : { ...body, joinId: this.details?.joinId },
    );
  }
  async tools(body: FormData | Record<string, unknown>, signal?: AbortSignal): Promise<unknown> {
    if (!this.details) throw new Error('NOT_JOINED');
    const multipart = body instanceof FormData;
    if (multipart) body.append('joinId', this.details.joinId);
    const combined = combineAbortSignals([signal, this.captureAbort.signal]);
    try {
      const response = await this.api.sdk.transport('api/v1/native/tools', {
        method: 'POST',
        signal: combined.signal,
        ...(multipart
          ? { body }
          : {
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ ...body, joinId: this.details.joinId }),
            }),
      });
      if (!response.ok) {
        const value: unknown = await response.json().catch(() => null);
        const error = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
        throw new ApiError(
          response.status,
          typeof error.code === 'string' ? error.code : 'TOOL_REQUEST_FAILED',
          'Tool request failed',
          typeof error.requestId === 'string' ? error.requestId : undefined,
        );
      }
      return await response.json();
    } finally {
      combined.dispose();
    }
  }
  async blockMember(targetId: string) {
    if (!this.details) throw new Error('NOT_JOINED');
    await this.api.sdk.native.blockMember(this.details.joinId, targetId);
    await this.syncDirectory();
  }
  async widgets(action?: NativeWidgetAction, signal?: AbortSignal) {
    if (!this.details) throw new Error('NOT_JOINED');
    const combined = combineAbortSignals([signal, this.captureAbort.signal]);
    try {
      return await this.api.sdk.native.widgets(
        this.details.joinId,
        action,
        combined.signal,
      );
    } finally {
      combined.dispose();
    }
  }
  async syncDirectory() {
    // A poll started before the write may still carry the previous hand state.
    await this.directoryFlight;
    await this.refreshDirectory();
  }
  private refreshDirectory = () => {
    if (this.directoryFlight) return this.directoryFlight;
    this.directoryFlight = (async () => {
      const directory = await this.api.sdk.native.rooms(
        this.details!.joinId,
        this.captureAbort.signal,
      );
      if (this.captureAbort.signal.aborted) return;
      this.directory = directory;
      this.directoryListeners.forEach((listener) => listener());
      this.onPublication();
    })().finally(() => {
      this.directoryFlight = undefined;
    });
    return this.directoryFlight;
  };
  private details?: NativeJoin;
  private readonly captureAbort = new AbortController();
  private permits(device: NativeDevice) {
    const permissions = this.raw.localParticipant.permissions;
    return (
      !!permissions?.canPublish &&
      permissions.canPublishSources.includes(
        Track.sourceToProto(
          device === 'screen'
            ? Track.Source.ScreenShare
            : device === 'camera'
              ? Track.Source.Camera
              : Track.Source.Microphone,
        ),
      )
    );
  }
  private waitForPermission(device: NativeDevice) {
    if (this.captureAbort.signal.aborted) return Promise.reject(new Error('ROOM_CLOSED'));
    if (this.permits(device)) return Promise.resolve();
    return new Promise<void>((resolve, reject) => {
      const done = (error?: Error) => {
        clearTimeout(timer);
        this.raw.localParticipant.off(ParticipantEvent.ParticipantPermissionsChanged, changed);
        this.captureAbort.signal.removeEventListener('abort', cancelled);
        if (error) reject(error);
        else resolve();
      };
      const changed = () => {
        if (this.permits(device)) done();
      };
      const cancelled = () => done(new Error('ROOM_CLOSED'));
      const timer = setTimeout(() => done(new Error('MEDIA_PERMISSION_TIMEOUT')), 8000);
      this.raw.localParticipant.on(ParticipantEvent.ParticipantPermissionsChanged, changed);
      this.captureAbort.signal.addEventListener('abort', cancelled, { once: true });
    });
  }
  private readonly permissionsChanged = () => {
    for (const device of ['microphone', 'camera', 'screen'] as const) {
      if (
        !this.permits(device) &&
        (this.media.getSnapshot()[device] || this.media.getSnapshot().busy === device)
      )
        void this.media.revoke(device);
    }
    if (this.subscribed) void this.media.refresh();
  };
  private readonly disconnected = (reason?: DisconnectReason) => {
    const recoverable = reason === undefined || [DisconnectReason.UNKNOWN_REASON,
      DisconnectReason.SERVER_SHUTDOWN, DisconnectReason.STATE_MISMATCH, DisconnectReason.MIGRATION,
      DisconnectReason.SIGNAL_CLOSE, DisconnectReason.CONNECTION_TIMEOUT, DisconnectReason.MEDIA_FAILURE,
      DisconnectReason.JOIN_FAILURE].includes(reason);
    this.onDisconnected(recoverable);
  };
  readonly media;
  showScreenPicker?: () => Promise<void>;
  private readonly syncMedia = () => this.media.sync();
  private readonly previewPermissions = () => {
    if (!this.details) return;
    const main = !this.details.childRoom;
    if (main) this.raw.localParticipant.setTrackSubscriptionPermissions(true);
    else
      this.raw.localParticipant.setTrackSubscriptionPermissions(false, [
        ...Array.from(this.raw.remoteParticipants.values())
          .filter((participant) => participant.identity !== 'preview_main')
          .map((participant) => ({ participantIdentity: participant.identity, allowAll: true })),
        { participantIdentity: 'preview_main', allowAll: false, allowedTrackSids: [] },
      ]);
  };
  private readonly applyVolume = () => {
    const volume = (this.settingsSnapshot?.volume ?? 100) / 100;
    for (const participant of this.raw.remoteParticipants.values())
      for (const publication of participant.audioTrackPublications.values()) {
        const track = publication.track?.mediaStreamTrack as unknown as
          | { _setVolume?: (value: number) => void }
          | undefined;
        track?._setVolume?.(volume);
      }
  };
  private readonly reconnected = () => {
    this.onPublication();
    void this.media.setBackground(this.background, this.subscribed);
  };
  private readonly onPublication = () => {
    if (!this.subscribed || this.raw.state !== ConnectionState.Connected) return;
    const ids =
      this.directory?.rooms.find((room) => room.name === this.directory?.current)?.participantIds ||
      [];
    for (const participant of this.raw.remoteParticipants.values()) {
      for (const publication of participant.trackPublications.values())
        publication.setSubscribed(ids.includes(participant.identity) &&
          !(this.background && publication.kind === Track.Kind.Video));
    }
  };
  records(signal?: AbortSignal) {
    return this.api.sdk.native.records(this.details!.joinId, signal);
  }
  downloadRecording(key: string, signal?: AbortSignal) {
    return this.api.sdk.native.downloadRecording(this.details!.joinId, key, signal);
  }
  deleteRecording(key: string, signal?: AbortSignal) {
    return this.api.sdk.native.deleteRecording(this.details!.joinId, key, signal);
  }
  isOwner = false;
  private settingsSnapshot?: NativeSettingsSnapshot;
  private settingsRevision = 0;
  async settings(signal?: AbortSignal) {
    if (!this.details) return Promise.reject(new Error('ROOM_CLOSED'));
    const revision = this.settingsRevision;
    const snapshot = await this.api.sdk.native.settings(this.details.joinId, signal);
    if (signal?.aborted || this.captureAbort.signal.aborted) throw new Error('ROOM_CLOSED');
    if (revision !== this.settingsRevision && this.settingsSnapshot) return this.settingsSnapshot;
    this.isOwner = !!snapshot.room?.isOwner;
    this.settingsSnapshot = snapshot;
    this.applyVolume();
    return snapshot;
  }
  async updateSettings(patch: NativeSettingsPatch, signal?: AbortSignal) {
    if (!this.details) throw new Error('ROOM_CLOSED');
    this.settingsRevision++;
    const snapshot = await this.api.sdk.native.updateSettings(this.details.joinId, patch, signal);
    if (signal?.aborted || this.captureAbort.signal.aborted) throw new Error('ROOM_CLOSED');
    this.isOwner = !!snapshot.room?.isOwner;
    this.settingsSnapshot = snapshot;
    if (patch.volume !== undefined) {
      await AudioSession.setDefaultRemoteAudioTrackVolume(snapshot.volume / 100);
      this.applyVolume();
    }
    if (patch.audioProcessing && this.raw.localParticipant.isMicrophoneEnabled) {
      const track = this.raw.localParticipant.getTrackPublication(Track.Source.Microphone)?.track;
      await track?.restartTrack(snapshot.audioProcessing);
    }
    return snapshot;
  }
  constructor(
    private readonly onDisconnected: (recoverable?: boolean) => void,
    private readonly api: ReturnType<typeof createNativeApi>,
    private readonly accountToken: () => Promise<string>,
  ) {
    this.media = createMediaController({
      analytics,
      connected: () => this.raw.state === ConnectionState.Connected,
      status: (signal) => api.sdk.native.mediaStatus(this.details!.joinId, signal),
      authorize: async (device, id, signal) =>
        api.sdk.native.enableMedia(this.details!.joinId, device, id, signal,
          device === 'microphone' ? undefined : await this.accountToken()),
      enabled: (device) =>
        device === 'microphone'
          ? this.raw.localParticipant.isMicrophoneEnabled
          : device === 'screen'
            ? this.raw.localParticipant.isScreenShareEnabled
            : this.raw.localParticipant.isCameraEnabled,
      capture: async (device, enabled) => {
        const capture = async () => {
          if (enabled) await this.waitForPermission(device);
          if (device === 'microphone') {
            if (enabled) {
              await requestMediaPermission(permissions, 'microphone');
              if (this.captureAbort.signal.aborted) return;
              await meetingLifecycle.startAudio(true, this.audioNotification);
            }
            await this.raw.localParticipant.setMicrophoneEnabled(enabled, this.settingsSnapshot?.audioProcessing);
            if (!enabled && !this.captureAbort.signal.aborted)
              await meetingLifecycle.startAudio(false, this.audioNotification);
          }
          else if (device === 'camera') {
            if (enabled) await requestMediaPermission(permissions, 'camera');
            if (!this.captureAbort.signal.aborted || !enabled)
              await this.raw.localParticipant.setCameraEnabled(enabled);
          }
          else {
            if (enabled) {
              if (Platform.OS === 'ios' && !this.showScreenPicker) throw new Error('SCREEN_EXTENSION_REQUIRED');
              await publishConfirmedScreen({
                signal: this.captureAbort.signal,
                prepare: meetingLifecycle.prepareScreen,
                create: () => this.raw.localParticipant.createScreenTracks({ audio: false }),
                showPicker: async () => { await this.showScreenPicker?.(); },
                confirm: meetingLifecycle.confirmScreen,
                cancel: meetingLifecycle.cancelScreen,
                publish: (track) => this.raw.localParticipant.publishTrack(track),
                unpublish: (track) => this.raw.localParticipant.unpublishTrack(track),
              });
            } else await this.raw.localParticipant.setScreenShareEnabled(false);
          }
        };
        if (enabled) await systemInteraction.run(capture);
        else await capture();
      },
    });
    this.raw.localParticipant.on(
      ParticipantEvent.ParticipantPermissionsChanged,
      this.permissionsChanged,
    );
    this.raw.on(RoomEvent.LocalTrackPublished, this.syncMedia);
    this.raw.on(RoomEvent.LocalTrackUnpublished, this.syncMedia);
    this.raw.on(RoomEvent.TrackMuted, this.syncMedia);
    this.raw.on(RoomEvent.TrackUnmuted, this.syncMedia);
    this.raw.on(RoomEvent.Disconnected, this.disconnected);
    this.raw.on(RoomEvent.TrackPublished, this.onPublication);
    this.raw.on(RoomEvent.Reconnected, this.reconnected);
    this.raw.on(RoomEvent.TrackSubscribed, this.applyVolume);
    this.raw.on(RoomEvent.ParticipantConnected, this.previewPermissions);
    this.raw.on(RoomEvent.ParticipantDisconnected, this.previewPermissions);
  }
  async connect(details: NativeJoin) {
    this.details = details;
    await AudioSession.startAudioSession();
    await meetingLifecycle.startAudio(false, this.audioNotification);
    await this.raw.connect(details.serverUrl, details.participantToken, { autoSubscribe: false });
    this.previewPermissions();
  }
  async subscribe() {
    await this.settings(this.captureAbort.signal);
    await AudioSession.setDefaultRemoteAudioTrackVolume(
      (this.settingsSnapshot?.volume ?? 100) / 100,
    );
    await this.refreshDirectory();
    this.subscribed = true;
    await this.setBackground(AppState.currentState !== 'active');
    this.directoryTimer = setInterval(() => {
      if (this.raw.state !== ConnectionState.Connected) return;
      void this.refreshDirectory().catch((error) => {
        if (this.captureAbort.signal.aborted || this.raw.state !== ConnectionState.Connected) return;
        // Never keep receiving stale room subscriptions when membership cannot be verified.
        for (const participant of this.raw.remoteParticipants.values())
          for (const publication of participant.trackPublications.values())
            publication.setSubscribed(false);
        if (error instanceof ApiError && [401, 403, 404, 409].includes(error.status))
          this.onDisconnected();
      });
    }, 2000);
  }
  async disconnect() {
    this.subscribed = false;
    clearInterval(this.directoryTimer);
    this.raw.off(RoomEvent.Disconnected, this.disconnected);
    this.raw.off(RoomEvent.TrackPublished, this.onPublication);
    this.raw.off(RoomEvent.Reconnected, this.reconnected);
    this.raw.off(RoomEvent.TrackSubscribed, this.applyVolume);
    this.raw.off(RoomEvent.ParticipantConnected, this.previewPermissions);
    this.raw.off(RoomEvent.ParticipantDisconnected, this.previewPermissions);
    // stop() invalidates pending permission/capture attempts before releasing this room.
    this.captureAbort.abort();
    await meetingLifecycle.cancelScreen().catch(() => {});
    let captureFailure: unknown;
    try {
      await this.media.stop();
    } catch (error) {
      captureFailure = error;
    }
    this.raw.localParticipant.off(
      ParticipantEvent.ParticipantPermissionsChanged,
      this.permissionsChanged,
    );
    this.raw.off(RoomEvent.LocalTrackPublished, this.syncMedia);
    this.raw.off(RoomEvent.LocalTrackUnpublished, this.syncMedia);
    this.raw.off(RoomEvent.TrackMuted, this.syncMedia);
    this.raw.off(RoomEvent.TrackUnmuted, this.syncMedia);
    try {
      await this.raw.disconnect();
      if (captureFailure) throw captureFailure;
    } finally {
      try { await AudioSession.stopAudioSession(); }
      finally { await meetingLifecycle.stopAudio(); }
    }
  }
}
