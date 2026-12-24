import { useSearchParams } from 'react-router-dom';
import { customerAuthApi } from '../api/storefront';
import { ForgotPasswordForm, ResetPasswordForm } from '../components/forms/PasswordForms';
import { useSeo } from '../hooks/useCommon';

export function ForgotPasswordPage() {
  useSeo({ title: 'Forgot password' });
  return (
    <div className="auth-page"><div className="container"><div className="auth-card">
      <h1>Forgot your password?</h1>
      <p className="auth-sub">Enter your account email and we'll send you a reset link.</p>
      <ForgotPasswordForm onSubmit={customerAuthApi.forgotPassword} loginPath="/login" />
    </div></div></div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  useSeo({ title: 'Reset password' });
  return (
    <div className="auth-page"><div className="container"><div className="auth-card">
      <h1>Choose a new password</h1>
      <p className="auth-sub">After resetting, you'll be signed out everywhere and can log in with the new password.</p>
      <ResetPasswordForm token={params.get('token')} onSubmit={customerAuthApi.resetPassword} loginPath="/login" forgotPath="/forgot-password" />
    </div></div></div>
  );
}
