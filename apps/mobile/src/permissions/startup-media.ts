type MediaPermission = { name: 'microphone' | 'camera' };
type PermissionPort = {
  query: (permission: MediaPermission) => Promise<unknown>;
  request: (permission: MediaPermission) => Promise<unknown>;
};

/** One sequential permission pass per app launch; never starts media capture. */
export function createStartupMediaPermissions(permissions: PermissionPort) {
  let pending: Promise<void> | undefined;
  return () => {
    pending ??= (async () => {
      for (const name of ['microphone', 'camera'] as const) {
        try {
          if (await permissions.query({ name }) !== 'granted') {
            await permissions.request({ name });
          }
        } catch {
          // A device/permission failure must not prevent the other prompt or app entry.
        }
      }
    })();
    return pending;
  };
}
