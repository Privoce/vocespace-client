import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { AccountModel } from '../src/account/hooks/useAccount';
const mock = vi.hoisted(() => ({ alert: vi.fn(), animate: vi.fn(), gesture: {} as any, height: 800 }));
vi.mock('react-native', () => ({
  Alert: { alert: mock.alert },
  useWindowDimensions: () => ({ height: mock.height, width: 390 }),
  PanResponder: { create: (handlers: any) => { mock.gesture = handlers; return { panHandlers: {} }; } },
  Animated: {
    Value: class { interpolate({ outputRange }: any) { return outputRange[0]; } },
    timing: (_value: unknown, config: any) => { mock.animate(config.toValue); return { start() {}, stop() {} }; },
    View: ({ children, style, testID }: any) => <div data-testid={testID} data-max-height={style[1].maxHeight}>{children}</div>,
  },
  StyleSheet: { create: (value: unknown) => value },
  ScrollView: ({ children }: any) => <div>{children}</div>,
  View: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <span>{children}</span>,
  Pressable: ({ children, onPress, disabled, accessibilityLabel, accessibilityState }: any) => <button aria-label={accessibilityLabel} aria-expanded={accessibilityState?.expanded} onClick={onPress} disabled={disabled}>{children}</button>,
}));
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ bottom: 0 }) }));
vi.mock('../src/account/styles', () => ({ accountColors: {}, accountStyles: {} }));
vi.mock('../src/legal/hooks/useLegalNavigation', () => ({ useLegalNavigation: () => vi.fn() }));
vi.mock('../src/i18n', () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock('../src/ui/SvgResource', () => ({ SvgResource: () => null }));
vi.mock('../src/ui/MailOutlined', () => ({ MailOutlined: () => null }));
vi.mock('../src/account/CodeInput', () => ({ CodeInput: ({ value, onChange, label, disabled }: any) =>
  <input aria-label={label} value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} /> }));
vi.mock('@ant-design/react-native/lib/checkbox', () => ({ default: ({ checked, onChange, accessibilityLabel }: any) =>
  <input type="checkbox" aria-label={accessibilityLabel} checked={checked} onChange={onChange} /> }));
vi.mock('../src/ui/controls', () => ({
  IconOutline: () => null,
  Switch: () => null,
  PrimaryButton: ({ children, disabled, onPress }: any) => <button disabled={disabled} onClick={onPress}>{children}</button>,
  Input: ({ value, onChangeText, accessibilityLabel, editable }: any) =>
    <input aria-label={accessibilityLabel} value={value} disabled={editable === false} onChange={(event) => onChangeText(event.target.value)} />,
}));
import { AuthScreen } from '../src/screens/AuthScreen';
afterEach(() => { cleanup(); mock.height = 800; });
it('sends registration code from details, then verifies on a separate page', async () => {
  const account = { ready: true, busy: false, screen: 'register',
    sendRegistrationCode: vi.fn().mockResolvedValue(true), authenticate: vi.fn().mockResolvedValue(true) } as unknown as AccountModel;
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  const button = screen.getByRole('button', { name: 'native_account.register' }) as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  expect(screen.queryByLabelText('account_auth.code_label')).toBeNull();
  fireEvent.change(screen.getByLabelText('native_account.email'), { target: { value: 'person@example.test' } });
  fireEvent.change(screen.getByLabelText('native_account.password'), { target: { value: 'password' } });
  fireEvent.click(button);
  expect(mock.alert).toHaveBeenCalledOnce();
  expect(account.sendRegistrationCode).not.toHaveBeenCalled();
  await act(async () => { mock.alert.mock.calls[0][2][1].onPress(); });
  expect((screen.getByLabelText('legal.accept_label') as HTMLInputElement).checked).toBe(true);
  expect(account.sendRegistrationCode).toHaveBeenCalledOnce();
  expect(screen.queryByLabelText('native_account.password')).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.finish_registration' })); });
  expect(account.authenticate).not.toHaveBeenCalled();
  expect(account.sendRegistrationCode).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByLabelText('account_auth.code_label'), { target: { value: '123456' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.finish_registration' })); });
  expect(account.authenticate).toHaveBeenCalledWith('person@example.test', 'password', true, '123456');
});
it('keeps login clickable and confirms consent before authenticating', async () => {
  const account = { ready: true, busy: false, screen: 'login', authenticate: vi.fn().mockResolvedValue(true) } as unknown as AccountModel;
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  fireEvent.change(screen.getByLabelText('native_account.email'), { target: { value: 'person@example.test' } });
  fireEvent.change(screen.getByLabelText('native_account.password'), { target: { value: 'password' } });
  const button = screen.getByRole('button', { name: 'native_account.login' }) as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  fireEvent.click(button);
  await act(async () => { mock.alert.mock.calls[0][2][0].onPress(); });
  expect(account.authenticate).not.toHaveBeenCalled();
  expect((screen.getByLabelText('legal.accept_label') as HTMLInputElement).checked).toBe(false);
  fireEvent.click(button);
  await act(async () => { mock.alert.mock.calls[1][2][1].onPress(); });
  expect(account.authenticate).toHaveBeenCalledOnce();
});
it('offers sign in, sign up and guest meeting entry on welcome', () => {
  const account = { screen: 'welcome', open: vi.fn() } as unknown as AccountModel;
  const browse = vi.fn();
  render(<AuthScreen account={account} onBrowse={browse} />);
  fireEvent.click(screen.getByRole('button', { name: 'native_account.login' }));
  expect(account.open).toHaveBeenCalledWith('login');
  fireEvent.click(screen.getByRole('button', { name: 'native_account.register' }));
  expect(account.open).toHaveBeenCalledWith('register');
  fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.join_meeting' }));
  expect(browse).toHaveBeenCalledOnce();
});

it('expands welcome on tap or upward gesture and caps its height after rotation', () => {
  const account = { screen: 'welcome', open: vi.fn() } as unknown as AccountModel;
  const view = render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  const heading = screen.getByRole('button', { name: 'native_auth_flow.expand_welcome' });
  expect(heading.getAttribute('aria-expanded')).toBe('false');
  expect(mock.gesture.onMoveShouldSetPanResponderCapture(null, { dx: 30, dy: -5 })).toBe(false);
  expect(mock.gesture.onMoveShouldSetPanResponderCapture(null, { dx: 0, dy: -30 })).toBe(true);
  act(() => mock.gesture.onPanResponderGrant());
  expect(heading.getAttribute('aria-expanded')).toBe('true');
  expect(mock.animate).toHaveBeenLastCalledWith(1);
  expect(screen.getByTestId('welcome-drawer').getAttribute('data-max-height')).toBe('400');
  mock.height = 400;
  view.rerender(<AuthScreen account={account} onBrowse={vi.fn()} />);
  expect(screen.getByTestId('welcome-drawer').getAttribute('data-max-height')).toBe('200');
  view.unmount();
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.expand_welcome' }));
  expect(screen.getByRole('button', { name: 'native_auth_flow.expand_welcome' }).getAttribute('aria-expanded')).toBe('true');
});
it('returns to welcome with the back arrow and keeps alternate actions separate', () => {
  const account = { screen: 'login', ready: true, open: vi.fn() } as unknown as AccountModel;
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  expect(screen.queryByRole('button', { name: 'common.cancel' })).toBeNull();
  expect(screen.getByRole('button', { name: 'native_auth_flow.google' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.create_account' }));
  expect(account.open).toHaveBeenCalledWith('register');
  fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.back' }));
  expect(account.open).toHaveBeenCalledWith('welcome');
});

it('collects a new password before sending recovery mail, then shows only verification inputs', async () => {
  const forgot = vi.fn();
  const resetPassword = vi.fn();
  function Recovery() {
    const [mode, setMode] = useState<AccountModel['screen']>('forgot');
    const account = { screen: mode, ready: true, busy: false, open: setMode,
      forgot: async (...args: unknown[]) => { forgot(...args); setMode('reset'); return true; },
      resetPassword: async (...args: unknown[]) => { resetPassword(...args); setMode('login'); return true; },
    } as unknown as AccountModel;
    return <AuthScreen account={account} onBrowse={vi.fn()} />;
  }
  render(<Recovery />);
  expect(screen.queryByLabelText('account_auth.code_label')).toBeNull();
  fireEvent.change(screen.getByLabelText('native_account.email'), { target: { value: 'person@example.test' } });
  fireEvent.change(screen.getByLabelText('account_auth.new_password'), { target: { value: 'new-password' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'account_auth.reset_password' })); });
  expect(forgot).toHaveBeenCalledWith('person@example.test', false);
  expect(resetPassword).not.toHaveBeenCalled();
  expect(screen.queryByLabelText('account_auth.new_password')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.back' }));
  expect((screen.getByLabelText('account_auth.new_password') as HTMLInputElement).value).toBe('new-password');
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'account_auth.reset_password' })); });
  expect(forgot).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByLabelText('account_auth.code_label'), { target: { value: '123456' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'native_auth_flow.finish_reset' })); });
  expect(resetPassword).toHaveBeenCalledWith('person@example.test', '123456', 'new-password');
  expect(screen.getByRole('button', { name: 'native_account.login' })).toBeTruthy();
});

it.each(['login', 'register'])('requires consent but no password for Google on %s', async (mode) => {
  const account = { ready: true, busy: false, screen: mode, google: vi.fn() } as unknown as AccountModel;
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  const button = screen.getByRole('button', { name: 'native_auth_flow.google' });
  fireEvent.click(button);
  await act(async () => { mock.alert.mock.lastCall![2][0].onPress(); });
  expect(account.google).not.toHaveBeenCalled();
  fireEvent.click(button);
  await act(async () => { mock.alert.mock.lastCall![2][1].onPress(); });
  expect(account.google).toHaveBeenCalledOnce();
});
