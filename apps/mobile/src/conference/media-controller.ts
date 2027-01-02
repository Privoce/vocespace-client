import { ApiError, type Analytics } from '@vocespace/client-sdk';
import type { NativeDevice, NativeMediaStatus } from '@vocespace/contracts';

interface Ports {
  analytics?: Analytics;
  connected?(): boolean;
  status(signal: AbortSignal): Promise<NativeMediaStatus>;
  authorize(
    device: NativeDevice,
    invitationId: string,
    signal: AbortSignal,
  ): Promise<NativeMediaStatus>;
  capture(device: NativeDevice, enabled: boolean): Promise<void>;
  enabled(device: NativeDevice): boolean;
}
export interface MediaState extends NativeMediaStatus {
  microphone: boolean;
  camera: boolean;
  screen: boolean;
  busy?: NativeDevice;
  error?: unknown;
}
/** Owns capture attempts, including permission dialogs that outlive their UI. */
export function createMediaController(ports: Ports) {
  let state: MediaState = {
    sources: [],
    invitations: [],
    microphone: false,
    camera: false,
    screen: false,
  };
  let closed = false;
  let background = false;
  let resumeCamera = false;
  let cameraRequest = false;
  let backgroundWork = Promise.resolve();
  let generation = 0;
  let flight: Promise<void> | undefined;
  let refreshId = 0;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const invalidateRefresh = () => {
    clearTimeout(retry);
    return ++refreshId;
  };
  const canRefresh = () => !closed && !background && (ports.connected?.() ?? true);
  const abort = new AbortController();
  const listeners = new Set<() => void>();
  const update = (next: Partial<MediaState>) => {
    state = { ...state, ...next };
    listeners.forEach((listener) => listener());
  };
  const sync = () =>
    update({
      microphone: ports.enabled('microphone'),
      camera: ports.enabled('camera'),
      screen: ports.enabled('screen'),
    });
  async function refresh(attempt = 0) {
    const id = invalidateRefresh();
    if (!canRefresh()) return;
    try {
      const status = await ports.status(abort.signal);
      if (id === refreshId && canRefresh()) update(status);
    } catch (error) {
      if (id !== refreshId || !canRefresh()) return;
      // Socket reconnection may precede RTC membership. Only retry the read, never capture.
      const transient = error instanceof ApiError
        ? error.status === 409 || error.status >= 500 || error.status === 408
        : error instanceof TypeError;
      if (!transient) {
        update({ error });
        return;
      }
      if (attempt < 2) {
        retry = setTimeout(() => {
          if (id === refreshId) void refresh(attempt + 1);
        }, attempt === 0 ? 750 : 2000);
      }
    }
  }
  async function disableAll() {
    // Try both even when one platform operation fails; propagate failure for cleanup retry.
    const results = await Promise.allSettled(
      ['microphone', 'camera', 'screen'].map((d) => ports.capture(d as NativeDevice, false)),
    );
    sync();
    const failed = results.find((r) => r.status === 'rejected');
    if (failed?.status === 'rejected') throw failed.reason;
  }
  function setEnabled(device: NativeDevice, enabling: boolean) {
    if (closed || flight) return flight;
    if (device === 'camera') {
      if (background && enabling) return Promise.resolve();
      resumeCamera = false;
      cameraRequest = enabling;
    }
    const version = generation;
    if (ports.enabled(device) === enabling) return Promise.resolve();
    const operation = ports.analytics?.begin('media_change', { media_type: device, action: enabling ? 'enable' : 'disable', source: 'meeting' });
    update({ busy: device, error: undefined });
    const pendingBackground = backgroundWork;
    flight = (async () => {
      try {
        await pendingBackground;
        if (enabling) {
          const invitation = state.invitations.find(
            (item) => item.device === device && item.expiresAt > Date.now(),
          );
          const status = await ports.authorize(device, invitation?.id || '', abort.signal);
          if (closed || version !== generation) return;
          invalidateRefresh();
          update(status);
        }
        if (closed || version !== generation || (device === 'camera' && enabling && background)) return;
        await ports.capture(device, enabling);
        // Native permission requests cannot be aborted. Stop any track produced after exit/revoke.
        if (closed || version !== generation) { await ports.capture(device, false); operation?.end('cancelled'); }
        else if (ports.enabled(device) === enabling) operation?.end('success');
        else operation?.end('cancelled');
      } catch (error) {
        operation?.fail(error);
        if (!closed && version === generation) update({ error });
      } finally {
        if (device === 'camera' && enabling && !ports.enabled('camera')) resumeCamera = false;
        operation?.end('cancelled');
        sync();
      }
    })().finally(() => {
      flight = undefined;
      update({ busy: undefined });
    });
    return flight;
  }
  return {
    getSnapshot: () => state,
    isScreenSharing: () => ports.enabled('screen'),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    sync,
    refresh: () => refresh(),
    protected: () =>
      !!flight || resumeCamera || ports.enabled('microphone') || ports.enabled('camera') || ports.enabled('screen'),
    toggle: (device: NativeDevice) => setEnabled(device, !ports.enabled(device)),
    accept: (device: NativeDevice) => setEnabled(device, true),
    async revoke(device: NativeDevice) {
      generation++;
      if (device === 'camera') resumeCamera = false;
      invalidateRefresh();
      update({
        sources: state.sources.filter((d) => d !== device),
        invitations: state.invitations.filter((i) => i.device !== device),
      });
      try {
        await ports.capture(device, false);
        await flight;
        await ports.capture(device, false);
        sync();
      } catch (error) {
        if (!closed) update({ error });
      }
    },
    setBackground(value: boolean, reconnected = false) {
      if (closed) return backgroundWork;
      if (background === value) {
        if (reconnected && !value) void refresh();
        return backgroundWork;
      }
      background = value;
      if (value) invalidateRefresh();
      else void refresh();
      if (value) resumeCamera = state.busy === 'camera' ? cameraRequest : ports.enabled('camera');
      const pendingCamera = state.busy === 'camera' ? flight : undefined;
      const version = generation;
      backgroundWork = backgroundWork.catch(() => {}).then(async () => {
        await pendingCamera;
        if (closed) return;
        if (background) {
          if (ports.enabled('camera')) await ports.capture('camera', false);
        } else if (resumeCamera && version === generation) {
          resumeCamera = false;
          await ports.capture('camera', true);
          if (closed || background || version !== generation) await ports.capture('camera', false);
        }
        sync();
      }).catch((error) => { if (!closed) update({ error }); });
      return backgroundWork;
    },
    async stop() {
      closed = true;
      invalidateRefresh();
      generation++;
      abort.abort();
      // Stop existing audio immediately even while another device's permission dialog is open.
      // Retry after the pending attempt settles, since it may create a late native track.
      await disableAll().catch(() => {});
      // Wait for an in-flight system permission dialog before releasing the RTC owner.
      await flight;
      await backgroundWork;
      await disableAll();
    },
  };
}
