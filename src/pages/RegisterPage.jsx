import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Input, { PasswordInput } from '../components/ui/Input';
import { InlineError } from '../components/common/Feedback';
import { useAction } from '../hooks/useAction';
import { useSeo } from '../hooks/useCommon';
import { fieldErrors } from '../utils/errors';
import { isEmail, isPhone, normalizePhone, passwordError, runRules } from '../utils/validation';
import { safeRedirect } from '../utils/navigation';

export default function RegisterPage() {
  const { register, isAuthed } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = safeRedirect(location.state?.from);
  const [values, setValues] = useState({ fullName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction(register);
  useSeo({ title: 'Create account' });

  if (isAuthed && !pending) return <Navigate to={from} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      fullName: () => (!values.fullName.trim() ? 'Enter your full name.' : values.fullName.trim().length > 120 ? 'Name must be 120 characters or fewer.' : null),
      email: () => (!isEmail(values.email) ? 'Enter a valid email address.' : null),
      phone: () => (!isPhone(values.phone) ? 'Enter a valid phone number (7–15 digits).' : null),
      password: () => passwordError(values.password),
      confirmPassword: () => (values.confirmPassword !== values.password ? 'Passwords do not match.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    try {
      await run({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: normalizePhone(values.phone),
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      navigate(from, { replace: true });
    } catch (err) {
      // ACCOUNT_EXISTS carries details[0].field = email | phone
      setErrors(fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const fieldLevel = error && ['VALIDATION_ERROR', 'ACCOUNT_EXISTS'].includes(error.code) && error.details?.length;

  return (
    <div className="auth-page">
      <div className="container">
        <div className="auth-card">
          <h1>Create your account</h1>
          <p className="auth-sub">Faster checkout, order tracking and saved addresses.</p>
          <form className="form-stack" onSubmit={submit} noValidate>
            <InlineError error={error && !fieldLevel ? error : null} />
            <Input label="Full name" autoComplete="name" required maxLength={120} value={values.fullName} onChange={set('fullName')} error={errors.fullName} />
            <Input label="Email" type="email" autoComplete="email" required maxLength={255} value={values.email} onChange={set('email')} error={errors.email} />
            <Input label="Phone" type="tel" autoComplete="tel" required value={values.phone} onChange={set('phone')} error={errors.phone} hint="e.g. 9801234567" />
            <PasswordInput autoComplete="new-password" required value={values.password} onChange={set('password')} error={errors.password} hint="8–72 characters, with a letter and a number." />
            <PasswordInput label="Confirm password" autoComplete="new-password" required value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
            <button type="submit" className="btn btn-primary btn-block" disabled={pending}>{pending ? 'Creating account…' : 'Create account'}</button>
          </form>
          <p className="auth-footer">Already have an account? <Link to="/login" state={location.state}>Log in</Link></p>
        </div>
      </div>
    </div>
  );
}
