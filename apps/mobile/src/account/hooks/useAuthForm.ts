import { useEffect, useRef, useState } from 'react';
import type { AccountModel } from './useAccount';

export function useAuthForm(account: AccountModel, confirmConsent: () => Promise<boolean> = async () => false) {
  const [registrationStep, setRegistrationStep] = useState<'details' | 'code'>('details');
  const [confirming, setConfirming] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const [email, setEmailValue] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [accepted, setAccepted] = useState(false);
  const [remember, setRemember] = useState(true);
  const [invalid, setInvalid] = useState<string>();
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [sentEmail, setSentEmail] = useState('');
  const [retryAt, setRetryAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const flight = useRef(false);
  const normalizedEmail = email.trim().toLowerCase();
  const seconds = Math.max(0, Math.ceil((retryAt - now) / 1000));
  const recoverySent = recoveryEmail === normalizedEmail && !!recoveryEmail;
  const registrationSent = sentEmail === normalizedEmail && !!sentEmail;
  useEffect(() => {
    if (!retryAt) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= retryAt) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [retryAt]);
  const validEmail = () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setInvalid('native_account.email_invalid');
      return false;
    }
    return true;
  };
  const consentRequired = () => {
    if (!accepted && (account.screen === 'login' || account.screen === 'register')) {
      setInvalid('legal.accept_required');
      return true;
    }
    return false;
  };
  const sendCode = async (consented = false) => {
    if (account.screen === 'register' && !consented && consentRequired()) return;
    if (flight.current || account.busy) return;
    if (Date.now() < retryAt) { setInvalid('account_auth.rate_limited'); return; }
    if (!validEmail()) return;
    if (account.screen !== 'login' && password.length < 8) {
      setInvalid('account_auth.password_short');
      return;
    }
    flight.current = true;
    setInvalid(undefined);
    try {
      const registration = account.screen === 'register';
      const ok = registration
        ? await account.sendRegistrationCode(normalizedEmail, password, registrationSent)
        : await account.forgot(normalizedEmail, account.screen === 'reset');
      if (ok) {
        if (registration) { setSentEmail(normalizedEmail); setRegistrationStep('code'); }
        else setRecoveryEmail(normalizedEmail);
        setCode('');
        setNow(Date.now());
        setRetryAt(Date.now() + 60_000);
      }
    } finally {
      flight.current = false;
    }
  };
  const submit = async (method: 'email' | 'google' = 'email', consented = false): Promise<void> => {
    if (flight.current || account.busy) return;
    if ((account.screen === 'register' || account.screen === 'login') && !accepted && !consented) {
      flight.current = true;
      setConfirming(true);
      let agree = false;
      try { agree = await confirmConsent(); }
      finally { flight.current = false; if (mounted.current) setConfirming(false); }
      if (!mounted.current) return;
      if (!agree) { setInvalid('legal.accept_required'); return; }
      setAccepted(true);
      setInvalid(undefined);
      return submit(method, true);
    }
    if (method === 'google') {
      setInvalid(undefined);
      await account.google(remember);
      return;
    }
    if (account.screen === 'register' && registrationStep === 'details' && registrationSent) {
      setRegistrationStep('code');
      return;
    }
    if (account.screen === 'forgot' && recoverySent && password.length >= 8) {
      setInvalid(undefined);
      account.open('reset');
      return;
    }
    if (account.screen === 'forgot' || (account.screen === 'register' && registrationStep === 'details'))
      return sendCode(consented);
    if (!consented && consentRequired()) return;
    if (flight.current || account.busy || !validEmail()) return;
    if (password.length < (account.screen === 'login' ? 1 : 8)) {
      setInvalid('account_auth.password_short');
      return;
    }
    if (account.screen !== 'login' && !/^\d{6}$/.test(code)) {
      setInvalid('account_auth.invalid_code');
      return;
    }
    if ((account.screen === 'register' && !registrationSent) || (account.screen === 'reset' && !recoverySent)) {
      setInvalid('account_auth.send_code_first');
      return;
    }
    flight.current = true;
    setInvalid(undefined);
    try {
      const ok =
        account.screen === 'reset'
          ? await account.resetPassword(normalizedEmail, code, password)
          : await account.authenticate(normalizedEmail, password, remember, code);
      if (ok) {
        setPassword('');
        setCode('');
        setSentEmail('');
        setRecoveryEmail('');
      }
    } finally {
      flight.current = false;
    }
  };
  return {
    editRecovery: () => {
      if (account.busy || flight.current) return;
      setInvalid(undefined);
      setCode('');
      account.open('forgot');
    },
    registrationStep,
    editRegistration: () => {
      if (account.busy || flight.current) return;
      setRegistrationStep('details');
      setCode('');
      setInvalid(undefined);
    },
    confirming,
    email,
    setEmail: (value: string) => {
      setRegistrationStep('details');
      setEmailValue(value);
      setCode('');
      setSentEmail('');
      setRecoveryEmail('');
    },
    password,
    setPassword,
    code,
    setCode,
    accepted,
    setAccepted: (value: boolean) => {
      setAccepted(value);
      if (value && invalid === 'legal.accept_required') setInvalid(undefined);
    },
    remember,
    setRemember,
    invalid,
    submit,
    google: () => submit('google'),
    sendCode,
    seconds,
    registrationSent,
    open: (mode: Parameters<AccountModel['open']>[0]) => {
      if (account.busy || flight.current) return;
      setRegistrationStep('details');
      setInvalid(undefined);
      setPassword('');
      setCode('');
      setSentEmail('');
      setRecoveryEmail('');
      account.open(mode);
    },
  };
}
