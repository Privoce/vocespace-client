type Device = 'microphone' | 'camera';
interface Permissions {
  query(permission: { name: Device }): Promise<unknown>;
  request(permission: { name: Device }): Promise<unknown>;
}
/** Called only by an authorized, explicit device action; never from app startup. */
export async function requestMediaPermission(permissions: Permissions, name: Device) {
  if (await permissions.query({ name }) === 'granted') return;
  if (await permissions.request({ name }) === 'granted') return;
  const error = new Error('MEDIA_PERMISSION_DENIED');
  error.name = 'NotAllowedError';
  throw error;
}
