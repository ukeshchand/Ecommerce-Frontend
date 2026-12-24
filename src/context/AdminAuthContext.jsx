import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { adminAuthApi } from '../api/admin';
import { isAbortError, setAuthFailureHandler } from '../api/client';
import { tokenStore } from '../api/tokens';
import { useToast } from './ToastContext';

/* Admin authentication. Mounted only under /admin and uses only the admin token. */
const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const toast = useToast();
  const [admin, setAdmin] = useState(null);
  const [status, setStatus] = useState(() => (tokenStore.get('admin') ? 'loading' : 'guest'));

  const endSession = useCallback(() => {
    tokenStore.clear('admin');
    setAdmin(null);
    setStatus('guest');
  }, []);

  useEffect(() => {
    if (!tokenStore.get('admin')) return undefined;
    const controller = new AbortController();
    adminAuthApi.me({ signal: controller.signal })
      .then(({ data }) => { setAdmin(data); setStatus('authed'); })
      .catch((err) => {
        if (isAbortError(err)) return;
        if (err.status === 401 || err.status === 403) endSession();
        else { setStatus('error'); toast.error(err); }
      });
    return () => controller.abort();
  }, [endSession, toast]);

  useEffect(() => setAuthFailureHandler('admin', (err) => {
    if (!tokenStore.get('admin')) return;
    endSession();
    toast.error(err.code === 'ACCOUNT_DISABLED'
      ? 'This admin account has been deactivated.'
      : 'Your admin session has expired. Please log in again.');
  }), [endSession, toast]);

  useEffect(() => tokenStore.subscribe((scope, token) => {
    if (scope === 'admin' && !token) { setAdmin(null); setStatus('guest'); }
  }), []);

  const startSession = useCallback((session) => {
    tokenStore.set('admin', session.token);
    setAdmin(session.account);
    setStatus('authed');
    return session.account;
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await adminAuthApi.login({ email: email.trim(), password });
    return startSession(data);
  }, [startSession]);

  const logout = useCallback(async () => {
    try {
      await adminAuthApi.logout();
    } catch {
      /* cleared locally regardless */
    }
    endSession();
  }, [endSession]);

  const changePassword = useCallback(async (body) => {
    const { data, message } = await adminAuthApi.changePassword(body);
    startSession(data);
    return message;
  }, [startSession]);

  const value = useMemo(() => ({
    admin,
    status,
    isAuthed: status === 'authed',
    loading: status === 'loading',
    login,
    logout,
    changePassword,
    setAdmin,
  }), [admin, status, login, logout, changePassword]);

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

// Context hook lives with its provider (standard pattern).
// eslint-disable-next-line react-refresh/only-export-components
export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
