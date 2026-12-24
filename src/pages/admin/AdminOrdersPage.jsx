import { Link, useNavigate } from 'react-router-dom';
import { adminOrdersApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useUrlFilters } from '../../hooks/useCommon';
import { AdminPageHeader, DataPanel, FilterBar, FilterSelect, SearchInput } from '../../components/admin/AdminUi';
import Pagination from '../../components/common/Pagination';
import { StatusBadge } from '../../components/common/Feedback';
import { ORDER_STATUSES, PAYMENT_STATUSES, STATUS_LABELS } from '../../constants';
import { formatDate, formatMoney } from '../../utils/format';

const toOptions = (list) => list.map((s) => ({ value: s, label: STATUS_LABELS[s] }));
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');

export default function AdminOrdersPage() {
  const navigate = useNavigate();
  const { filters, setFilters, resetFilters, page } = useUrlFilters();
  const query = {
    page,
    limit: 20,
    q: filters.q,
    status: filters.status,
    paymentStatus: filters.paymentStatus,
    customerId: filters.customerId,
    from: isDate(filters.from) ? filters.from : undefined,
    // inclusive end of day
    to: isDate(filters.to) ? `${filters.to}T23:59:59Z` : undefined,
  };
  const { data, meta, loading, error, refetch } = useApiQuery(['admin', 'orders', 'list', query], (o) => adminOrdersApi.list(query, o));
  const dateError = isDate(filters.from) && isDate(filters.to) && filters.from > filters.to;
  const hasFilters = Object.keys(filters).some((k) => k !== 'page');

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="Sales" title="Orders" description="Process orders from pending to delivered. Cancel with a reason if needed." />
      <FilterBar>
        <SearchInput value={filters.q} onChange={(q) => setFilters({ q })} placeholder="Order no., name, phone or email" />
        <FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ status })} options={toOptions(ORDER_STATUSES)} />
        <FilterSelect label="Payment" value={filters.paymentStatus} onChange={(paymentStatus) => setFilters({ paymentStatus })} options={toOptions(PAYMENT_STATUSES)} />
        <label className="filter-date"><span>From</span><input type="date" className="field-input" value={filters.from || ''} max={filters.to || undefined} onChange={(e) => setFilters({ from: e.target.value })} /></label>
        <label className="filter-date"><span>To</span><input type="date" className="field-input" value={filters.to || ''} min={filters.from || undefined} onChange={(e) => setFilters({ to: e.target.value })} /></label>
        {hasFilters && <button type="button" className="btn btn-ghost btn-sm" onClick={resetFilters}>Clear</button>}
      </FilterBar>
      {filters.customerId && (
        <p className="filter-chip">Showing orders for one customer <button type="button" className="link-btn" onClick={() => setFilters({ customerId: '' })}>Remove filter ×</button></p>
      )}
      {dateError && <p className="form-message error">“From” must be on or before “To”.</p>}

      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No orders match these filters." refreshing={loading} cols={7}>
        <div className="table-wrap">
          <table className="admin-table admin-table-clickable">
            <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Items</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col">Payment</th><th scope="col">Placed</th></tr></thead>
            <tbody>
              {data?.map((o) => (
                <tr key={o.id} onClick={() => navigate(`/admin/orders/${o.id}`)}>
                  <td className="td-strong"><Link to={`/admin/orders/${o.id}`} onClick={(e) => e.stopPropagation()}>{o.orderNumber}</Link></td>
                  <td>
                    <div>{o.customer?.fullName || o.shippingFullName}</div>
                    <div className="muted small">{o.customer?.phone || o.shippingPhone}</div>
                  </td>
                  <td>{o.itemCount ?? '—'}</td>
                  <td>{formatMoney(o.grandTotal)}</td>
                  <td><StatusBadge status={o.status} /></td>
                  <td><StatusBadge status={o.payment?.status} /></td>
                  <td className="muted small">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-panel-pad"><Pagination meta={meta} onPageChange={(p) => setFilters({ page: p })} disabled={loading} /></div>
      </DataPanel>
    </div>
  );
}
