import { useEffect, useEffectEvent, useState } from 'react';
import { useDebouncedValue } from '../../hooks/useCommon';
import { TableSkeleton, ErrorState } from '../common/Feedback';

export function AdminPageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="admin-page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
      </div>
      {actions && <div className="td-actions">{actions}</div>}
    </div>
  );
}

/** Search box that commits to the URL after the user stops typing. */
export function SearchInput({ value, onChange, placeholder = 'Search', maxLength = 100, label }) {
  const [draft, setDraft] = useState(value || '');
  const [synced, setSynced] = useState(value || '');
  if ((value || '') !== synced) {
    setSynced(value || '');
    setDraft(value || '');
  }
  const debounced = useDebouncedValue(draft, 400);
  const commit = useEffectEvent((next) => {
    if (next !== (value || '')) onChange(next);
  });
  useEffect(() => { commit(debounced.trim()); }, [debounced]);
  return (
    <input
      type="search"
      className="field-input filter-search"
      placeholder={placeholder}
      aria-label={label || placeholder}
      maxLength={maxLength}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onKeyDown={(e) => { if (e.key === 'Enter') onChange(draft.trim()); }}
    />
  );
}

export function FilterBar({ children }) {
  return <div className="filter-bar" role="search">{children}</div>;
}

export function FilterSelect({ label, value, onChange, options, allLabel = 'All' }) {
  return (
    <select className="field-input filter-select" aria-label={label} value={value || ''} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}: {allLabel}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

/** Panel wrapper with loading / error / empty states for a table. */
export function DataPanel({ loading, error, onRetry, isEmpty, empty, refreshing, children, cols = 5 }) {
  let body;
  if (error) body = <ErrorState error={error} onRetry={onRetry} />;
  else if (loading) body = <TableSkeleton cols={cols} />;
  else if (isEmpty) body = <div className="admin-empty">{empty || 'Nothing found.'}</div>;
  else body = <div className={refreshing ? 'is-refreshing' : ''} aria-busy={refreshing}>{children}</div>;
  return <div className="admin-panel">{body}</div>;
}

export function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
      disabled={disabled}
    >
      <span className="toggle-knob" />
    </button>
  );
}
