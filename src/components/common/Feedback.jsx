import { STATUS_LABELS } from '../../constants';
import { errorMessage } from '../../utils/errors';
import { formatMoney } from '../../utils/format';

export function StatusBadge({ status, label }) {
  if (!status) return null;
  return <span className={`status-badge status-${status}`}>{label || STATUS_LABELS[status] || status}</span>;
}

export function ActiveBadge({ active, activeLabel = 'Active', inactiveLabel = 'Inactive' }) {
  return <StatusBadge status={active ? 'active' : 'inactive'} label={active ? activeLabel : inactiveLabel} />;
}

export function ErrorState({ error, title = 'Something went wrong', onRetry }) {
  const notFound = error?.status === 404;
  return (
    <div className="empty-state" role="alert">
      <h3>{notFound ? 'Not found' : title}</h3>
      <p>{notFound ? 'This item does not exist or is no longer available.' : errorMessage(error)}</p>
      {onRetry && !notFound && <button type="button" className="btn btn-primary" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function InlineError({ error, fallback }) {
  if (!error) return null;
  return <div className="form-message error" role="alert">{typeof error === 'string' ? error : errorMessage(error, fallback)}</div>;
}

export function Notice({ type = 'info', children }) {
  return <div className={`form-message ${type}`} role={type === 'error' ? 'alert' : 'status'}>{children}</div>;
}

/** Selling price plus the struck-through regular price when on sale. */
export function Price({ price, regularPrice, salePrice, symbol, className = '' }) {
  const onSale = salePrice !== null && salePrice !== undefined && salePrice !== '';
  return (
    <span className={`price ${className}`.trim()}>
      <span className="price-current">{formatMoney(price, symbol)}</span>
      {onSale && regularPrice && <s className="price-regular" aria-label={`Regular price ${formatMoney(regularPrice, symbol)}`}>{formatMoney(regularPrice, symbol)}</s>}
    </span>
  );
}

export function Skeleton({ height = 16, width = '100%', className = '' }) {
  return <span className={`skeleton ${className}`.trim()} style={{ height, width }} aria-hidden="true" />;
}

export function TableSkeleton({ rows = 5, cols = 5 }) {
  return (
    <div className="table-skeleton" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, r) => (
        <div className="table-skeleton-row" key={r}>
          {Array.from({ length: cols }, (__, c) => <Skeleton key={c} height={14} />)}
        </div>
      ))}
    </div>
  );
}

export function CardGridSkeleton({ count = 8 }) {
  return (
    <div className="product-grid" aria-busy="true" aria-label="Loading products">
      {Array.from({ length: count }, (_, i) => (
        <div className="product-card" key={i}>
          <Skeleton height={220} />
          <div className="product-card-body"><Skeleton width="40%" /><Skeleton /><Skeleton width="60%" /></div>
        </div>
      ))}
    </div>
  );
}
