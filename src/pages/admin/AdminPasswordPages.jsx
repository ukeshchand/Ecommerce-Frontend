import { useSearchParams } from 'react-router-dom';
import { adminAuthApi } from '../../api/admin';
import { ForgotPasswordForm, ResetPasswordForm } from '../../components/forms/PasswordForms';

export function AdminForgotPasswordPage() {
  return (
    <div className="admin-auth"><div className="auth-card">
      <p className="eyebrow">Admin panel</p>
      <h1>Reset admin password</h1>
      <p className="auth-sub">We'll email a reset link to the admin address if it exists.</p>
      <ForgotPasswordForm onSubmit={adminAuthApi.forgotPassword} loginPath="/admin/login" />
    </div></div>
  );
}

/** Reached from the email link: {ADMIN_URL}/reset-password?token=… (default /admin/reset-password). */
export function AdminResetPasswordPage() {
  const [params] = useSearchParams();
  return (
    <div className="admin-auth"><div className="auth-card">
      <p className="eyebrow">Admin panel</p>
      <h1>Choose a new password</h1>
      <ResetPasswordForm token={params.get('token')} onSubmit={adminAuthApi.resetPassword} loginPath="/admin/login" forgotPath="/admin/forgot-password" />
    </div></div>
  );
}
