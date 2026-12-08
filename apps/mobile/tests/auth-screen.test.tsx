import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { AccountModel } from '../src/account/hooks/useAccount';
const mock = vi.hoisted(() => ({ alert: vi.fn() }));
vi.mock('react-native', () => ({
  Alert: { alert: mock.alert },
  StyleSheet: { create: (value: unknown) => value },
  ScrollView: ({ children }: any) => <div>{children}</div>,
  View: ({ children }: any) => <div>{children}</div>,
  Text: ({ children }: any) => <span>{children}</span>,
  Pressable: ({ children, onPress, disabled }: any) => <button onClick={onPress} disabled={disabled}>{children}</button>,
}));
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
afterEach(cleanup);
it('renders one enabled send/register button and switches its action after code entry', async () => {
  const account = { ready: true, busy: false, screen: 'register',
    sendRegistrationCode: vi.fn().mockResolvedValue(true), authenticate: vi.fn().mockResolvedValue(true) } as unknown as AccountModel;
  render(<AuthScreen account={account} onBrowse={vi.fn()} />);
  const button = screen.getByRole('button', { name: 'account_auth.send_code' }) as HTMLButtonElement;
  expect(button.disabled).toBe(false);
  expect(screen.queryByRole('button', { name: 'native_account.register' })).not.toBeNull(); // tab
  fireEvent.change(screen.getByLabelText('native_account.email'), { target: { value: 'person@example.test' } });
  fireEvent.change(screen.getByLabelText('native_account.password'), { target: { value: 'password' } });
  fireEvent.click(button);
  expect(mock.alert).toHaveBeenCalledOnce();
  expect(account.sendRegistrationCode).not.toHaveBeenCalled();
  await act(async () => { mock.alert.mock.calls[0][2][1].onPress(); });
  expect((screen.getByLabelText('legal.accept_label') as HTMLInputElement).checked).toBe(true);
  expect(account.sendRegistrationCode).toHaveBeenCalledOnce();
  fireEvent.change(screen.getByLabelText('account_auth.code_label'), { target: { value: '123456' } });
  // There is a registration tab and exactly one form submit action.
  const register = screen.getAllByRole('button', { name: 'native_account.register' });
  expect(register).toHaveLength(2);
  await act(async () => { fireEvent.click(register[1]); });
  expect(account.authenticate).toHaveBeenCalledWith('person@example.test', 'password', true, '123456');
});
