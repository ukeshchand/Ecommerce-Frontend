import { useState } from 'react';
import { accountApi } from '../../api/storefront';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useSeo } from '../../hooks/useCommon';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Input from '../../components/ui/Input';
import { ErrorState, InlineError, Skeleton } from '../../components/common/Feedback';
import { fieldErrors } from '../../utils/errors';
import { formatDateShort } from '../../utils/format';
import { diffFields, isEmail, isPhone, normalizePhone, runRules } from '../../utils/validation';

function ProfileForm({ profile, onSaved }) {
  const toast = useToast();
  const { setCustomer } = useAuth();
  const [values, setValues] = useState({ fullName: profile.fullName, email: profile.email, phone: profile.phone });
  const [errors, setErrors] = useState({});
  const { run, pending, error } = useAction(accountApi.updateProfile);

  const submit = async (e) => {
    e.preventDefault();
    const next = runRules({
      fullName: () => (!values.fullName.trim() ? 'Enter your full name.' : values.fullName.trim().length > 120 ? 'Name must be 120 characters or fewer.' : null),
      email: () => (!isEmail(values.email) ? 'Enter a valid email address.' : null),
      phone: () => (!isPhone(values.phone) ? 'Enter a valid phone number.' : null),
    });
    setErrors(next);
    if (Object.keys(next).length) return;

    const clean = { fullName: values.fullName.trim(), email: values.email.trim(), phone: normalizePhone(values.phone) };
    const changes = diffFields(profile, clean, ['fullName', 'email', 'phone']);
    if (!Object.keys(changes).length) { toast.info('No changes to save.'); return; }
    try {
      const { data, message } = await run(changes);
      setCustomer(data);
      onSaved(data);
      toast.success(message || 'Profile updated');
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.value }));
  const generalError = error && !error.details?.length ? error : null;

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <InlineError error={generalError} />
      <Input label="Full name" autoComplete="name" required maxLength={120} value={values.fullName} onChange={set('fullName')} error={errors.fullName} />
      <div className="form-row">
        <Input label="Email" type="email" autoComplete="email" required value={values.email} onChange={set('email')} error={errors.email} />
        <Input label="Phone" type="tel" autoComplete="tel" required value={values.phone} onChange={set('phone')} error={errors.phone} />
      </div>
      <div className="form-actions"><button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</button></div>
    </form>
  );
}

export default function ProfilePage() {
  const { data, loading, error, refetch, setData } = useApiQuery(['account', 'profile'], (o) => accountApi.profile(o));
  useSeo({ title: 'My profile' });

  return (
    <section className="account-card" aria-labelledby="profile-title">
      <h2 id="profile-title">Profile</h2>
      {error ? <ErrorState error={error} onRetry={refetch} />
        : loading || !data ? <div className="form-stack"><Skeleton height={46} /><Skeleton height={46} /></div>
          : (
            <>
              <p className="muted" style={{ marginBottom: 20 }}>Member since {formatDateShort(data.createdAt)}</p>
              <ProfileForm key={data.updatedAt} profile={data} onSaved={setData} />
            </>
          )}
    </section>
  );
}
