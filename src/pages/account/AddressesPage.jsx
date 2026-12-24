import { useState } from 'react';
import { accountApi } from '../../api/storefront';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useSeo } from '../../hooks/useCommon';
import { useToast } from '../../context/ToastContext';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import AddressFields from '../../components/forms/AddressFields';
import { validateAddress } from '../../utils/address';
import Input, { Checkbox } from '../../components/ui/Input';
import { ErrorState, InlineError, Skeleton } from '../../components/common/Feedback';
import EmptyState from '../../components/common/EmptyState';
import { fieldErrors } from '../../utils/errors';
import { normalizePhone } from '../../utils/validation';
import { LIMITS } from '../../constants';

const EMPTY = { label: 'Home', fullName: '', phone: '', addressLine: '', city: '', postalCode: '', isDefault: false };

function AddressForm({ address, onDone, onCancel }) {
  const toast = useToast();
  const [values, setValues] = useState(address ? { ...EMPTY, ...address, postalCode: address.postalCode || '', label: address.label || '' } : EMPTY);
  const [errors, setErrors] = useState({});
  const save = (body) => (address ? accountApi.updateAddress(address.id, body) : accountApi.createAddress(body));
  const { run, pending, error } = useAction(save);

  const submit = async (e) => {
    e.preventDefault();
    const next = validateAddress(values);
    if (values.label && values.label.length > 50) next.label = 'Label must be 50 characters or fewer.';
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = {
      label: (values.label || '').trim(), // "" clears the label
      fullName: values.fullName.trim(),
      phone: normalizePhone(values.phone),
      addressLine: values.addressLine.trim(),
      city: values.city.trim(),
      postalCode: values.postalCode.trim(),
      isDefault: Boolean(values.isDefault),
    };
    try {
      const { message } = await run(body);
      toast.success(message || (address ? 'Address updated' : 'Address added'));
      onDone();
    } catch (err) {
      setErrors(fieldErrors(err));
    }
  };

  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      {/* e.g. the 10-address limit, or any error not tied to a field */}
      <InlineError error={error && !Object.keys(fieldErrors(error)).length ? error : null} />
      <div className="field">
        <span className="field-label">Label</span>
        <div className="chip-row" role="radiogroup" aria-label="Address label">
          {['Home', 'Office'].map((l) => (
            <button type="button" key={l} role="radio" aria-checked={values.label === l} className={`chip ${values.label === l ? 'active' : ''}`} onClick={() => setValues((v) => ({ ...v, label: l }))}>{l}</button>
          ))}
        </div>
        <Input aria-label="Custom label" placeholder="Or type a custom label" maxLength={50} value={values.label || ''} onChange={(e) => setValues((v) => ({ ...v, label: e.target.value }))} error={errors.label} />
      </div>
      <AddressFields values={values} errors={errors} onChange={setValues} disabled={pending} />
      {!address?.isDefault && <Checkbox label="Make this my default address" checked={values.isDefault} onChange={(e) => setValues((v) => ({ ...v, isDefault: e.target.checked }))} />}
      <div className="form-actions modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={pending}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save address'}</button>
      </div>
    </form>
  );
}

export default function AddressesPage() {
  const toast = useToast();
  const { data, loading, error, refetch } = useApiQuery(['account', 'addresses'], (o) => accountApi.addresses(o));
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const del = useAction(accountApi.deleteAddress);
  useSeo({ title: 'My addresses' });

  const addresses = data || [];
  const atLimit = addresses.length >= LIMITS.MAX_ADDRESSES;

  const makeDefault = async (a) => {
    setBusyId(a.id);
    try {
      await accountApi.updateAddress(a.id, { isDefault: true });
      toast.success('Default address updated');
      refetch();
    } catch (err) {
      toast.error(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="account-card" aria-labelledby="addr-title">
      <div className="account-card-header">
        <h2 id="addr-title">Addresses</h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setEditing('new')} disabled={atLimit || loading}>Add address</button>
      </div>
      {atLimit && <p className="form-message info">You've reached the limit of {LIMITS.MAX_ADDRESSES} saved addresses. Delete one to add another.</p>}

      {error ? <ErrorState error={error} onRetry={refetch} />
        : loading && !data ? <Skeleton height={100} />
          : !addresses.length ? <EmptyState title="No saved addresses" message="Save an address for faster checkout." />
            : (
              <ul className="address-grid">
                {addresses.map((a) => (
                  <li key={a.id} className={`address-card ${a.isDefault ? 'is-default' : ''}`}>
                    <div className="address-card-head">
                      <strong>{a.label || 'Address'}</strong>
                      {a.isDefault && <span className="status-badge status-active">Default</span>}
                    </div>
                    <p>{a.fullName}<br />{a.phone}<br />{a.addressLine}<br />{a.city}{a.postalCode ? ` ${a.postalCode}` : ''}</p>
                    <div className="td-actions">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditing(a)}>Edit</button>
                      {!a.isDefault && <button type="button" className="btn btn-ghost btn-sm" onClick={() => makeDefault(a)} disabled={busyId === a.id}>Set as default</button>}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(a)}>Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

      <Modal open={Boolean(editing)} title={editing === 'new' ? 'Add address' : 'Edit address'} onClose={() => setEditing(null)}>
        {editing && (
          <AddressForm
            address={editing === 'new' ? null : editing}
            onCancel={() => setEditing(null)}
            onDone={() => { setEditing(null); refetch(); }}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete address?"
        message={deleting ? `${deleting.label || 'This address'} — ${deleting.addressLine}, ${deleting.city} will be removed.` : ''}
        confirmLabel="Delete"
        danger
        busy={del.pending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            const { message } = await del.run(deleting.id);
            toast.success(message || 'Address deleted');
            setDeleting(null);
            refetch();
          } catch (err) {
            toast.error(err);
          }
        }}
      />
    </section>
  );
}
