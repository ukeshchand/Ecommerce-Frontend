import { Link } from 'react-router-dom';
import { adminPaymentsApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useUrlFilters } from '../../hooks/useCommon';
import { AdminPageHeader, DataPanel, FilterBar, FilterSelect, SearchInput } from '../../components/admin/AdminUi';
import Pagination from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/Feedback';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUSES, STATUS_LABELS } from '../../constants';
import { formatDate, formatMoney } from '../../utils/format';

export default function AdminPaymentsPage() {
  const { filters, setFilters, page } = useUrlFilters();
  const query = { page, limit: 20, q: filters.q, status: filters.status, method: filters.method };
  const { data, meta, loading, error, refetch } = useApiQuery(['admin', 'payments', query], (o) => adminPaymentsApi.list(query, o));

  return (
    <div className="admin-page">
      <AdminPageHeader
        eyebrow="Sales"
        title="Payments"
        description="Cash on Delivery collections. Record a payment as paid from the order page once the order is delivered."
      />
      <FilterBar>
        <SearchInput value={filters.q} onChange={(q) => setFilters({ q })} placeholder="Order number" maxLength={50} />
        <FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ status })} options={PAYMENT_STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))} />
        <FilterSelect label="Method" value={filters.method} onChange={(method) => setFilters({ method })} options={[{ value: 'cod', label: 'Cash on Delivery' }]} />
      </FilterBar>

      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No payments found." refreshing={loading} cols={7}>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Amount</th><th scope="col">Method</th><th scope="col">Payment</th><th scope="col">Order status</th><th scope="col">Paid on</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {data?.map((p) => (
                <tr key={p.id}>
                  <td className="td-strong"><Link to={`/admin/orders/${p.orderId}`}>{p.order?.orderNumber}</Link><div className="muted small">{formatDate(p.order?.createdAt)}</div></td>
                  <td>{p.order?.customer?.fullName || p.order?.shippingFullName || '—'}<div className="muted small">{p.order?.customer?.phone}</div></td>
                  <td>{formatMoney(p.amount)}</td>
                  <td>{PAYMENT_METHOD_LABELS[p.method] || p.method}</td>
                  <td><StatusBadge status={p.status} />{p.transactionReference && <div className="muted small">Ref {p.transactionReference}</div>}</td>
                  <td><StatusBadge status={p.order?.status} /></td>
                  <td className="muted small">{p.paidAt ? formatDate(p.paidAt) : '—'}</td>
                  <td><Link to={`/admin/orders/${p.orderId}`} className="btn btn-ghost btn-sm">Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-panel-pad"><Pagination meta={meta} onPageChange={(pg) => setFilters({ page: pg })} disabled={loading} /></div>
      </DataPanel>
    </div>
  );
}
