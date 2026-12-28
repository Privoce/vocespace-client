import { ApiError, type createAccountClient } from '@vocespace/client-sdk';
import { GOOGLE_MOBILE_REDIRECT } from '@vocespace/contracts';

export class GoogleCancelled extends Error {}

type GoogleApi = Pick<ReturnType<typeof createAccountClient>, 'startGoogle' | 'exchangeGoogle'>;

export async function googleSession(api: GoogleApi) {
  try {
    const { openAuthSessionAsync } = await import('expo-web-browser');
    const { url, flowId } = await api.startGoogle();
    const authorize = new URL(url);
    if (authorize.protocol !== 'https:' || authorize.searchParams.get('provider') !== 'google' ||
        authorize.searchParams.get('redirect_to') !== GOOGLE_MOBILE_REDIRECT) throw new Error();
    const result = await openAuthSessionAsync(url, GOOGLE_MOBILE_REDIRECT);
    if (result.type === 'cancel' || result.type === 'dismiss') throw new GoogleCancelled();
    if (result.type !== 'success') throw new Error();
    const callback = new URL(result.url);
    if (result.url.split('?')[0] !== GOOGLE_MOBILE_REDIRECT || callback.hash) throw new Error();
    if (callback.searchParams.get('error') === 'access_denied') throw new GoogleCancelled();
    const codes = callback.searchParams.getAll('code');
    if (callback.searchParams.has('error') || codes.length !== 1 || !codes[0]) throw new Error();
    return await api.exchangeGoogle(flowId, codes[0]);
  } catch (error) {
    if (error instanceof GoogleCancelled) throw error;
    // An expired OAuth code should not show the email/password error.
    if (error instanceof ApiError && error.code !== 'AUTH_INVALID_CREDENTIALS') throw error;
    throw new ApiError(400, 'GOOGLE_FAILED', 'Google login failed');
  }
}
