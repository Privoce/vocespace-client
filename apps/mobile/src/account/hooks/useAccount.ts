import { analytics } from '../../analytics';
import type { AnalyticsEvent } from '@vocespace/contracts';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ApiError } from '@vocespace/client-sdk';
import { parseAccountSession, type AccountSession, type AccountUser } from '@vocespace/contracts';
import { configuredAccountClient } from '../client';
import type { AuthMode } from '../model';
import { googleSession, GoogleCancelled } from '../google';
const prefsKey = (id: string) => `vocespace.account.preferences.${id}`;
const errorKeys: Record<string, string> = {
  GOOGLE_FLOW_EXPIRED: 'google_failed',
  GOOGLE_FAILED: 'google_failed',
  ACCOUNT_STORAGE_UNAVAILABLE: 'storage_unavailable',
  PROFILE_UPDATE_FAILED: 'profile_failed',
  AVATAR_TOO_LARGE: 'avatar_size',
  AVATAR_INVALID_IMAGE: 'avatar_format',
  AVATAR_UPDATE_FAILED: 'avatar_failed',
  AUTH_INVALID_CREDENTIALS: 'invalid_credentials',
  AUTH_INVALID_CODE: 'invalid_code',
  EMAIL_CONFIRMATION_REQUIRED: 'confirmation_required',
  EMAIL_NOT_CONFIRMED: 'confirm_email',
  AUTH_RATE_LIMITED: 'rate_limited',
  EMAIL_ALREADY_REGISTERED: 'email_exists',
  PASSWORD_TOO_SHORT: 'password_short',
  PASSWORD_TOO_WEAK: 'password_short',
  AUTH_NOT_CONFIGURED: 'not_configured',
  ACCOUNT_DELETION_NOT_CONFIGURED: 'deletion_not_configured',
  ACCOUNT_DELETION_FAILED: 'deletion_failed',
};
const failure = (error: unknown) => {
  const code = error instanceof ApiError ? error.code : 'AUTH_UNAVAILABLE';
  return `account_auth.${errorKeys[code] || 'unavailable'}`;
};

export function useAccount() {
  const [client] = useState(configuredAccountClient);
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<AccountUser>();
  const [screen, setScreen] = useState<AuthMode | null>('welcome');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const [message, setMessage] = useState<string>();
  const [preferences, setPreferences] = useState({ notifications: true, gestures: true });
  const session = useRef<AccountSession | undefined>(undefined);
  const remember = useRef(true);
  const active = useRef(false);
  const flight = useRef(false);
  const restoring = useRef<Promise<void> | undefined>(undefined);
  async function persist(next: AccountSession) {
    if (!client) throw new Error();
    // Keep a rotated refresh token in memory even when keychain is temporarily unavailable.
    session.current = next;
    if (remember.current) await client.write(JSON.stringify(next));
    else await client.clear();
  }
  async function validated() {
    if (!client || !session.current) throw new ApiError(401, 'AUTH_SESSION_REQUIRED', 'No account');
    if (session.current.expiresAt <= Date.now() + 60_000)
      await persist(await client.api.refresh(session.current.refreshToken));
    const current = await client.api.me(session.current!.accessToken);
    session.current!.user = current;
    return current;
  }
  const latestValidated = useRef(validated);
  latestValidated.current = validated;
  useEffect(() => {
    active.current = true;
    const restore = async (initial = false) => {
      if (flight.current) return;
      flight.current = true;
      try {
        if (!client) return;
        if (initial) {
          const raw = await client.read();
          if (!raw) return;
          try {
            session.current = parseAccountSession(JSON.parse(raw));
          } catch {
            await client.clear();
            return;
          }
        }
        if (!session.current) return;
        const current = await latestValidated.current();
        const raw = await AsyncStorage.getItem(prefsKey(current.id));
        if (!active.current) return;
        setUser(current);
        setScreen(null);
        setError(undefined);
        try {
          const saved = JSON.parse(raw || '{}');
          setPreferences({
            notifications: saved.notifications !== false,
            gestures: saved.gestures !== false,
          });
        } catch {
          setPreferences({ notifications: true, gestures: true });
        }
      } catch (error) {
        if (!active.current) return;
        if (error instanceof ApiError && error.status === 401) {
          session.current = undefined;
          await client?.clear().catch(() => undefined);
          setUser(undefined);
          setScreen('login');
        }
        setError(failure(error));
      } finally {
        flight.current = false;
        if (active.current && initial) setReady(true);
      }
    };
    const startRestore = (initial = false) => {
      if (restoring.current) return;
      const pending = restore(initial);
      restoring.current = pending;
      void pending.finally(() => {
        if (restoring.current === pending) restoring.current = undefined;
      });
    };
    startRestore(true);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') startRestore();
    });
    return () => {
      active.current = false;
      subscription.remove();
    };
    // The configured client is stable; session and transport live in refs.
  }, [client]);
  async function run(work: () => Promise<void>, event?: AnalyticsEvent, data: Record<string, unknown> = {}) {
    if (flight.current || !ready) return false;
    if (!client) {
      setError('account_auth.not_configured');
      return false;
    }
    flight.current = true;
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    const operation = event ? analytics.begin(event, data) : undefined;
    try {
      await work();
      operation?.end('success');
      return true;
    } catch (error) {
      if (error instanceof GoogleCancelled) {
        operation?.end('cancelled');
        return false;
      }
      operation?.fail(error);
      if (active.current) setError(failure(error));
      return false;
    } finally {
      flight.current = false;
      if (active.current) setBusy(false);
    }
  }
  const completeLogin = async (next: AccountSession, save: boolean) => {
    remember.current = save;
    try {
      await persist(next);
    } catch (error) {
      await client!.api.logout(next.accessToken).catch(() => undefined);
      session.current = undefined;
      await client!.clear().catch(() => undefined);
      throw error;
    }
    if (!active.current) return;
    setUser(next.user);
    setPreferences({ notifications: true, gestures: true });
    setScreen(null);
    // Profile is refreshed by /me, using the platform's existing user_info record.
    try {
      const current = await validated();
      if (active.current) setUser(current);
    } catch {
      /* Login already succeeded; retry profile lookup on foreground. */
    }
  };
  const google = (save: boolean) =>
    run(async () => {
      const next = await googleSession(client!.api);
      await completeLogin(next, save);
    }, 'account_login', { method: 'google', remember_me: save });
  const authenticate = (email: string, password: string, save: boolean, code?: string) =>
    run(async () => {
      const next = screen === 'register'
        ? await client!.api.verifyRegistration(email, code || '')
        : await client!.api.login(email, password);
      await completeLogin(next, save);
    }, screen === 'register' ? 'account_register' : 'account_login', screen === 'register' ? { step: 'verify' } : { method: 'email_password', remember_me: save });
  const logout = () =>
    run(async () => {
      if (session.current) {
        try {
          if (session.current.expiresAt <= Date.now())
            await persist(await client!.api.refresh(session.current.refreshToken));
          await client!.api.logout(session.current!.accessToken);
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 401)) throw error;
        }
      }
      await client!.clear();
      session.current = undefined;
      setUser(undefined);
      setScreen(null);
    });
  const remove = (password: string) =>
    run(async () => {
      const current = await validated();
      await analytics.run('account_delete', { source: 'profile', auth_state: 'signed_in' }, () => client!.api.remove(session.current!.accessToken, password));
      session.current = undefined;
      setUser(undefined);
      setScreen('login');
      await client!.clear();
      await AsyncStorage.removeItem(prefsKey(current.id));
      setMessage('account_auth.deleted');
    });
  return {
    ready,
    busy,
    error,
    message,
    screen,
    signedIn: !!user,
    profile: {
      id: user?.id || '',
      email: user?.email || '',
      nickname: user?.nickname || '',
      username: user?.username || '',
      avatar: user?.avatar,
      ...preferences,
    },
    mediaAccessToken: async () => {
      await restoring.current;
      await latestValidated.current();
      return session.current!.accessToken;
    },
    listSpaces: async () => {
      await restoring.current;
      await latestValidated.current();
      return client!.api.spaces(session.current!.accessToken);
    },
    authenticate,
    google,
    updateNickname: async (nickname: string) => {
      await restoring.current;
      if (!active.current) return false;
      return run(async () => {
        await validated();
        const updated = await client!.api.profile(session.current!.accessToken, nickname);
        if (!active.current) return;
        setUser(updated);
        await persist({ ...session.current!, user: updated });
      });
    },
    uploadAvatar: async (file: FormData) => {
      // Returning from the system picker may trigger a foreground session refresh first.
      await restoring.current;
      if (!active.current) return false;
      return run(async () => {
        await validated();
        const updated = await client!.api.avatar(session.current!.accessToken, file);
        if (!active.current) return;
        setUser(updated);
        await persist({ ...session.current!, user: updated });
      });
    },
    sendRegistrationCode: (email: string, password: string, resend: boolean) =>
      run(async () => {
        await client!.api.sendRegistrationCode(email, password, resend);
        setMessage('account_auth.code_sent');
      }, 'account_register', { step: resend ? 'resend_code' : 'send_code' }),
    resetPassword: (email: string, code: string, password: string) =>
      run(async () => {
        await client!.api.resetCode(email, code, password);
        setScreen('login');
        setMessage('account_auth.reset_done');
      }, 'account_password_reset', { step: 'reset' }),
    logout,
    remove,
    forgot: (email: string, resend = false) =>
      run(async () => {
        await client!.api.forgot(email);
        setMessage('account_auth.reset_sent');
        setScreen('reset');
      }, 'account_password_reset', { step: resend ? 'resend_code' : 'send_code' }),
    update: (patch: Partial<{ notifications: boolean; gestures: boolean }>) => {
      // These device preferences stay local; account profile edits go through the API.
      const next = {
        notifications: patch.notifications ?? preferences.notifications,
        gestures: patch.gestures ?? preferences.gestures,
      };
      setPreferences(next);
      if (user)
        void AsyncStorage.setItem(prefsKey(user.id), JSON.stringify(next)).catch(() =>
          setError('native_account.storage_error'),
        );
    },
    open: (mode: AuthMode) => {
      if (!flight.current) {
        setError(undefined);
        setMessage(undefined);
        setScreen(mode);
      }
    },
    browse: () => {
      if (!flight.current) {
        setScreen(null);
        setError(undefined);
        setMessage(undefined);
      }
    },
  };
}
export type AccountModel = ReturnType<typeof useAccount>;
