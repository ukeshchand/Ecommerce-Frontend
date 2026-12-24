import { Link } from 'react-router-dom';
import { accountApi } from '../../api/storefront';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useSeo, useUrlFilters } from '../../hooks/useCommon';
import { useSettings } from '../../context/SettingsContext';
import Pagination from '../../components/common/Pagination';
import { ErrorState, StatusBadge, TableSkeleton } from '../../components/common/Feedback';
import EmptyState from '../../components/common/EmptyState';
import { ORDER_STATUSES, STATUS_LABELS } from '../../constants';
import { formatDate, formatMoney } from '../../utils/format';

export default function OrdersPage() {
  const { filters, setFilters, page } = useUrlFilters();
  const { currencySymbol } = useSettings();
  const status = ORDER_STATUSES.includes(filters.status) ? filters.status : undefined;
  const query = { page, limit: 10, status };
  const { data, meta, loading, error, refetch } = useApiQuery(['account', 'orders', query], (o) => accountApi.orders(query, o));
  useSeo({ title: 'My orders' });

  return (
    <section className="account-card" aria-labelledby="orders-title">
      <h2 id="orders-title">My orders</h2>
      <div className="chip-row" role="tablist" aria-label="Filter by status" style={{ marginBottom: 20 }}>
        <button type="button" role="tab" aria-selected={!status} className={`chip ${!status ? 'active' : ''}`} onClick={() => setFilters({ status: '' })}>All</button>
        {ORDER_STATUSES.map((s) => (
          <button type="button" role="tab" key={s} aria-selected={status === s} className={`chip ${status === s ? 'active' : ''}`} onClick={() => setFilters({ status: s })}>{STATUS_LABELS[s]}</button>
        ))}
      </div>

      {error ? <ErrorState error={error} onRetry={refetch} />
        : loading && !data ? <TableSkeleton rows={3} cols={3} />
          : !data?.length ? (
            <EmptyState title={status ? `No ${STATUS_LABELS[status].toLowerCase()} orders` : 'No orders yet'} message={status ? 'Try another status.' : 'Your orders will appear here.'} actionLabel={status ? undefined : 'Start shopping'} actionTo={status ? undefined : '/products'} />
          ) : (
            <div className={loading ? 'is-refreshing' : ''}>
              {data.map((order) => (
                <article className="order-card" key={order.id}>
                  <div className="order-card-header">
                    <div>
                      <Link to={`/account/orders/${order.orderNumber}`} className="order-number">{order.orderNumber}</Link>
                      <div className="order-date">Placed {formatDate(order.createdAt)}</div>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>
                  <div className="order-card-meta">
                    <span>Items: <strong>{order.items?.reduce((n, i) => n + i.quantity, 0) ?? '—'}</strong></span>
                    <span>Total: <strong>{formatMoney(order.grandTotal, currencySymbol)}</strong></span>
                    <span>Payment: <strong>{STATUS_LABELS[order.payment?.status] || '—'}</strong></span>
                    <Link to={`/account/orders/${order.orderNumber}`} className="link-arrow" style={{ marginTop: 0, marginLeft: 'auto' }}>Details <span aria-hidden="true">→</span></Link>
                  </div>
                </article>
              ))}
              <Pagination meta={meta} onPageChange={(p) => setFilters({ page: p })} disabled={loading} />
            </div>
          )}
    </section>
  );
}
