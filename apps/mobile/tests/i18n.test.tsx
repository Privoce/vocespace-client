import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
const storage = vi.hoisted(() => ({ getItem: vi.fn(), setItem: vi.fn() }));
const device = vi.hoisted(() => ({
  read: vi.fn(),
  foreground: undefined as undefined | ((state: string) => void),
  remove: vi.fn(),
}));
vi.mock('../src/i18n/system-language', () => ({ readSystemLanguage: device.read }));
vi.mock('../src/ui/SettingsIcon', () => ({ SettingsIcon: () => null }));
vi.mock('../src/ui/settings-widgets', () => ({
  SettingsSelect: ({ label, value, options, onChange }: {
    label: string;
    value: string;
    options: readonly { value: string; label: string }[];
    onChange: (value: string) => void;
  }) => (
    <select aria-label={label} value={value} onChange={(event) => onChange?.(event.target.value)}>
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  ),
}));
vi.mock('react-native', () => ({
  AppState: {
    addEventListener: (_event: string, listener: (state: string) => void) => {
      device.foreground = listener;
      return { remove: device.remove };
    },
  },
}));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: storage,
}));
import { NativeI18nProvider, useI18n } from '../src/i18n';
import { LanguageSelect } from '../src/ui/LanguageSelect';
function Fixture() {
  const { t, locale, changeLocale, error } = useI18n();
  return (
    <>
      <output>
        {locale}:{t('settings.title')}
      </output>
      <button onClick={() => changeLocale('ru')}>Russian</button>
      <button onClick={() => changeLocale('zh')}>Chinese</button>
      {error && <p role="alert">{t(error)}</p>}
    </>
  );
}
afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  storage.getItem.mockResolvedValue('zh');
  storage.setItem.mockResolvedValue(undefined);
  device.read.mockResolvedValue('en');
});
it('follows the system until a manual choice is made, and removes the foreground listener', async () => {
  storage.getItem.mockResolvedValue(null);
  device.read.mockResolvedValue('ru');
  const view = render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  await screen.findByText('ru:Настройки');
  expect(storage.setItem).not.toHaveBeenCalled();
  device.read.mockResolvedValue('zh');
  await act(async () => device.foreground?.('active'));
  expect(screen.getByText('zh:设置')).toBeTruthy();
  fireEvent.click(screen.getByText('Russian'));
  await act(async () => device.foreground?.('active'));
  expect(screen.getByText('ru:Настройки')).toBeTruthy();
  view.unmount();
  expect(device.remove).toHaveBeenCalledOnce();
});
it('does not let a late system result replace a saved language', async () => {
  let finish!: (locale: string) => void;
  device.read.mockImplementationOnce(() => new Promise((resolve) => {
    finish = resolve;
  }));
  render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  await screen.findByText('zh:设置');
  await act(async () => finish('ru'));
  expect(screen.getByText('zh:设置')).toBeTruthy();
});
it('ignores an invalid saved preference and uses English if detection is unavailable', async () => {
  storage.getItem.mockResolvedValue('invalid');
  render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  await screen.findByText('en:Settings');
  expect(storage.setItem).not.toHaveBeenCalled();
});
it('shares and persists the choice between profile and meeting selectors across restarts', async () => {
  const content = (
    <NativeI18nProvider>
      <LanguageSelect />
      <LanguageSelect />
    </NativeI18nProvider>
  );
  const view = render(content);
  await waitFor(() =>
    expect((screen.getAllByRole('combobox')[0] as HTMLSelectElement).value).toBe('zh'),
  );
  fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'ru' } });
  await waitFor(() => expect(storage.setItem).toHaveBeenLastCalledWith('vocespace.locale.v1', 'ru'));
  expect((screen.getAllByRole('combobox')[1] as HTMLSelectElement).value).toBe('ru');
  view.unmount();
  storage.getItem.mockResolvedValue('ru');
  render(content);
  await waitFor(() =>
    expect((screen.getAllByRole('combobox')[0] as HTMLSelectElement).value).toBe('ru'),
  );
});
it('restores a saved language and translates all mounted settings immediately', async () => {
  render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  await waitFor(() => expect(screen.getByText('zh:设置')).toBeTruthy());
  fireEvent.click(screen.getByText('Russian'));
  await waitFor(() => expect(screen.getByText('ru:Настройки')).toBeTruthy());
  expect(storage.setItem).toHaveBeenCalledWith('vocespace.locale.v1', 'ru');
});
it('does not overwrite a new choice with a late disk read', async () => {
  let resolve!: (locale: string) => void;
  storage.getItem.mockImplementation(
    () =>
      new Promise<string>((done) => {
        resolve = done;
      }),
  );
  render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  fireEvent.click(screen.getByText('Russian'));
  await act(async () => resolve('zh'));
  expect(screen.getByText('ru:Настройки')).toBeTruthy();
});
it('serializes rapid changes and reports persistence failure without reverting the visible language', async () => {
  let resolve!: () => void;
  storage.setItem.mockImplementationOnce(
    () =>
      new Promise<void>((done) => {
        resolve = done;
      }),
  );
  render(
    <NativeI18nProvider>
      <Fixture />
    </NativeI18nProvider>,
  );
  await screen.findByText('zh:设置');
  fireEvent.click(screen.getByText('Russian'));
  fireEvent.click(screen.getByText('Chinese'));
  await waitFor(() => expect(storage.setItem).toHaveBeenCalledTimes(1));
  await act(async () => resolve());
  await waitFor(() =>
    expect(storage.setItem).toHaveBeenLastCalledWith('vocespace.locale.v1', 'zh'),
  );
  storage.setItem.mockRejectedValueOnce(new Error('disk unavailable'));
  fireEvent.click(screen.getByText('Russian'));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(screen.getByText('ru:Настройки')).toBeTruthy();
});

it('keeps mobile labels and interpolation placeholders aligned across locales', async () => {
  const { translations, createTranslator } = await import('@vocespace/i18n');
  const placeholders = (value: string) => (value.match(/\{\w+\}/g) ?? []).sort();
  for (const language of ['en', 'zh', 'ru'] as const) {
    const dictionary = translations[language];
    expect(Object.keys(dictionary.mobile_ui).sort()).toEqual(Object.keys(translations.en.mobile_ui).sort());
    for (const [key, value] of Object.entries(dictionary.mobile_ui)) {
      expect(value.trim()).not.toBe('');
      expect(placeholders(value)).toEqual(placeholders(translations.en.mobile_ui[key as keyof typeof dictionary.mobile_ui]));
    }
    const t = createTranslator(language);
    expect(t('mobile_ui.invite_screen', { name: 'Alex' })).toContain('Alex');
    expect(t('native_account.preview_hint', { seconds: 10 })).toContain('10');
    expect(dictionary.common.whiteboard.title).toBeTruthy();
  }
});

it('localizes nested meeting failures without losing API diagnostics', async () => {
  const { createTranslator } = await import('@vocespace/i18n');
  const { ApiError } = await import('@vocespace/client-sdk');
  const { JoinError } = await import('../src/conference/join-error');
  const { meetingFailure } = await import('../src/conference/meetingFailure');
  const error = new JoinError('connect', new ApiError(403, 'GUEST_DENIED', 'denied'));
  for (const locale of ['en', 'zh', 'ru'] as const) {
    const t = createTranslator(locale);
    const message = meetingFailure(error, t);
    expect(message).toContain(t('mobile_ui.connect'));
    expect(message).toContain(t('mobile_ui.GUEST_DENIED'));
    expect(message).toContain('403 / GUEST_DENIED');
    expect(message).not.toContain('mobile_ui.');
  }
});

it('uses the active translator for cleanup actions and the Members subtitle', async () => {
  const { createTranslator } = await import('@vocespace/i18n');
  const { leaveActionLabel, memberCountLabel } = await import('../src/conference/meetingLabels');
  const en = createTranslator('en');
  expect(leaveActionLabel(en, 'joining')).toBe('Cancel joining');
  expect(leaveActionLabel(en, 'error')).toBe('Retry leaving');
  expect(leaveActionLabel(en, 'leaving')).toBe('Leaving');
  expect(leaveActionLabel(en, 'joined')).toBe('Leave meeting');
  expect(memberCountLabel(en, 1)).toBe('1 member in this meeting');
  expect(memberCountLabel(en, 2)).toBe('2 members in this meeting');
  expect(memberCountLabel(createTranslator('ru'), 1)).toBe('Участников на встрече: 1');
  expect(memberCountLabel(createTranslator('zh'), 1)).toBe('会议成员：1 人');
});
