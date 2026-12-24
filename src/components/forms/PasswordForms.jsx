import { useState } from 'react';
import { Link } from 'react-router-dom';
import Input, { PasswordInput } from '../ui/Input';
import { InlineError, Notice } from '../common/Feedback';
import { useAction } from '../../hooks/useAction';
import { fieldErrors, hasCode } from '../../utils/errors';
import { isEmail, passwordError, runRules } from '../../utils/validation';

/** POST …/forgot-password. The API always answers 200 and never reveals whether the email exists. */
export function ForgotPasswordForm({ onSubmit, loginPath }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const { run, pending, error: apiError } = useAction(onSubmit);

  const submit = async (e) => {
    e.preventDefault();
    if (!isEmail(email)) { setError('Enter a valid email address.'); return; }
    setError('');
    try {
      const res = await run({ email: email.trim() });
      if (res) setSentMessage(res.message || 'If an account exists for this email, a password reset link has been sent.');
    } catch { /* shown below */ }
  };

  if (sentMessage) {
    return (
      <div className="form-stack">
        <Notice type="success">{sentMessage}</Notice>
        <p className="muted">The link expires in about 30 minutes. Check your spam folder if you don't see it.</p>
        <Link to={loginPath} className="btn btn-primary btn-block">Back to login</Link>
      </div>
    );
  }

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={apiError} />
      <Input label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>{pending ? 'Sending…' : 'Send reset link'}</button>
      <p className="auth-footer"><Link to={loginPath}>Back to login</Link></p>
    </form>
  );
}

/** POST …/reset-password with the 64-hex token from the email link. */
export function ResetPasswordForm({ token, onSubmit, loginPath, forgotPath }) {
  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [done, setDone] = useState('');
  const { run, pending, error: apiError } = useAction(onSubmit);
  const tokenValid = /^[a-f0-9]{64}$/i.test(token || '');

  if (!tokenValid) {
    return (
      <div className="form-stack">
        <Notice type="error">This reset link is invalid or incomplete.</Notice>
        <Link to={forgotPath} className="btn btn-primary btn-block">Request a new link</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="form-stack">
        <Notice type="success">{done}</Notice>
        <Link to={loginPath} className="btn btn-primary btn-block">Go to login</Link>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      password: () => passwordError(values.password),
      confirmPassword: () => (values.confirmPassword !== values.password ? 'Passwords do not match.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      const res = await run({ token, ...values });
      if (res) setDone(res.message || 'Password has been reset. Please log in.');
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      {apiError && (
        <Notice type="error">
          {hasCode(apiError, 'INVALID_RESET_TOKEN')
            ? <>This reset link is invalid, already used or expired. <Link to={forgotPath}>Request a new one</Link>.</>
            : apiError.message}
        </Notice>
      )}
      <PasswordInput label="New password" autoComplete="new-password" required value={values.password} onChange={set('password')} error={errors.password} hint="8–72 characters, with a letter and a number." />
      <PasswordInput label="Confirm new password" autoComplete="new-password" required value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
      <button type="submit" className="btn btn-primary btn-block" disabled={pending}>{pending ? 'Saving…' : 'Reset password'}</button>
    </form>
  );
}

/** Change password (customer or admin). onSubmit stores the new session token. */
export function ChangePasswordForm({ onSubmit, onSuccess }) {
  const empty = { currentPassword: '', password: '', confirmPassword: '' };
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const { run, pending, error: apiError } = useAction(onSubmit);

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      currentPassword: () => (!values.currentPassword ? 'Enter your current password.' : null),
      password: () => passwordError(values.password)
        || (values.password === values.currentPassword ? 'New password must be different from the current one.' : null),
      confirmPassword: () => (values.confirmPassword !== values.password ? 'Passwords do not match.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      const message = await run(values);
      setValues(empty);
      onSuccess?.(message);
    } catch (err) {
      setErrors(hasCode(err, 'INVALID_PASSWORD') ? { currentPassword: 'Your current password is incorrect.' } : fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const showGeneral = apiError && !hasCode(apiError, 'INVALID_PASSWORD', 'VALIDATION_ERROR');

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      {showGeneral && <InlineError error={apiError} />}
      <PasswordInput label="Current password" autoComplete="current-password" required value={values.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
      <PasswordInput label="New password" autoComplete="new-password" required value={values.password} onChange={set('password')} error={errors.password} hint="8–72 characters, with a letter and a number." />
      <PasswordInput label="Confirm new password" autoComplete="new-password" required value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Change password'}</button></div>
    </form>
  );
}
