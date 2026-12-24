import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import Input, { PasswordInput } from '../../components/ui/Input';
import { InlineError } from '../../components/common/Feedback';
import Loader from '../../components/common/Loader';
import { useAction } from '../../hooks/useAction';
import { fieldErrors } from '../../utils/errors';
import { isEmail } from '../../utils/validation';
import { safeRedirect } from '../../utils/navigation';
import { formatCooldown, useCooldown } from '../../hooks/useCooldown';

export default function AdminLoginPage() {
  const { login, isAuthed, loading } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirect(location.state?.from, '/admin');
  const target = from.startsWith('/admin') && !from.startsWith('/admin/login') ? from : '/admin';
  const [values, setValues] = useState(() => ({ email: typeof location.state?.email === 'string' ? location.state.email.slice(0, 255) : '', password: '' }));
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction(login);
  const cooldown = useCooldown(error);

  if (loading) return <Loader message="Checking admin session…" />;
  if (isAuthed && !pending) return <Navigate to={target} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!isEmail(values.email)) next.email = 'Enter a valid email address.';
    if (!values.password) next.password = 'Enter your password.';
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      await run(values.email, values.password);
      navigate(target, { replace: true });
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <div className="admin-auth">
      <div className="auth-card">
        <p className="eyebrow">Admin panel</p>
        <h1>Admin login</h1>
        <p className="auth-sub">Sign in to manage the store. Sessions last 8 hours.</p>
        <form className="form-stack" onSubmit={submit} noValidate>
          <InlineError error={error && error.code !== 'VALIDATION_ERROR' ? error : null} />
          <Input label="Email" type="email" autoComplete="username" required value={values.email} onChange={set('email')} error={errors.email} />
          <PasswordInput autoComplete="current-password" required value={values.password} onChange={set('password')} error={errors.password} />
          <div className="auth-row"><Link to="/admin/forgot-password">Forgot password?</Link></div>
          <button type="submit" className="btn btn-primary btn-block" disabled={pending || cooldown > 0}>{pending ? 'Signing in…' : cooldown > 0 ? `Try again in ${formatCooldown(cooldown)}` : 'Sign in'}</button>
        </form>
      </div>
    </div>
  );
}
