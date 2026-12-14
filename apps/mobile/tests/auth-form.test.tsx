import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useAuthForm } from '../src/account/hooks/useAuthForm';
import type { AccountModel } from '../src/account/hooks/useAccount';
function model() {
  return {
    screen: 'register',
    busy: false,
    sendRegistrationCode: vi.fn().mockResolvedValue(true),
    authenticate: vi.fn().mockResolvedValue(true),
    resetPassword: vi.fn().mockResolvedValue(true),
    forgot: vi.fn().mockResolvedValue(true),
    open: vi.fn(),
  } as unknown as AccountModel;
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it('blocks duplicate sends, enables resend only after 60 seconds and binds the code to its email', async () => {
  vi.useFakeTimers();
  const account = model();
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('Person@Example.test');
    hook.result.current.setPassword('password');
    hook.result.current.setAccepted(true);
  });
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(account.sendRegistrationCode).toHaveBeenCalledWith(
    'person@example.test',
    'password',
    false,
  );
  expect(hook.result.current.seconds).toBe(60);
  expect(hook.result.current.registrationSent).toBe(true);
  act(() => vi.advanceTimersByTime(59_000));
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(account.sendRegistrationCode).toHaveBeenCalledTimes(1);
  act(() => vi.advanceTimersByTime(1_000));
  expect(hook.result.current.seconds).toBe(0);
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(account.sendRegistrationCode).toHaveBeenLastCalledWith(
    'person@example.test',
    'password',
    true,
  );
  act(() => {
    hook.result.current.setCode('123456');
    hook.result.current.setEmail('other@example.test');
  });
  expect(hook.result.current.code).toBe('');
  expect(hook.result.current.registrationSent).toBe(false);
  await act(async () => {
    await hook.result.current.submit();
  });
  expect(account.authenticate).not.toHaveBeenCalled();
  hook.unmount();
  expect(vi.getTimerCount()).toBe(0);
});
it('does not start a cooldown on failed mail delivery and validates before sending', async () => {
  const account = model();
  vi.mocked(account.sendRegistrationCode).mockResolvedValue(false);
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('invalid');
    hook.result.current.setPassword('password');
    hook.result.current.setAccepted(true);
  });
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(account.sendRegistrationCode).not.toHaveBeenCalled();
  act(() => hook.result.current.setEmail('person@example.test'));
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(hook.result.current.seconds).toBe(0);
  expect(hook.result.current.registrationSent).toBe(false);
});
it('verifies the registration code before sign-in and clears password/code on success', async () => {
  const account = model();
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('person@example.test');
    hook.result.current.setPassword('password');
    hook.result.current.setAccepted(true);
  });
  await act(async () => {
    await hook.result.current.sendCode();
  });
  act(() => hook.result.current.setCode('12345'));
  await act(async () => {
    await hook.result.current.submit();
  });
  expect(account.authenticate).not.toHaveBeenCalled();
  act(() => {
    hook.result.current.setCode('123456');
    hook.result.current.setRemember(false);
  });
  await act(async () => {
    await hook.result.current.submit();
  });
  expect(account.authenticate).toHaveBeenCalledWith(
    'person@example.test',
    'password',
    false,
    '123456',
  );
  expect(hook.result.current.password).toBe('');
  expect(hook.result.current.code).toBe('');
});

it('requires explicit consent for login, registration and registration email, but not recovery', async () => {
  const account = model();
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('person@example.test');
    hook.result.current.setPassword('password');
  });
  expect(hook.result.current.accepted).toBe(false);
  await act(async () => {
    await hook.result.current.sendCode();
    await hook.result.current.submit();
  });
  expect(account.sendRegistrationCode).not.toHaveBeenCalled();
  expect(account.authenticate).not.toHaveBeenCalled();
  expect(hook.result.current.invalid).toBe('legal.accept_required');
  account.screen = 'login';
  hook.rerender();
  await act(async () => {
    await hook.result.current.submit();
  });
  expect(account.authenticate).not.toHaveBeenCalled();
  act(() => hook.result.current.setAccepted(true));
  await act(async () => {
    await hook.result.current.submit();
  });
  expect(account.authenticate).toHaveBeenCalledOnce();
  act(() => { hook.result.current.setAccepted(false); hook.result.current.setPassword('new-password'); });
  account.screen = 'forgot';
  hook.rerender();
  await act(async () => {
    await hook.result.current.sendCode();
  });
  expect(account.forgot).toHaveBeenCalledOnce();
});

it('uses one registration action: confirms consent, checks it, sends code, then registers', async () => {
  const account = model();
  const confirm = vi.fn().mockResolvedValue(true);
  const hook = renderHook(() => useAuthForm(account, confirm));
  act(() => { hook.result.current.setEmail('person@example.test'); hook.result.current.setPassword('password'); });
  await act(async () => { await hook.result.current.submit(); });
  expect(confirm).toHaveBeenCalledOnce();
  expect(hook.result.current.accepted).toBe(true);
  expect(account.sendRegistrationCode).toHaveBeenCalledOnce();
  expect(account.authenticate).not.toHaveBeenCalled();
  act(() => { hook.result.current.setCode('123456'); });
  await act(async () => { await hook.result.current.submit(); });
  expect(confirm).toHaveBeenCalledOnce();
  expect(account.authenticate).toHaveBeenCalledWith('person@example.test', 'password', true, '123456');
});
it('cancelled consent does not check the agreement or send mail; duplicate taps share one dialog', async () => {
  const account = model();
  let finish!: (agree: boolean) => void;
  const confirm = vi.fn(() => new Promise<boolean>((resolve) => { finish = resolve; }));
  const hook = renderHook(() => useAuthForm(account, confirm));
  act(() => { hook.result.current.setEmail('person@example.test'); hook.result.current.setPassword('password'); });
  await act(async () => {
    const first = hook.result.current.submit();
    await hook.result.current.submit();
    finish(false);
    await first;
  });
  expect(confirm).toHaveBeenCalledOnce();
  expect(hook.result.current.accepted).toBe(false);
  expect(account.sendRegistrationCode).not.toHaveBeenCalled();
});

it('stays on details after delivery failure and preserves cooldown when returning from verification', async () => {
  const account = model();
  vi.mocked(account.sendRegistrationCode).mockResolvedValueOnce(false).mockResolvedValue(true);
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('person@example.test');
    hook.result.current.setPassword('password');
    hook.result.current.setAccepted(true);
  });
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.registrationStep).toBe('details');
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.registrationStep).toBe('code');
  const sends = vi.mocked(account.sendRegistrationCode).mock.calls.length;
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.invalid).toBe('account_auth.invalid_code');
  expect(account.sendRegistrationCode).toHaveBeenCalledTimes(sends);
  act(() => hook.result.current.editRegistration());
  expect(hook.result.current.registrationStep).toBe('details');
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.registrationStep).toBe('code');
  expect(account.sendRegistrationCode).toHaveBeenCalledTimes(sends);
  expect(hook.result.current.seconds).toBeGreaterThan(0);
});
it('returns to details and clears registration proof when email changes', async () => {
  const account = model();
  const hook = renderHook(() => useAuthForm(account));
  act(() => {
    hook.result.current.setEmail('person@example.test');
    hook.result.current.setPassword('password');
    hook.result.current.setAccepted(true);
  });
  await act(async () => { await hook.result.current.submit(); });
  act(() => { hook.result.current.setCode('123456'); hook.result.current.setEmail('another@example.test'); });
  expect(hook.result.current.registrationStep).toBe('details');
  expect(hook.result.current.registrationSent).toBe(false);
  expect(hook.result.current.code).toBe('');
});

it('validates recovery details before sending and preserves the password after delivery failure', async () => {
  const account = model();
  account.screen = 'forgot';
  vi.mocked(account.forgot).mockResolvedValue(false);
  const hook = renderHook(() => useAuthForm(account));
  act(() => hook.result.current.setEmail('person@example.test'));
  await act(async () => { await hook.result.current.submit(); });
  expect(account.forgot).not.toHaveBeenCalled();
  expect(hook.result.current.invalid).toBe('account_auth.password_short');
  act(() => hook.result.current.setPassword('new-password'));
  await act(async () => { await hook.result.current.submit(); });
  expect(account.forgot).toHaveBeenCalledWith('person@example.test', false);
  expect(hook.result.current.seconds).toBe(0);
  expect(hook.result.current.password).toBe('new-password');
  expect(account.resetPassword).not.toHaveBeenCalled();
});
it('retains recovery details across verification failure and back navigation without resending', async () => {
  const account = model();
  account.screen = 'forgot';
  vi.mocked(account.open).mockImplementation((mode) => { account.screen = mode; });
  vi.mocked(account.forgot).mockImplementation(async () => { account.screen = 'reset'; return true; });
  const hook = renderHook(() => useAuthForm(account));
  act(() => { hook.result.current.setEmail('Person@Example.test'); hook.result.current.setPassword('new-password'); });
  await act(async () => { await hook.result.current.submit(); });
  expect(account.screen).toBe('reset');
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.invalid).toBe('account_auth.invalid_code');
  expect(account.resetPassword).not.toHaveBeenCalled();
  act(() => hook.result.current.editRecovery());
  expect(account.screen).toBe('forgot');
  expect(hook.result.current.password).toBe('new-password');
  await act(async () => { await hook.result.current.submit(); });
  hook.rerender();
  expect(account.screen).toBe('reset');
  expect(account.forgot).toHaveBeenCalledOnce();
  expect(hook.result.current.seconds).toBeGreaterThan(0);
  vi.mocked(account.resetPassword).mockResolvedValueOnce(false).mockResolvedValue(true);
  act(() => hook.result.current.setCode('123456'));
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.password).toBe('new-password');
  expect(hook.result.current.code).toBe('123456');
  await act(async () => { await hook.result.current.submit(); });
  expect(account.resetPassword).toHaveBeenLastCalledWith('person@example.test', '123456', 'new-password');
  expect(hook.result.current.password).toBe('');
  expect(hook.result.current.code).toBe('');
});
it('invalidates recovery verification on email change and clears the password when leaving', async () => {
  const account = model();
  account.screen = 'forgot';
  vi.mocked(account.open).mockImplementation((mode) => { account.screen = mode; });
  const hook = renderHook(() => useAuthForm(account));
  act(() => { hook.result.current.setEmail('person@example.test'); hook.result.current.setPassword('new-password'); });
  await act(async () => { await hook.result.current.submit(); });
  act(() => { hook.result.current.setEmail('other@example.test'); hook.result.current.setCode('123456'); });
  account.screen = 'reset';
  hook.rerender();
  await act(async () => { await hook.result.current.submit(); });
  expect(hook.result.current.invalid).toBe('account_auth.send_code_first');
  expect(account.resetPassword).not.toHaveBeenCalled();
  act(() => hook.result.current.open('login'));
  expect(hook.result.current.password).toBe('');
  expect(hook.result.current.code).toBe('');
});
