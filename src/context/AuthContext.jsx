import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { customerAuthApi } from '../api/storefront';
import { isAbortError, setAuthFailureHandler } from '../api/client';
import { tokenStore } from '../api/tokens';
import { useToast } from './ToastContext';

/* Customer authentication. Uses only the customer token; the admin session lives in AdminAuthContext. */
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [customer, setCustomer] = useState(null);
  const [status, setStatus] = useState(() => (tokenStore.get('customer') ? 'loading' : 'guest'));

  const endSession = useCallback(() => {
    tokenStore.clear('customer');
    setCustomer(null);
    setStatus('guest');
  }, []);

  // Validate a stored token on app start (GET /auth/me).
  useEffect(() => {
    if (!tokenStore.get('customer')) return undefined;
    const controller = new AbortController();
    customerAuthApi.me({ signal: controller.signal })
      .then(({ data }) => { setCustomer(data); setStatus('authed'); })
      .catch((err) => {
        if (isAbortError(err)) return;
        if (err.status === 401 || err.status === 403) endSession();
        else setStatus('guest'); // server unreachable: keep the token, treat as signed out for now
      });
    return () => controller.abort();
  }, [endSession]);

  // 401 / ACCOUNT_DISABLED on any customer request ends the session.
  useEffect(() => setAuthFailureHandler('customer', (err) => {
    if (!tokenStore.get('customer')) return;
    endSession();
    toast.error(err.code === 'ACCOUNT_DISABLED'
      ? 'Your account has been deactivated. Please contact the store.'
      : 'Your session has expired. Please log in again.');
  }), [endSession, toast]);

  // Logout or login in another tab.
  useEffect(() => tokenStore.subscribe((scope, token) => {
    if (scope !== 'customer') return;
    if (!token) { setCustomer(null); setStatus('guest'); }
  }), []);

  const startSession = useCallback((session) => {
    tokenStore.set('customer', session.token);
    setCustomer(session.account);
    setStatus('authed');
    return session.account;
  }, []);

  const login = useCallback(async (identifier, password) => {
    const { data } = await customerAuthApi.login({ identifier: identifier.trim(), password });
    return startSession(data);
  }, [startSession]);

  const register = useCallback(async (payload) => {
    const { data } = await customerAuthApi.register(payload);
    return startSession(data);
  }, [startSession]);

  const logout = useCallback(async () => {
    try {
      await customerAuthApi.logout();
    } catch {
      /* the token is removed locally either way */
    }
    endSession();
  }, [endSession]);

  /** Change password returns a new session; the old token stops working. */
  const changePassword = useCallback(async (body) => {
    const { data, message } = await customerAuthApi.changePassword(body);
    startSession(data);
    return message;
  }, [startSession]);

  const value = useMemo(() => ({
    customer,
    status,
    isAuthed: status === 'authed',
    loading: status === 'loading',
    login,
    register,
    logout,
    changePassword,
    setCustomer,
  }), [customer, status, login, register, logout, changePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Context hook lives with its provider (standard pattern).
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
