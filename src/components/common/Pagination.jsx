/** Uses the API's `meta` ({ page, limit, total, totalPages }). */
export default function Pagination({ meta, onPageChange, disabled = false }) {
  if (!meta || meta.totalPages <= 1) {
    return meta && meta.total > 0 ? <p className="pagination-summary">{meta.total} result{meta.total === 1 ? '' : 's'}</p> : null;
  }
  const { page, totalPages, total, limit } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  if (start > 1) pages.push(1, start > 2 ? '…start' : null);
  for (let p = start; p <= end; p += 1) pages.push(p);
  if (end < totalPages) pages.push(end < totalPages - 1 ? '…end' : null, totalPages);

  return (
    <nav className="pagination" aria-label="Pagination">
      <p className="pagination-summary">Showing {from}–{to} of {total}</p>
      <div className="pagination-buttons">
        <button type="button" className="page-btn" onClick={() => onPageChange(page - 1)} disabled={disabled || page <= 1} aria-label="Previous page">‹</button>
        {pages.filter(Boolean).map((p) => (typeof p === 'string'
          ? <span key={p} className="page-gap" aria-hidden="true">…</span>
          : (
            <button
              type="button"
              key={p}
              className={`page-btn ${p === page ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
              disabled={disabled}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          )))}
        <button type="button" className="page-btn" onClick={() => onPageChange(page + 1)} disabled={disabled || page >= totalPages} aria-label="Next page">›</button>
      </div>
    </nav>
  );
}
