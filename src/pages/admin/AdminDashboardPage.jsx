import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminDashboardApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { AdminPageHeader } from '../../components/admin/AdminUi';
import SalesChart, { StatusBars } from '../../components/admin/SalesChart';
import { ErrorState, Skeleton, StatusBadge } from '../../components/common/Feedback';
import { SALES_RANGES, STATUS_LABELS } from '../../constants';
import { formatDate, formatMoney, formatNumber } from '../../utils/format';

function StatCard({ label, value, sub, to }) {
  const body = (
    <>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </>
  );
  return to ? <Link to={to} className="stat-card stat-card-link">{body}</Link> : <div className="stat-card">{body}</div>;
}

function SalesPanel() {
  const [days, setDays] = useState(30);
  const [metric, setMetric] = useState('revenue');
  const { data, loading, error, refetch } = useApiQuery(['admin', 'dashboard', 'sales', days], (o) => adminDashboardApi.sales(days, o));

  return (
    <section className="admin-panel" aria-labelledby="sales-title">
      <div className="admin-panel-header">
        <h2 id="sales-title">{metric === 'revenue' ? 'Daily revenue (paid)' : 'Daily orders'}</h2>
        <div className="filter-bar">
          <div className="segmented" role="group" aria-label="Metric">
            <button type="button" className={metric === 'revenue' ? 'active' : ''} aria-pressed={metric === 'revenue'} onClick={() => setMetric('revenue')}>Revenue</button>
            <button type="button" className={metric === 'orders' ? 'active' : ''} aria-pressed={metric === 'orders'} onClick={() => setMetric('orders')}>Orders</button>
          </div>
          <select className="field-input filter-select" aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))}>
            {SALES_RANGES.map((d) => <option key={d} value={d}>Last {d} days</option>)}
          </select>
        </div>
      </div>
      <div className="admin-panel-pad">
        {error ? <ErrorState error={error} onRetry={refetch} />
          : loading && !data ? <Skeleton height={240} />
            : <div className={loading ? 'is-refreshing' : ''}><SalesChart days={data || []} metric={metric} symbol="Rs." /></div>}
      </div>
    </section>
  );
}

export default function AdminDashboardPage() {
  const { data, loading, error, refetch } = useApiQuery(['admin', 'dashboard'], (o) => adminDashboardApi.summary(o));

  if (error) return <div className="admin-page"><ErrorState error={error} onRetry={refetch} /></div>;
  if (loading || !data) {
    return (
      <div className="admin-page">
        <AdminPageHeader eyebrow="Overview" title="Dashboard" />
        <div className="stats-grid">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} height={96} />)}</div>
      </div>
    );
  }

  const { cards, revenue, orderStatusOverview, recentOrders = [], recentCustomers = [] } = data;

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="Overview" title="Dashboard" description="Revenue and sales count paid payments only. Pending collection is COD cash not yet collected." />

      <h2 className="section-label">Revenue</h2>
      <div className="stats-grid">
        <StatCard label="Total revenue" value={formatMoney(revenue.totalRevenue)} />
        <StatCard label="Today" value={formatMoney(revenue.today)} />
        <StatCard label="Last 7 days" value={formatMoney(revenue.last7Days)} />
        <StatCard label="Last 30 days" value={formatMoney(revenue.last30Days)} />
        <StatCard label="Pending collection" value={formatMoney(revenue.pendingCollection)} sub="COD not yet collected" to="/admin/payments?status=pending" />
      </div>

      <h2 className="section-label">Store</h2>
      <div className="stats-grid">
        <StatCard label="Total sales" value={formatMoney(cards.totalSales)} />
        <StatCard label="Total orders" value={formatNumber(cards.totalOrders)} to="/admin/orders" />
        <StatCard label="Pending orders" value={formatNumber(cards.pendingOrders)} to="/admin/orders?status=pending" />
        <StatCard label="Processing" value={formatNumber(cards.processingOrders)} to="/admin/orders?status=processing" />
        <StatCard label="Delivered" value={formatNumber(cards.deliveredOrders)} to="/admin/orders?status=delivered" />
        <StatCard label="Products" value={formatNumber(cards.totalProducts)} sub={`${formatNumber(cards.activeProducts)} active`} to="/admin/products" />
        <StatCard label="Out of stock" value={formatNumber(cards.outOfStockProducts)} to="/admin/products?stock=out" />
        <StatCard label="Low stock" value={formatNumber(cards.lowStockProducts)} sub="1–5 units" to="/admin/products?stock=low" />
        <StatCard label="Categories" value={formatNumber(cards.totalCategories)} to="/admin/categories" />
        <StatCard label="Customers" value={formatNumber(cards.totalCustomers)} to="/admin/customers" />
      </div>

      <div className="admin-panels">
        <SalesPanel />
        <section className="admin-panel" aria-labelledby="status-title">
          <div className="admin-panel-header"><h2 id="status-title">Order status overview</h2></div>
          <div className="admin-panel-pad"><StatusBars overview={orderStatusOverview} labels={STATUS_LABELS} /></div>
        </section>
      </div>

      <div className="admin-panels" style={{ marginTop: 24 }}>
        <section className="admin-panel" aria-labelledby="recent-orders-title">
          <div className="admin-panel-header">
            <h2 id="recent-orders-title">Recent orders</h2>
            <Link to="/admin/orders" className="link-arrow" style={{ marginTop: 0 }}>View all <span aria-hidden="true">→</span></Link>
          </div>
          <div className="table-wrap">
            <table className="admin-table">
              <thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col">Payment</th><th scope="col">Date</th></tr></thead>
              <tbody>
                {recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td className="td-strong"><Link to={`/admin/orders/${o.id}`}>{o.orderNumber}</Link></td>
                    <td>{o.shippingFullName}</td>
                    <td>{formatMoney(o.grandTotal)}</td>
                    <td><StatusBadge status={o.status} /></td>
                    <td><StatusBadge status={o.payment?.status} /></td>
                    <td className="muted">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
                {!recentOrders.length && <tr><td colSpan={6} className="muted">No orders yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <section className="admin-panel" aria-labelledby="recent-customers-title">
          <div className="admin-panel-header">
            <h2 id="recent-customers-title">Recent customers</h2>
            <Link to="/admin/customers" className="link-arrow" style={{ marginTop: 0 }}>View all <span aria-hidden="true">→</span></Link>
          </div>
          <div className="table-wrap">
            <table className="admin-table admin-table-compact">
              <thead><tr><th scope="col">Name</th><th scope="col">Contact</th><th scope="col">Joined</th></tr></thead>
              <tbody>
                {recentCustomers.map((c) => (
                  <tr key={c.id}>
                    <td className="td-strong"><Link to={`/admin/customers/${c.id}`}>{c.fullName}</Link></td>
                    <td><div>{c.email}</div><div className="muted small">{c.phone}</div></td>
                    <td className="muted">{formatDate(c.createdAt)}</td>
                  </tr>
                ))}
                {!recentCustomers.length && <tr><td colSpan={3} className="muted">No customers yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
