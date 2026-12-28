import type { Trans } from '@vocespace/i18n';
import { JoinError } from './join-error';
import { ApiError } from '@vocespace/client-sdk';
export function meetingFailure(error: unknown, t: Trans): string {
  if (error instanceof JoinError) {
    return t('mobile_ui.failed', {
      stage: t(`mobile_ui.${error.stage}`),
      reason: meetingFailure(error.cause, t),
    });
  }
  if (error instanceof ApiError) {
    const key = `mobile_ui.${error.code}`;
    const message = /^[A-Z_]+$/.test(error.code) ? t(key) : key;
    const details = [error.status, error.code, error.requestId].filter(Boolean).join(' / ');
    return `${message === key ? t('mobile_ui.request') : message} (${details})`;
  }
  return t('mobile_ui.network');
}
