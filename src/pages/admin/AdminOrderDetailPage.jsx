import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminOrdersApi } from '../../api/admin';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader } from '../../components/admin/AdminUi';
import InvoiceModal from '../../components/admin/InvoiceModal';
import { DeliveryPanel, PaymentPanel, StatusPanel } from '../../components/admin/OrderPanels';
import { ConfirmDialog } from '../../components/common/Modal';
import OrderTimeline from '../../components/common/OrderTimeline';
import { ErrorState, Skeleton, StatusBadge } from '../../components/common/Feedback';
import { formatDate, formatMoney, toPaisa } from '../../utils/format';

function Panel({ title, children, className = '' }) {
  return (
    <section className={`admin-panel admin-panel-pad ${className}`.trim()}>
      <h2 className="panel-title">{title}</h2>
      {children}
    </section>
  );
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const toast = useToast();
  const { data: order, loading, error, refetch, setData } = useApiQuery(['admin', 'orders', 'detail', id], (o) => adminOrdersApi.get(id, o));
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancel = useAction((reason) => adminOrdersApi.cancel(id, reason));

  if (error) return <div className="admin-page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (loading || !order) return <div className="admin-page"><Skeleton height={480} /></div>;

  const afterChange = (updated) => {
    // Status endpoints return the order; refetch to pick up allowedTransitions and the full history.
    if (updated) setData((prev) => ({ ...prev, ...updated }));
    refetch();
    invalidateQueries(['admin', 'orders', 'list']);
    invalidateQueries(['admin', 'payments']);
    invalidateQueries(['admin', 'dashboard']);
  };

  const canCancel = (order.allowedTransitions || []).includes('cancelled');

  return (
    <div className="admin-page">
      <Link to="/admin/orders" className="muted">← Orders</Link>
      <AdminPageHeader
        eyebrow={`Placed ${formatDate(order.createdAt)}`}
        title={`Order ${order.orderNumber}`}
        actions={(
          <>
            <StatusBadge status={order.status} />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setInvoiceOpen(true)}>Invoice</button>
            {canCancel && <button type="button" className="btn btn-danger btn-sm" onClick={() => setCancelOpen(true)}>Cancel order</button>}
          </>
        )}
      />

      {order.status === 'cancelled' && (
        <p className="form-message error">
          Cancelled {formatDate(order.cancelledAt)}{order.cancelledBy ? ` by ${order.cancelledBy}` : ''}{order.cancellationReason ? ` — “${order.cancellationReason}”` : ''}.
          {order.stockRestoredAt && ` Stock restored ${formatDate(order.stockRestoredAt)}.`}
        </p>
      )}

      <div className="admin-form-layout">
        <div className="form-stack">
          <Panel title="Items">
            <div className="table-wrap">
              <table className="admin-table admin-table-compact">
                <thead><tr><th scope="col">Product</th><th scope="col">Unit price</th><th scope="col">Qty</th><th scope="col">Line total</th></tr></thead>
                <tbody>
                  {order.items.map((it) => (
                    <tr key={it.id}>
                      <td>
                        <div className="td-product">
                          {it.productImageUrl ? <img src={it.productImageUrl} alt="" className="td-thumb" /> : <span className="td-thumb" />}
                          <div>
                            {it.productId ? <Link to={`/admin/products/${it.productId}`} className="td-strong">{it.productName}</Link> : <span className="td-strong">{it.productName}</span>}
                            <div className="muted small">SKU {it.productSku}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        {formatMoney(it.unitPrice)}
                        {toPaisa(it.regularPrice) > toPaisa(it.unitPrice) && <div className="muted small"><s>{formatMoney(it.regularPrice)}</s></div>}
                      </td>
                      <td>{it.quantity}</td>
                      <td className="td-strong">{formatMoney(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="totals-block">
              <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(order.subtotal)}</strong></div>
              <div className="summary-row"><span>Shipping</span><strong>{formatMoney(order.shippingCharge)}</strong></div>
              <div className="summary-row"><span>Tax</span><strong>{formatMoney(order.taxAmount)}</strong></div>
              {toPaisa(order.discountAmount) > 0 && <div className="summary-row"><span>Discount</span><strong>−{formatMoney(order.discountAmount)}</strong></div>}
              <div className="summary-row summary-total"><span>Grand total</span><strong>{formatMoney(order.grandTotal)}</strong></div>
            </div>
          </Panel>

          <div className="content-grid">
            <Panel title="Customer">
              {order.customer ? (
                <>
                  <p><Link to={`/admin/customers/${order.customer.id}`} className="td-strong">{order.customer.fullName}</Link>
                    {!order.customer.isActive && <> <StatusBadge status="inactive" label="Blocked" /></>}
                  </p>
                  <p className="muted">{order.customer.email}<br />{order.customer.phone}</p>
                </>
              ) : <p className="muted">Customer account no longer exists.</p>}
            </Panel>
            <Panel title="Delivery address">
              <p>{order.shippingFullName}<br />{order.shippingPhone}{order.shippingEmail && <><br />{order.shippingEmail}</>}<br />{order.shippingAddress}<br />{order.shippingCity}{order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ''}</p>
              {order.customerNotes && <p className="form-message info" style={{ marginTop: 12 }}>Customer note: {order.customerNotes}</p>}
            </Panel>
          </div>

          <Panel title="History">
            <OrderTimeline order={order} history={order.history} detailed />
          </Panel>
        </div>

        <div className="form-stack">
          <Panel title="Order status">
            <StatusPanel key={`${order.status}-${order.updatedAt}`} order={order} onUpdated={afterChange} onConflict={refetch} />
          </Panel>
          <Panel title="Payment">
            <PaymentPanel order={order} onUpdated={() => afterChange(null)} />
          </Panel>
          <Panel title="Delivery">
            <DeliveryPanel key={order.updatedAt} order={order} onUpdated={afterChange} />
          </Panel>
        </div>
      </div>

      <InvoiceModal orderId={order.id} orderNumber={order.orderNumber} open={invoiceOpen} onClose={() => setInvoiceOpen(false)} />

      <ConfirmDialog
        open={cancelOpen}
        title={`Cancel order ${order.orderNumber}?`}
        message="Stock will be restored and a pending payment will be marked failed. This cannot be undone."
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        danger
        reasonLabel="Reason for cancellation"
        reasonRequired
        busy={cancel.pending}
        onClose={() => setCancelOpen(false)}
        onConfirm={async (reason) => {
          try {
            const { data, message } = await cancel.run(reason);
            toast.success(message || 'Order cancelled');
            setCancelOpen(false);
            afterChange(data);
          } catch (err) {
            toast.error(err);
            setCancelOpen(false);
            if (err.status === 409) refetch();
          }
        }}
      />
    </div>
  );
}
