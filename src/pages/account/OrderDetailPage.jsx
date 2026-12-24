import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { accountApi } from '../../api/storefront';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useSeo } from '../../hooks/useCommon';
import { useSettings } from '../../context/SettingsContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog } from '../../components/common/Modal';
import OrderTimeline from '../../components/common/OrderTimeline';
import { ErrorState, StatusBadge, TableSkeleton } from '../../components/common/Feedback';
import { PAYMENT_METHOD_LABELS, STATUS_LABELS } from '../../constants';
import { formatDate, formatMoney, toPaisa } from '../../utils/format';
import { ORDER_NUMBER_RE } from '../../utils/validation';

export default function OrderDetailPage() {
  const { orderNumber } = useParams();
  const { currencySymbol } = useSettings();
  const toast = useToast();
  const valid = ORDER_NUMBER_RE.test(orderNumber);
  const { data: order, loading, error, refetch, setData } = useApiQuery(
    ['account', 'orders', 'detail', orderNumber],
    (o) => accountApi.order(orderNumber, o),
    { enabled: valid },
  );
  const [confirming, setConfirming] = useState(false);
  const cancel = useAction((reason) => accountApi.cancelOrder(orderNumber, reason ? { reason } : {}));
  useSeo({ title: `Order ${orderNumber}` });

  if (!valid) return <ErrorState error={{ status: 404 }} />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;
  if (loading || !order) return <div className="account-card"><TableSkeleton rows={4} cols={3} /></div>;

  const onCancel = async (reason) => {
    try {
      const { data, message } = await cancel.run(reason);
      setData(data);
      invalidateQueries(['account', 'orders']);
      toast.success(message || 'Order cancelled');
      setConfirming(false);
    } catch (err) {
      toast.error(err);
      setConfirming(false);
      if (err.status === 409) refetch();
    }
  };

  return (
    <div className="form-stack">
      <section className="account-card">
        <div className="account-card-header">
          <div>
            <Link to="/account/orders" className="muted">← All orders</Link>
            <h2 style={{ margin: '6px 0 4px' }}>Order {order.orderNumber}</h2>
            <p className="muted">Placed {formatDate(order.createdAt)}</p>
          </div>
          <div className="td-actions">
            <StatusBadge status={order.status} />
            {order.canCancel && (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirming(true)}>Cancel order</button>
            )}
          </div>
        </div>
        {order.status === 'cancelled' && (
          <p className="form-message error">
            Cancelled {formatDate(order.cancelledAt)}{order.cancelledBy ? ` by ${order.cancelledBy}` : ''}
            {order.cancellationReason ? ` — “${order.cancellationReason}”` : ''}
          </p>
        )}
        {order.trackingReference && <p className="form-message info">Tracking reference: <strong>{order.trackingReference}</strong></p>}
        <OrderTimeline order={order} history={order.history} />
      </section>

      <section className="account-card" aria-labelledby="items-title">
        <h2 id="items-title">Items</h2>
        <ul className="order-review-items">
          {order.items.map((item) => (
            <li className="review-item" key={item.id}>
              <div className="td-product">
                {item.productImageUrl ? <img src={item.productImageUrl} alt="" className="td-thumb" /> : <span className="td-thumb" />}
                <div>
                  <div className="review-item-name">{item.productName}</div>
                  <div className="review-item-meta">SKU {item.productSku} · {item.quantity} × {formatMoney(item.unitPrice, currencySymbol)}
                    {toPaisa(item.regularPrice) > toPaisa(item.unitPrice) && <s className="price-regular"> {formatMoney(item.regularPrice, currencySymbol)}</s>}
                  </div>
                </div>
              </div>
              <div className="review-item-total">{formatMoney(item.lineTotal, currencySymbol)}</div>
            </li>
          ))}
        </ul>
        <div className="summary-divider" />
        <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(order.subtotal, currencySymbol)}</strong></div>
        <div className="summary-row"><span>Shipping</span><strong>{formatMoney(order.shippingCharge, currencySymbol)}</strong></div>
        {toPaisa(order.taxAmount) > 0 && <div className="summary-row"><span>Tax</span><strong>{formatMoney(order.taxAmount, currencySymbol)}</strong></div>}
        {toPaisa(order.discountAmount) > 0 && <div className="summary-row"><span>Discount</span><strong>−{formatMoney(order.discountAmount, currencySymbol)}</strong></div>}
        <div className="summary-row summary-total"><span>Grand total</span><strong>{formatMoney(order.grandTotal, currencySymbol)}</strong></div>
      </section>

      <div className="content-grid">
        <section className="account-card">
          <h2>Delivery</h2>
          <p>{order.shippingFullName}<br />{order.shippingPhone}{order.shippingEmail && <><br />{order.shippingEmail}</>}<br />{order.shippingAddress}<br />{order.shippingCity}{order.shippingPostalCode ? ` ${order.shippingPostalCode}` : ''}</p>
          {order.customerNotes && <p className="muted" style={{ marginTop: 10 }}>Notes: {order.customerNotes}</p>}
        </section>
        <section className="account-card">
          <h2>Payment</h2>
          <div className="summary-row"><span>Method</span><strong>{PAYMENT_METHOD_LABELS[order.payment?.method] || order.payment?.method}</strong></div>
          <div className="summary-row"><span>Status</span><StatusBadge status={order.payment?.status} /></div>
          <div className="summary-row"><span>Amount</span><strong>{formatMoney(order.payment?.amount, currencySymbol)}</strong></div>
          {order.payment?.paidAt && <div className="summary-row"><span>Paid on</span><strong>{formatDate(order.payment.paidAt)}</strong></div>}
        </section>
      </div>

      <ConfirmDialog
        open={confirming}
        title={`Cancel order ${order.orderNumber}?`}
        message={`This cannot be undone. Your order is currently ${STATUS_LABELS[order.status]?.toLowerCase()}.`}
        confirmLabel="Cancel order"
        cancelLabel="Keep order"
        danger
        reasonLabel="Reason (optional)"
        busy={cancel.pending}
        onClose={() => setConfirming(false)}
        onConfirm={onCancel}
      />
    </div>
  );
}
