import { Link } from 'react-router-dom';
import { adminCustomersApi } from '../../api/admin';
import { useApiQuery, invalidateQueries } from '../../hooks/useApiQuery';
import { useUrlFilters } from '../../hooks/useCommon';
import { AdminPageHeader, DataPanel, FilterBar, FilterSelect, SearchInput } from '../../components/admin/AdminUi';
import CustomerStatusButton from '../../components/admin/CustomerStatusButton';
import Pagination from '../../components/common/Pagination';
import { ActiveBadge } from '../../components/common/Feedback';
import { formatDate, formatMoney } from '../../utils/format';

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Blocked' }];

export default function AdminCustomersPage() {
  const { filters, setFilters, page } = useUrlFilters();
  const query = { page, limit: 20, q: filters.q, status: filters.status };
  const { data, meta, loading, error, refetch, setData } = useApiQuery(['admin', 'customers', 'list', query], (o) => adminCustomersApi.list(query, o));

  const onChanged = (updated) => {
    setData((rows) => rows?.map((r) => (r.id === updated.id ? { ...r, ...updated } : r)));
    invalidateQueries(['admin', 'customers']);
  };

  return (
    <div className="admin-page">
      <AdminPageHeader eyebrow="People" title="Customers" description="Total spent counts paid orders only." />
      <FilterBar>
        <SearchInput value={filters.q} onChange={(q) => setFilters({ q })} placeholder="Name, email or phone" />
        <FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ status })} options={STATUS_OPTIONS} />
      </FilterBar>

      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No customers found." refreshing={loading} cols={6}>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th scope="col">Customer</th><th scope="col">Contact</th><th scope="col">Orders</th><th scope="col">Total spent</th><th scope="col">Status</th><th scope="col">Joined</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {data?.map((c) => (
                <tr key={c.id}>
                  <td className="td-strong"><Link to={`/admin/customers/${c.id}`}>{c.fullName}</Link><div className="muted small">Last login {formatDate(c.lastLoginAt)}</div></td>
                  <td>{c.email}<div className="muted small">{c.phone}</div></td>
                  <td>{c.orderCount}</td>
                  <td>{formatMoney(c.totalSpent)}</td>
                  <td><ActiveBadge active={c.isActive} inactiveLabel="Blocked" /></td>
                  <td className="muted small">{formatDate(c.createdAt)}</td>
                  <td>
                    <div className="td-actions">
                      <Link to={`/admin/customers/${c.id}`} className="btn btn-ghost btn-sm">View</Link>
                      <CustomerStatusButton customer={c} onChanged={onChanged} />
                    </div>
                  </td>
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
