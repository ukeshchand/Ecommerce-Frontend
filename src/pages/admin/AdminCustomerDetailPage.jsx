import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { adminCustomersApi } from '../../api/admin';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { AdminPageHeader, DataPanel } from '../../components/admin/AdminUi';
import CustomerStatusButton from '../../components/admin/CustomerStatusButton';
import Pagination from '../../components/common/Pagination';
import { ActiveBadge, ErrorState, Skeleton, StatusBadge } from '../../components/common/Feedback';
import { formatDate, formatMoney } from '../../utils/format';

function CustomerOrders({ customerId }) {
  const [page, setPage] = useState(1);
  const query = { page, limit: 10 };
  const { data, meta, loading, error, refetch } = useApiQuery(['admin', 'customers', 'orders', customerId, query], (o) => adminCustomersApi.orders(customerId, query, o));
  return (
    <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No orders yet." refreshing={loading} cols={5}>
      <div className="table-wrap">
        <table className="admin-table">
          <thead><tr><th scope="col">Order</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col">Payment</th><th scope="col">Placed</th></tr></thead>
          <tbody>
            {data?.map((o) => (
              <tr key={o.id}>
                <td className="td-strong"><Link to={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td>
                <td>{formatMoney(o.grandTotal)}</td>
                <td><StatusBadge status={o.status} /></td>
                <td><StatusBadge status={o.payment?.status} /></td>
                <td className="muted small">{formatDate(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="admin-panel-pad"><Pagination meta={meta} onPageChange={setPage} disabled={loading} /></div>
    </DataPanel>
  );
}

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { data: customer, loading, error, refetch, setData } = useApiQuery(['admin', 'customers', 'detail', id], (o) => adminCustomersApi.get(id, o));

  if (error) return <div className="admin-page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (loading || !customer) return <div className="admin-page"><Skeleton height={320} /></div>;

  return (
    <div className="admin-page">
      <Link to="/admin/customers" className="muted">← Customers</Link>
      <AdminPageHeader
        eyebrow="Customer"
        title={customer.fullName}
        actions={(
          <>
            <ActiveBadge active={customer.isActive} inactiveLabel="Blocked" />
            <CustomerStatusButton customer={customer} onChanged={(c) => { setData((prev) => ({ ...prev, ...c })); invalidateQueries(['admin', 'customers', 'list']); }} />
          </>
        )}
      />

      <div className="stats-grid stats-grid-4">
        <div className="stat-card"><div className="stat-label">Orders</div><div className="stat-value">{customer.orderCount}</div></div>
        <div className="stat-card"><div className="stat-label">Total spent</div><div className="stat-value">{formatMoney(customer.totalSpent)}</div><div className="stat-sub">Paid orders only</div></div>
        <div className="stat-card"><div className="stat-label">Joined</div><div className="stat-value stat-value-sm">{formatDate(customer.createdAt)}</div></div>
        <div className="stat-card"><div className="stat-label">Last login</div><div className="stat-value stat-value-sm">{formatDate(customer.lastLoginAt)}</div></div>
      </div>

      <div className="admin-form-layout">
        <div className="form-stack">
          <div className="admin-page-subheader">
            <h2 className="panel-title">Orders</h2>
            <Link to={`/admin/orders?customerId=${customer.id}`} className="link-btn">Open in orders list →</Link>
          </div>
          <CustomerOrders customerId={customer.id} />
        </div>
        <div className="form-stack">
          <section className="admin-panel admin-panel-pad">
            <h2 className="panel-title">Contact</h2>
            <p><a href={`mailto:${customer.email}`}>{customer.email}</a><br /><a href={`tel:${customer.phone}`}>{customer.phone}</a></p>
          </section>
          <section className="admin-panel admin-panel-pad">
            <h2 className="panel-title">Addresses ({customer.addresses?.length || 0})</h2>
            {!customer.addresses?.length ? <p className="muted">No saved addresses.</p> : (
              <ul className="address-list">
                {customer.addresses.map((a) => (
                  <li key={a.id}>
                    <strong>{a.label || 'Address'}</strong>{a.isDefault && <span className="muted small"> · Default</span>}
                    <p className="muted">{a.fullName}, {a.phone}<br />{a.addressLine}, {a.city}{a.postalCode ? ` ${a.postalCode}` : ''}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
