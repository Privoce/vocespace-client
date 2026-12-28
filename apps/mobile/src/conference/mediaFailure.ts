import { ApiError } from '@vocespace/client-sdk';

export function mediaFailure(error: unknown, t: (key: string) => string) {
  if (error instanceof ApiError) {
    if (error.code === 'MEDIA_LOGIN_REQUIRED' || error.code === 'AUTH_SESSION_REQUIRED')
      return t('native_settings.media_login_required');
    if (error.code === 'MEDIA_INVITATION_REQUIRED')
      return t('native_settings.media_server_outdated');
    if (error.status === 401 || error.status === 403) return t('mobile_ui.permissions');
    return t('mobile_ui.authorization');
  }
  if (error instanceof Error && error.message === 'SCREEN_EXTENSION_REQUIRED')
    return t('mobile_ui.extension');
  if (error instanceof Error && error.name === 'NotFoundError')
    return t('mobile_ui.no_device');
  if (error instanceof Error && (error.name === 'AbortError' || error.message === 'AbortError'))
    return t('mobile_ui.capture');
  return t('mobile_ui.device');
}
