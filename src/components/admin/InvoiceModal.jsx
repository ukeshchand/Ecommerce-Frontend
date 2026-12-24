import { useRef } from 'react';
import { adminOrdersApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import Modal from '../common/Modal';
import { ErrorState, Skeleton } from '../common/Feedback';

/**
 * GET /admin/orders/:id/invoice returns HTML (not JSON) and needs the admin token,
 * so it is fetched with the token and shown in a sandboxed iframe via srcDoc.
 * The sandbox has no `allow-scripts`, so nothing in the invoice can execute;
 * `allow-same-origin` lets this page call print() on the frame, and
 * `allow-modals` lets the print dialog open.
 */
export default function InvoiceModal({ orderId, orderNumber, open, onClose }) {
  const frameRef = useRef(null);
  const { data: html, loading, error, refetch } = useApiQuery(
    ['admin', 'orders', 'invoice', orderId],
    async (o) => ({ data: await adminOrdersApi.invoice(orderId, o) }),
    { enabled: open },
  );

  const print = () => {
    const win = frameRef.current?.contentWindow;
    if (!win) return;
    win.focus();
    win.print();
  };

  return (
    <Modal
      open={open}
      title={`Invoice ${orderNumber}`}
      onClose={onClose}
      size="xl"
      footer={(
        <div className="form-actions modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-primary" onClick={print} disabled={!html || loading}>Print invoice</button>
        </div>
      )}
    >
      {error ? <ErrorState error={error} title="Could not load the invoice" onRetry={refetch} />
        : loading || !html ? <Skeleton height={480} />
          : (
            <iframe
              ref={frameRef}
              title={`Invoice ${orderNumber}`}
              className="invoice-frame"
              sandbox="allow-same-origin allow-modals"
              referrerPolicy="no-referrer"
              srcDoc={html}
            />
          )}
    </Modal>
  );
}
