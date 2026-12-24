import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ChangePasswordForm } from '../../components/forms/PasswordForms';
import { useSeo } from '../../hooks/useCommon';

export default function SecurityPage() {
  const { changePassword } = useAuth();
  const toast = useToast();
  useSeo({ title: 'Change password' });
  return (
    <section className="account-card" aria-labelledby="security-title">
      <h2 id="security-title">Change password</h2>
      <p className="muted" style={{ marginBottom: 20 }}>Other devices will be signed out. You stay signed in here.</p>
      <ChangePasswordForm onSubmit={changePassword} onSuccess={(message) => toast.success(message || 'Password changed')} />
    </section>
  );
}
