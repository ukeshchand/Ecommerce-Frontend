import { useState } from 'react';
import { adminCustomersApi } from '../../api/admin';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog } from '../common/Modal';

/** Block (with confirmation) or unblock a customer: PATCH /admin/customers/:id/status. */
export default function CustomerStatusButton({ customer, onChanged, size = 'sm' }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(false);
  const { run, pending } = useAction((isActive) => adminCustomersApi.setStatus(customer.id, isActive));

  const apply = async (isActive) => {
    try {
      const { data, message } = await run(isActive);
      toast.success(message || (isActive ? 'Customer unblocked' : 'Customer blocked'));
      setConfirming(false);
      onChanged(data);
    } catch (err) {
      toast.error(err);
      setConfirming(false);
    }
  };

  return (
    <>
      {customer.isActive ? (
        <button type="button" className={`btn btn-danger btn-${size}`} onClick={() => setConfirming(true)} disabled={pending}>Block</button>
      ) : (
        <button type="button" className={`btn btn-ghost btn-${size}`} onClick={() => apply(true)} disabled={pending}>{pending ? 'Unblocking…' : 'Unblock'}</button>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Block ${customer.fullName}?`}
        message="They will be logged out immediately and won't be able to log in until unblocked. Their orders are not affected."
        confirmLabel="Block customer"
        danger
        busy={pending}
        onClose={() => setConfirming(false)}
        onConfirm={() => apply(false)}
      />
    </>
  );
}
