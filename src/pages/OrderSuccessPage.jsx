import { Link, useLocation, useParams } from 'react-router-dom';
import { accountApi } from '../api/storefront';
import { useApiQuery } from '../hooks/useApiQuery';
import { useSeo } from '../hooks/useCommon';
import { useSettings } from '../context/SettingsContext';
import Loader from '../components/common/Loader';
import { ErrorState } from '../components/common/Feedback';
import { formatMoney } from '../utils/format';

export default function OrderSuccessPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const { currencySymbol } = useSettings();
  const fromState = location.state?.order?.orderNumber === orderNumber ? location.state.order : null;
  const { data, loading, error, refetch } = useApiQuery(
    ['account', 'orders', 'detail', orderNumber],
    (o) => accountApi.order(orderNumber, o),
    { enabled: !fromState },
  );
  const order = fromState || data;
  useSeo({ title: 'Order confirmed' });

  if (error) return <div className="page"><div className="container"><ErrorState error={error} onRetry={refetch} /></div></div>;
  if (loading || !order) return <div className="page"><Loader message="Loading your order…" /></div>;

  return (
    <div className="page">
      <div className="container">
        <div className="auth-card success-card">
          <div className="success-icon" aria-hidden="true">✓</div>
          <h1>Thank you for your order!</h1>
          <p className="auth-sub">Your order <strong>{order.orderNumber}</strong> has been placed. We'll contact you at {order.shippingPhone} to arrange delivery.</p>
          <div className="summary-row"><span>Items</span><strong>{order.items?.reduce((n, i) => n + i.quantity, 0)}</strong></div>
          <div className="summary-row"><span>Deliver to</span><strong className="text-right">{order.shippingFullName}, {order.shippingAddress}, {order.shippingCity}</strong></div>
          <div className="summary-row"><span>Payment</span><strong>Cash on Delivery</strong></div>
          <div className="summary-row summary-total"><span>Amount to pay</span><strong>{formatMoney(order.grandTotal, currencySymbol)}</strong></div>
          <div className="form-actions" style={{ justifyContent: 'center', marginTop: 24 }}>
            <Link to={`/account/orders/${order.orderNumber}`} className="btn btn-primary">View order</Link>
            <Link to="/products" className="btn btn-ghost">Continue shopping</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
