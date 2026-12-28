import type { Trans } from '@vocespace/i18n';
import type { Phase } from './controller';

export function leaveActionLabel(t: Trans, phase: Phase) {
  if (phase === 'joining') return t('native_home.cancel');
  if (phase === 'error') return t('native_home.retry_leave');
  if (phase === 'leaving') return t('native_home.leaving');
  return t('native_home.leave');
}

export function memberCountLabel(t: Trans, count: number) {
  return t(count === 1 ? 'mobile_ui.member_one' : 'mobile_ui.member_many', { count });
}
