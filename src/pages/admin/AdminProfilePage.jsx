import { useState } from 'react';
import { adminAuthApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader } from '../../components/admin/AdminUi';
import { ChangePasswordForm } from '../../components/forms/PasswordForms';
import Input from '../../components/ui/Input';
import { ErrorState, InlineError, Skeleton } from '../../components/common/Feedback';
import { fieldErrors } from '../../utils/errors';
import { formatDate } from '../../utils/format';
import { diffFields, isEmail, runRules } from '../../utils/validation';

function ProfileForm({ profile, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState({ name: profile.name || '', email: profile.email || '' });
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction(adminAuthApi.updateMe);

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      name: () => (!values.name.trim() ? 'Enter your name.' : values.name.trim().length > 120 ? 'Name must be 120 characters or fewer.' : null),
      email: () => (!isEmail(values.email) ? 'Enter a valid email address.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;
    const changes = diffFields(profile, { name: values.name.trim(), email: values.email.trim() }, ['name', 'email']);
    if (!Object.keys(changes).length) { toast.info('No changes to save.'); return; }
    try {
      const { data, message } = await run(changes);
      onSaved(data);
      toast.success(message || 'Profile updated');
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={error && !Object.keys(fieldErrors(error)).length ? error : null} />
      <Input label="Name" required maxLength={120} value={values.name} onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))} error={errors.name} />
      <Input label="Email" type="email" required value={values.email} onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))} error={errors.email} />
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save profile'}</button></div>
    </form>
  );
}

export default function AdminProfilePage() {
  const { setAdmin, changePassword } = useAdminAuth();
  const toast = useToast();
  const { data, loading, error, refetch, setData } = useApiQuery(['admin', 'me'], (o) => adminAuthApi.me(o));

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="Account" title="Admin profile" description="Your admin details and password." />
      <div className="admin-panels admin-panels-even">
        <section className="admin-panel admin-panel-pad">
          <h2 className="panel-title">Profile</h2>
          {error ? <ErrorState error={error} onRetry={refetch} />
            : loading || !data ? <Skeleton height={140} />
              : (
                <>
                  <p className="muted" style={{ marginBottom: 16 }}>Last login: {formatDate(data.lastLoginAt)}</p>
                  <ProfileForm key={data.updatedAt} profile={data} onSaved={(a) => { setData(a); setAdmin(a); }} />
                </>
              )}
        </section>
        <section className="admin-panel admin-panel-pad">
          <h2 className="panel-title">Change password</h2>
          <p className="muted" style={{ marginBottom: 16 }}>Other sessions are signed out; this one gets a new token.</p>
          <ChangePasswordForm onSubmit={changePassword} onSuccess={(m) => toast.success(m || 'Password changed')} />
        </section>
      </div>
    </div>
  );
}
