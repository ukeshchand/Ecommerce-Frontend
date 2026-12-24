import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Textarea } from '../ui/Input';

/** Accessible dialog: Escape closes (unless busy), focus moves in on open and returns on close. */
export default function Modal({ open, title, onClose, children, footer, size = 'md', busy = false }) {
  const titleId = useId();
  const panelRef = useRef(null);

  const onEscape = useEffectEvent(() => {
    if (!busy) onClose?.();
  });

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const panel = panelRef.current;
    const first = panel?.querySelector('input, select, textarea, button:not(.modal-close)');
    (first || panel)?.focus();
    const onKey = (e) => {
      if (e.key === 'Escape') onEscape();
    };
    document.addEventListener('keydown', onKey);
    document.body.classList.add('modal-open');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('modal-open');
      previous?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) onClose?.(); }}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={panelRef} tabIndex={-1}>
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} disabled={busy} aria-label="Close dialog">×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/**
 * Confirmation for destructive actions. With `reasonLabel`, collects a reason
 * (required when `reasonRequired`) and passes it to onConfirm.
 */
export function ConfirmDialog({
  open, title, message, confirmLabel = 'Confirm', cancelLabel = 'Cancel', danger = false,
  reasonLabel, reasonRequired = false, reasonMaxLength = 500, busy = false, onConfirm, onClose,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} busy={busy} size="sm">
      {open && (
        <ConfirmBody
          message={message} confirmLabel={confirmLabel} cancelLabel={cancelLabel} danger={danger}
          reasonLabel={reasonLabel} reasonRequired={reasonRequired} reasonMaxLength={reasonMaxLength}
          busy={busy} onConfirm={onConfirm} onClose={onClose}
        />
      )}
    </Modal>
  );
}

function ConfirmBody({ message, confirmLabel, cancelLabel, danger, reasonLabel, reasonRequired, reasonMaxLength, busy, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (reasonLabel && reasonRequired && !reason.trim()) {
      setError('Please enter a reason.');
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <form onSubmit={submit} className="form-stack">
      {message && <div className="confirm-message">{message}</div>}
      {reasonLabel && (
        <Textarea
          label={reasonLabel}
          required={reasonRequired}
          value={reason}
          maxLength={reasonMaxLength}
          onChange={(e) => { setReason(e.target.value); setError(''); }}
          error={error}
          rows={3}
        />
      )}
      <div className="form-actions modal-actions">
        <button type="button" className="btn btn-ghost" onClick={onClose} disabled={busy}>{cancelLabel}</button>
        <button type="submit" className={`btn ${danger ? 'btn-danger-solid' : 'btn-primary'}`} disabled={busy}>
          {busy ? 'Please wait…' : confirmLabel}
        </button>
      </div>
    </form>
  );
}
