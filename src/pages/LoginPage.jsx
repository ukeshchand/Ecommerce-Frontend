import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import Input, { PasswordInput } from '../components/ui/Input';
import { InlineError } from '../components/common/Feedback';
import { useAction } from '../hooks/useAction';
import { useSeo } from '../hooks/useCommon';
import { fieldErrors } from '../utils/errors';
import { safeRedirect } from '../utils/navigation';
import { isEmail } from '../utils/validation';
import { adminAuthApi } from '../api/admin';
import { tokenStore } from '../api/tokens';
import { formatCooldown, useCooldown } from '../hooks/useCooldown';

const ADMIN_HINT_KEY = 'adminLoginHint';
const readAdminHint = () => { try { return localStorage.getItem(ADMIN_HINT_KEY) || ''; } catch { return ''; } };
const writeAdminHint = (email) => { try { localStorage.setItem(ADMIN_HINT_KEY, email); } catch { /* storage unavailable */ } };

async function adminSignIn(email, password) {
  const { data } = await adminAuthApi.login({ email, password });
  tokenStore.set('admin', data.token);
  writeAdminHint(email);
  return 'admin';
}

/**
 * Customer login: POST /auth/login { identifier, password } (the API requires `identifier`).
 * Admin login:    POST /admin/auth/login { email, password }.
 * The server allows only 10 login attempts per 15 minutes, so each try costs as few requests as possible:
 * an email that signed in as admin on this device before goes straight to the admin endpoint;
 * otherwise the customer login runs first and the admin login is tried only on INVALID_CREDENTIALS.
 * A 429 or any other error stops immediately. The admin token is stored only in the admin slot.
 */
async function signIn(customerLogin, identifier, password) {
  const email = identifier.trim().toLowerCase();
  const knownAdmin = isEmail(email) && readAdminHint() === email;

  const first = knownAdmin ? () => adminSignIn(email, password) : async () => { await customerLogin(identifier, password); return 'customer'; };
  const second = knownAdmin ? async () => { await customerLogin(identifier, password); return 'customer'; } : () => adminSignIn(email, password);

  try {
    return await first();
  } catch (err) {
    if (err.code !== 'INVALID_CREDENTIALS' || !isEmail(email)) throw err;
    try {
      return await second();
    } catch (err2) {
      throw err2.status === 429 ? err2 : err;
    }
  }
}

export default function LoginPage() {
  const { login, isAuthed } = useAuth();
  const { count, isGuest } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirect(location.state?.from);
  const [values, setValues] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction((identifier, password) => signIn(login, identifier, password));
  const cooldown = useCooldown(error);
  useSeo({ title: 'Log in' });

  if (isAuthed && !pending) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!values.identifier.trim()) next.identifier = 'Enter your email or phone number.';
    if (!values.password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      const role = await run(values.identifier, values.password);
      navigate(role === 'admin' ? '/admin' : from, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <div className="auth-page">
      <div className="container">
        <div className="auth-card">
          <h1>Welcome back</h1>
          <p className="auth-sub">Log in to check out, track orders and manage your account.</p>
          {isGuest && count > 0 && <p className="form-message info">Your {count} cart item{count === 1 ? '' : 's'} will be added to your account after you log in.</p>}
          <form className="form-stack" onSubmit={submit} noValidate>
            <InlineError error={error && error.code !== 'VALIDATION_ERROR' ? error : null} />
            <Input label="Email or phone" autoComplete="username" required value={values.identifier} onChange={set('identifier')} error={errors.identifier} maxLength={255} />
            <PasswordInput autoComplete="current-password" required value={values.password} onChange={set('password')} error={errors.password} />
            <div className="auth-row"><Link to="/forgot-password">Forgot password?</Link></div>
            <button type="submit" className="btn btn-primary btn-block" disabled={pending || cooldown > 0}>{pending ? 'Logging in…' : cooldown > 0 ? `Try again in ${formatCooldown(cooldown)}` : 'Log in'}</button>
          </form>
          <p className="auth-footer">New here? <Link to="/register" state={location.state}>Create an account</Link></p>
          <p className="auth-footer auth-footer-admin">Store staff? <Link to="/admin/login">Admin login</Link></p>
        </div>
      </div>
    </div>
  );
}
