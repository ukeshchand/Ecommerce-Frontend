import { useState } from 'react';
import { useCategories, useProducts } from '../../hooks/useCatalog';
import { useUrlFilters } from '../../hooks/useCommon';
import ProductGrid from './ProductGrid';
import Pagination from '../common/Pagination';
import { CardGridSkeleton, ErrorState } from '../common/Feedback';
import EmptyState from '../common/EmptyState';
import { PRODUCT_SORTS } from '../../constants';
import { isMoney } from '../../utils/validation';
import { toPaisa } from '../../utils/format';
import { Icon } from '../common/Icon';

const PAGE_SIZE = 12;

/** Search, filter, sort and paginate GET /products. With `fixedCategory`, the category filter is locked. */
export default function ProductListing({ fixedCategory }) {
  const { filters, setFilters, resetFilters, page } = useUrlFilters();
  const { data: categories } = useCategories();
  const [priceDraft, setPriceDraft] = useState({ min: filters.minPrice || '', max: filters.maxPrice || '' });
  const [priceError, setPriceError] = useState('');
  const [searchDraft, setSearchDraft] = useState(filters.q || '');
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Keep local inputs in step when the URL changes (back button, header search).
  const [syncedQ, setSyncedQ] = useState(filters.q || '');
  if ((filters.q || '') !== syncedQ) {
    setSyncedQ(filters.q || '');
    setSearchDraft(filters.q || '');
  }

  const category = fixedCategory || filters.category || '';
  const sort = PRODUCT_SORTS.some((s) => s.value === filters.sort) ? filters.sort : 'latest';
  const query = {
    page,
    limit: PAGE_SIZE,
    q: filters.q,
    category: category || undefined,
    minPrice: isMoney(filters.minPrice) ? filters.minPrice : undefined,
    maxPrice: isMoney(filters.maxPrice) ? filters.maxPrice : undefined,
    inStock: filters.inStock === 'true' ? true : undefined,
    featured: filters.featured === 'true' ? true : undefined,
    sort,
  };
  const { data: products, meta, loading, error, refetch } = useProducts(query);

  const applyPrice = (e) => {
    e.preventDefault();
    const { min, max } = priceDraft;
    if ((min && !isMoney(min)) || (max && !isMoney(max))) {
      setPriceError('Enter amounts like 1000 or 1999.99.');
      return;
    }
    if (min && max && toPaisa(min) > toPaisa(max)) {
      setPriceError('Minimum price cannot be more than the maximum.');
      return;
    }
    setPriceError('');
    setFilters({ minPrice: min, maxPrice: max });
  };

  const onSearch = (e) => {
    e.preventDefault();
    setFilters({ q: searchDraft.trim().slice(0, 100) });
  };

  const clearAll = () => {
    setPriceDraft({ min: '', max: '' });
    setSearchDraft('');
    setPriceError('');
    resetFilters();
  };

  const hasFilters = Boolean(filters.q || (!fixedCategory && filters.category) || filters.minPrice || filters.maxPrice
    || filters.inStock || filters.featured || (filters.sort && filters.sort !== 'latest'));

  return (
    <div className="shop-layout">
      <aside id="shop-filters" className={`shop-sidebar ${filtersOpen ? 'is-open' : ''}`} aria-label="Product filters">
        <div className="filter-card">
          <h2 className="filter-title">Search</h2>
          <form onSubmit={onSearch} role="search">
            <input
              className="field-input"
              type="search"
              placeholder="Name or SKU"
              aria-label="Search by name or SKU"
              maxLength={100}
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm btn-block" style={{ marginTop: 10 }}>Search</button>
          </form>
        </div>

        {!fixedCategory && (
          <div className="filter-card">
            <h2 className="filter-title">Category</h2>
            <div className="filter-list">
              <label className="filter-option">
                <input type="radio" name="category" checked={!filters.category} onChange={() => setFilters({ category: '' })} />
                <span>All categories</span>
              </label>
              {(categories || []).map((c) => (
                <label className="filter-option" key={c.id}>
                  <input type="radio" name="category" checked={filters.category === c.slug} onChange={() => setFilters({ category: c.slug })} />
                  <span>{c.name}</span>
                  {typeof c.productCount === 'number' && <span className="count">{c.productCount}</span>}
                </label>
              ))}
            </div>
          </div>
        )}

        <div className="filter-card">
          <h2 className="filter-title">Price (Rs.)</h2>
          <form onSubmit={applyPrice}>
            <div className="form-row" style={{ gap: 10 }}>
              <input className="field-input" inputMode="decimal" placeholder="Min" aria-label="Minimum price" value={priceDraft.min} onChange={(e) => setPriceDraft((p) => ({ ...p, min: e.target.value }))} />
              <input className="field-input" inputMode="decimal" placeholder="Max" aria-label="Maximum price" value={priceDraft.max} onChange={(e) => setPriceDraft((p) => ({ ...p, max: e.target.value }))} />
            </div>
            {priceError && <p className="field-error" role="alert">{priceError}</p>}
            <button type="submit" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: 10 }}>Apply price</button>
          </form>
        </div>

        <div className="filter-card">
          <h2 className="filter-title">Show</h2>
          <div className="filter-list">
            <label className="filter-option">
              <input type="checkbox" checked={filters.inStock === 'true'} onChange={(e) => setFilters({ inStock: e.target.checked ? 'true' : '' })} />
              <span>In stock only</span>
            </label>
            <label className="filter-option">
              <input type="checkbox" checked={filters.featured === 'true'} onChange={(e) => setFilters({ featured: e.target.checked ? 'true' : '' })} />
              <span>Featured only</span>
            </label>
          </div>
        </div>

        {hasFilters && <button type="button" className="btn btn-ghost btn-block" onClick={clearAll}>Clear filters</button>}
      </aside>

      <div>
        <div className="shop-toolbar">
          <p className="shop-count" aria-live="polite">
            {loading && !meta ? 'Loading…' : `${meta?.total ?? 0} product${meta?.total === 1 ? '' : 's'}${filters.q ? ` for “${filters.q}”` : ''}`}
          </p>
          <div className="shop-controls">
            <button type="button" className="btn btn-ghost btn-sm filters-toggle" aria-expanded={filtersOpen} aria-controls="shop-filters" onClick={() => setFiltersOpen((v) => !v)}>
              <Icon name="filter" size={16} /> {filtersOpen ? 'Hide filters' : 'Filters'}{hasFilters && <span className="filters-dot" aria-label="(active)" />}
            </button>
            <label className="visually-hidden" htmlFor="product-sort">Sort products</label>
            <select id="product-sort" className="field-input shop-select" value={sort} onChange={(e) => setFilters({ sort: e.target.value === 'latest' ? '' : e.target.value })}>
              {PRODUCT_SORTS.map((s) => <option key={s.value} value={s.value}>Sort: {s.label}</option>)}
            </select>
          </div>
        </div>

        {error ? (
          <ErrorState error={error} onRetry={refetch} />
        ) : loading && !products ? (
          <CardGridSkeleton count={8} />
        ) : !products?.length ? (
          <EmptyState title="No products found" message="Try a different search or fewer filters." actionLabel={hasFilters ? 'Clear filters' : undefined} onAction={hasFilters ? clearAll : undefined} />
        ) : (
          <div className={loading ? 'is-refreshing' : ''} aria-busy={loading}>
            <ProductGrid products={products} />
            <Pagination meta={meta} onPageChange={(p) => { setFilters({ page: p }); window.scrollTo({ top: 0 }); }} disabled={loading} />
          </div>
        )}
      </div>
    </div>
  );
}
