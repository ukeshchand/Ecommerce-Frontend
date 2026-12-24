import { useState } from 'react';
import { Link } from 'react-router-dom';
import { adminProductsApi } from '../../api/admin';
import { useApiQuery } from '../../hooks/useApiQuery';
import { useAction } from '../../hooks/useAction';
import { useUrlFilters } from '../../hooks/useCommon';
import { invalidateProducts, useAdminCategoryOptions } from '../../hooks/useAdminData';
import { useToast } from '../../context/ToastContext';
import { AdminPageHeader, DataPanel, FilterBar, FilterSelect, SearchInput, Toggle } from '../../components/admin/AdminUi';
import StockForm from '../../components/admin/StockDialog';
import Modal, { ConfirmDialog } from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import { Price } from '../../components/common/Feedback';
import { ADMIN_PRODUCT_SORTS } from '../../constants';
import { hasCode } from '../../utils/errors';

const STATUS_OPTIONS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];
const FEATURED_OPTIONS = [{ value: 'true', label: 'Featured' }, { value: 'false', label: 'Not featured' }];
const STOCK_OPTIONS = [{ value: 'in', label: 'In stock' }, { value: 'out', label: 'Out of stock' }, { value: 'low', label: 'Low stock (1–5)' }];

function stockClass(qty) {
  if (qty <= 0) return 'text-danger';
  if (qty <= 5) return 'text-warn';
  return '';
}

export default function AdminProductsPage() {
  const toast = useToast();
  const { filters, setFilters, page } = useUrlFilters();
  const { data: categories } = useAdminCategoryOptions();
  const query = {
    page, limit: 20, q: filters.q, categoryId: filters.categoryId, status: filters.status,
    featured: filters.featured, stock: filters.stock, sort: filters.sort || 'newest',
  };
  const { data, meta, loading, error, refetch, setData } = useApiQuery(['admin', 'products', 'list', query], (o) => adminProductsApi.list(query, o));
  const [stockFor, setStockFor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(null);
  const del = useAction((id) => adminProductsApi.remove(id));

  const replaceRow = (product) => setData((rows) => rows?.map((r) => (r.id === product.id ? product : r)));

  const flip = async (product, kind, next) => {
    setBusy(`${product.id}:${kind}`);
    try {
      const { data: updated } = kind === 'status'
        ? await adminProductsApi.setStatus(product.id, next)
        : await adminProductsApi.setFeatured(product.id, next);
      replaceRow(updated);
      toast.success(`${product.name}: ${kind === 'status' ? (next ? 'activated' : 'deactivated') : (next ? 'featured' : 'unfeatured')}`);
      invalidateProducts();
    } catch (err) {
      toast.error(hasCode(err, 'PRODUCT_IMAGE_REQUIRED') ? 'Add at least one image before activating this product.' : err);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        eyebrow="Catalog"
        title="Products"
        actions={<Link to="/admin/products/new" className="btn btn-primary">New product</Link>}
      />
      <FilterBar>
        <SearchInput value={filters.q} onChange={(q) => setFilters({ q })} placeholder="Search name or SKU" />
        <FilterSelect label="Category" value={filters.categoryId} onChange={(categoryId) => setFilters({ categoryId })} options={(categories || []).map((c) => ({ value: c.id, label: c.name }))} />
        <FilterSelect label="Status" value={filters.status} onChange={(status) => setFilters({ status })} options={STATUS_OPTIONS} />
        <FilterSelect label="Featured" value={filters.featured} onChange={(featured) => setFilters({ featured })} options={FEATURED_OPTIONS} />
        <FilterSelect label="Stock" value={filters.stock} onChange={(stock) => setFilters({ stock })} options={STOCK_OPTIONS} />
        <select className="field-input filter-select" aria-label="Sort" value={filters.sort || 'newest'} onChange={(e) => setFilters({ sort: e.target.value === 'newest' ? '' : e.target.value })}>
          {ADMIN_PRODUCT_SORTS.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
        </select>
      </FilterBar>

      <DataPanel loading={loading && !data} error={error} onRetry={refetch} isEmpty={!data?.length} empty="No products match these filters." refreshing={loading} cols={6}>
        <div className="table-wrap">
          <table className="admin-table">
            <thead><tr><th scope="col">Product</th><th scope="col">Category</th><th scope="col">Price</th><th scope="col">Stock</th><th scope="col">Active</th><th scope="col">Featured</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {data?.map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="td-product">
                      {p.images?.[0]?.url ? <img src={p.images[0].url} alt="" className="td-thumb" /> : <span className="td-thumb" />}
                      <div>
                        <Link to={`/admin/products/${p.id}`} className="td-strong">{p.name}</Link>
                        <div className="muted small">SKU {p.sku}{!p.images?.length ? ' · no images' : ''}</div>
                      </div>
                    </div>
                  </td>
                  <td>{p.category?.name || '—'}{p.category && !p.category.isActive && <div className="muted small">(inactive)</div>}</td>
                  <td><Price price={p.price} regularPrice={p.regularPrice} salePrice={p.salePrice} /></td>
                  <td>
                    <button type="button" className={`link-btn ${stockClass(p.stockQuantity)}`} onClick={() => setStockFor(p)} aria-label={`Update stock for ${p.name}, currently ${p.stockQuantity}`}>
                      {p.stockQuantity}
                    </button>
                  </td>
                  <td><Toggle checked={p.isActive} onChange={(next) => flip(p, 'status', next)} disabled={busy === `${p.id}:status`} label={`${p.name} active`} /></td>
                  <td><Toggle checked={p.isFeatured} onChange={(next) => flip(p, 'featured', next)} disabled={busy === `${p.id}:featured`} label={`${p.name} featured`} /></td>
                  <td>
                    <div className="td-actions">
                      <Link to={`/admin/products/${p.id}`} className="btn btn-ghost btn-sm">Edit</Link>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => setDeleting(p)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-panel-pad"><Pagination meta={meta} onPageChange={(p) => setFilters({ page: p })} disabled={loading} /></div>
      </DataPanel>

      <Modal open={Boolean(stockFor)} title="Update stock" onClose={() => setStockFor(null)} size="sm">
        {stockFor && <StockForm product={stockFor} onCancel={() => setStockFor(null)} onSaved={(p) => { replaceRow(p); setStockFor(null); invalidateProducts(); }} />}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete “${deleting?.name}”?`}
        message="The product is removed from the store and admin lists. Existing orders keep their item details."
        confirmLabel="Delete product"
        danger
        busy={del.pending}
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          try {
            const { message } = await del.run(deleting.id);
            toast.success(message || 'Product deleted');
            setDeleting(null);
            invalidateProducts();
          } catch (err) {
            toast.error(err);
            setDeleting(null);
          }
        }}
      />
    </div>
  );
}
