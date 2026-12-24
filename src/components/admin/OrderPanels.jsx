import { useState } from 'react';
import { adminOrdersApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import Input, { Checkbox, Select, Textarea } from '../ui/Input';
import { ErrorState, InlineError, Skeleton, StatusBadge } from '../common/Feedback';
import { PAYMENT_METHOD_LABELS, PAYMENT_TRANSITIONS, STATUS_LABELS } from '../../constants';
import { fieldErrors, hasCode } from '../../utils/errors';
import { formatDate, formatMoney } from '../../utils/format';
import { diffFields } from '../../utils/validation';

/** Status dropdown built only from the order's allowedTransitions (cancel has its own dialog with a reason). */
export function StatusPanel({ order, onUpdated, onConflict }) {
  const toast = useToast();
  const options = (order.allowedTransitions || []).filter((s) => s !== 'cancelled');
  const [status, setStatus] = useState(options[0] || '');
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState(order.trackingReference || '');
  const [markPaid, setMarkPaid] = useState(true);
  const { run, pending, error } = useAction((body) => adminOrdersApi.updateStatus(order.id, body));
  const paymentOpen = order.payment?.status !== 'paid';

  if (!options.length) {
    return (
      <p className="muted">
        {order.status === 'delivered' || order.status === 'cancelled'
          ? `This order is ${STATUS_LABELS[order.status].toLowerCase()}, which is a final state.`
          : 'No further status changes are available.'}
      </p>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    if (!options.includes(status)) return;
    const body = { status };
    if (note.trim()) body.note = note.trim();
    if (tracking.trim() && tracking.trim() !== (order.trackingReference || '')) body.trackingReference = tracking.trim();
    if (status === 'delivered' && paymentOpen && markPaid) body.markPaymentPaid = true;
    try {
      const { data, message } = await run(body);
      toast.success(message || `Order marked as ${STATUS_LABELS[status].toLowerCase()}`);
      setNote('');
      onUpdated(data);
    } catch (err) {
      if (hasCode(err, 'INVALID_STATUS_TRANSITION')) {
        const allowed = err.details?.[0]?.allowed;
        toast.error(`That change is not allowed${allowed?.length ? `. Allowed: ${allowed.map((s) => STATUS_LABELS[s] || s).join(', ')}` : ''}. Refreshing the order.`);
        onConflict();
      } else if (!Object.keys(fieldErrors(err)).length) {
        toast.error(err);
      }
    }
  };

  const fe = fieldErrors(error);
  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      <Select label="Move order to" value={status} onChange={(e) => setStatus(e.target.value)} disabled={pending} error={fe.status}>
        {options.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
      </Select>
      {(status === 'shipped' || order.trackingReference) && (
        <Input label="Tracking reference" maxLength={100} value={tracking} onChange={(e) => setTracking(e.target.value)} hint="Visible to the customer." error={fe.trackingReference} disabled={pending} />
      )}
      <Textarea label="Note for the history (optional)" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} error={fe.note} disabled={pending} />
      {status === 'delivered' && paymentOpen && (
        <Checkbox label={`Also record the COD cash (${formatMoney(order.grandTotal)}) as paid`} checked={markPaid} onChange={(e) => setMarkPaid(e.target.checked)} />
      )}
      <button type="submit" className="btn btn-primary" disabled={pending}>{pending ? 'Updating…' : 'Update status'}</button>
    </form>
  );
}

/** PATCH /admin/orders/:id/delivery: tracking reference (customer-visible) and internal notes. */
export function DeliveryPanel({ order, onUpdated }) {
  const toast = useToast();
  const [values, setValues] = useState({ trackingReference: order.trackingReference || '', deliveryNotes: order.deliveryNotes || '' });
  const { run, pending, error } = useAction((body) => adminOrdersApi.updateDelivery(order.id, body));
  const cancelled = order.status === 'cancelled';

  const submit = async (e) => {
    e.preventDefault();
    const changes = diffFields(order, { trackingReference: values.trackingReference.trim(), deliveryNotes: values.deliveryNotes.trim() }, ['trackingReference', 'deliveryNotes']);
    if (!Object.keys(changes).length) { toast.info('No changes to save.'); return; }
    try {
      const { data, message } = await run(changes);
      toast.success(message || 'Delivery details saved');
      onUpdated(data);
    } catch (err) {
      if (!Object.keys(fieldErrors(err)).length) toast.error(err);
    }
  };

  const fe = fieldErrors(error);
  return (
    <form className="form-stack" onSubmit={submit} noValidate>
      {cancelled && <p className="muted">Delivery details can't be changed on a cancelled order.</p>}
      <Input label="Tracking reference" maxLength={100} value={values.trackingReference} onChange={(e) => setValues((v) => ({ ...v, trackingReference: e.target.value }))} hint="Visible to the customer." error={fe.trackingReference} disabled={cancelled || pending} />
      <Textarea label="Internal delivery notes" rows={3} maxLength={2000} value={values.deliveryNotes} onChange={(e) => setValues((v) => ({ ...v, deliveryNotes: e.target.value }))} hint="Admin only. Not shown to the customer." error={fe.deliveryNotes} disabled={cancelled || pending} />
      <button type="submit" className="btn btn-ghost" disabled={cancelled || pending}>{pending ? 'Saving…' : 'Save delivery details'}</button>
    </form>
  );
}

const PAYMENT_ACTION_LABELS = { paid: 'Mark as paid (cash collected)', failed: 'Mark as failed', pending: 'Revert to pending' };

/**
 * COD payment: GET/PATCH /admin/orders/:id/payment.
 * Allowed: pending → paid|failed, failed → pending|paid, paid → pending (correction).
 * "paid" only after the order is delivered; nothing on cancelled orders.
 */
export function PaymentPanel({ order, onUpdated }) {
  const toast = useToast();
  const { data: payment, loading, error, refetch, setData } = useApiQuery(['admin', 'orders', 'payment', order.id, order.updatedAt], (o) => adminOrdersApi.payment(order.id, o));
  const [target, setTarget] = useState('');
  const [note, setNote] = useState('');
  const [reference, setReference] = useState('');
  const save = useAction((body) => adminOrdersApi.updatePayment(order.id, body));

  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (loading || !payment) return <Skeleton height={120} />;

  const cancelled = order.status === 'cancelled';
  const options = (PAYMENT_TRANSITIONS[payment.status] || []).map((s) => ({
    value: s,
    disabled: s === 'paid' && order.status !== 'delivered',
  }));
  const chosen = options.find((o) => o.value === target && !o.disabled)?.value || '';

  const submit = async (e) => {
    e.preventDefault();
    if (!chosen) return;
    const body = { status: chosen };
    if (note.trim()) body.note = note.trim();
    if (reference.trim()) body.transactionReference = reference.trim();
    try {
      const { data, message } = await save.run(body);
      setData(data);
      setTarget(''); setNote(''); setReference('');
      toast.success(message || `Payment marked ${STATUS_LABELS[chosen].toLowerCase()}`);
      onUpdated();
    } catch (err) {
      const messages = {
        ORDER_NOT_DELIVERED: 'Cash on Delivery can only be marked paid after the order is delivered.',
        ORDER_CANCELLED: 'Payments on cancelled orders cannot be changed.',
        INVALID_PAYMENT_TRANSITION: 'That payment change is not allowed from the current status.',
      };
      toast.error(messages[err.code] || err);
      if (err.status === 409) refetch();
    }
  };

  return (
    <div className="form-stack">
      <div>
        <div className="summary-row"><span>Method</span><strong>{PAYMENT_METHOD_LABELS[payment.method] || payment.method}</strong></div>
        <div className="summary-row"><span>Status</span><StatusBadge status={payment.status} /></div>
        <div className="summary-row"><span>Amount</span><strong>{formatMoney(payment.amount)}</strong></div>
        {payment.paidAt && <div className="summary-row"><span>Paid on</span><strong>{formatDate(payment.paidAt)}</strong></div>}
        {payment.transactionReference && <div className="summary-row"><span>Receipt / reference</span><strong>{payment.transactionReference}</strong></div>}
        {payment.note && <div className="summary-row"><span>Note</span><strong className="text-right">{payment.note}</strong></div>}
        {payment.recordedBy && <div className="summary-row"><span>Recorded by</span><strong>{payment.recordedBy.name || payment.recordedBy.email}</strong></div>}
      </div>

      {cancelled ? (
        <p className="muted">The order is cancelled; its payment can't be changed.</p>
      ) : (
        <form className="form-stack" onSubmit={submit} noValidate>
          <InlineError error={save.error && hasCode(save.error, 'VALIDATION_ERROR') ? save.error : null} />
          <fieldset className="fieldset">
            <legend>Update payment</legend>
            {options.map((o) => (
              <label key={o.value} className={`check-option ${o.disabled ? 'is-disabled' : ''}`}>
                <input type="radio" name="payment-target" value={o.value} checked={chosen === o.value} disabled={o.disabled || save.pending} onChange={() => setTarget(o.value)} />
                <span>
                  {PAYMENT_ACTION_LABELS[o.value]}
                  {o.disabled && <span className="field-hint block">Available once the order is delivered.</span>}
                </span>
              </label>
            ))}
          </fieldset>
          {chosen && (
            <>
              {chosen === 'paid' && <Input label="Receipt number (optional)" maxLength={100} value={reference} onChange={(e) => setReference(e.target.value)} />}
              <Textarea label="Note (optional)" rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              <button type="submit" className="btn btn-primary" disabled={save.pending}>{save.pending ? 'Saving…' : 'Save payment'}</button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
