import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

export function useDebouncedValue(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/**
 * List filters kept in the URL (shareable, survives reload, back button works).
 * Changing any filter other than `page` resets to page 1.
 */
export function useUrlFilters(defaults = {}) {
  const [params, setParams] = useSearchParams();

  const filters = useMemo(() => {
    const out = { ...defaults };
    params.forEach((value, key) => { out[key] = value; });
    return out;
    // defaults is a literal at call sites; the URL is the source of truth
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const setFilters = useCallback((patch) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '' || value === false) next.delete(key);
        else next.set(key, String(value));
      });
      if (!('page' in patch)) next.delete('page');
      return next;
    }, { replace: false });
  }, [setParams]);

  const resetFilters = useCallback(() => setParams(new URLSearchParams()), [setParams]);

  const page = Math.max(1, Number.parseInt(filters.page, 10) || 1);
  return { filters, setFilters, resetFilters, page };
}

function setMeta(name, content) {
  let tag = document.head.querySelector(`meta[name="${name}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', name);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content || '');
}

/** Sets document title and meta description; restores on unmount. */
export function useSeo({ title, description, siteName }) {
  useEffect(() => {
    const prevTitle = document.title;
    const fullTitle = title && siteName && title !== siteName ? `${title} | ${siteName}` : title || siteName;
    if (fullTitle) document.title = fullTitle;
    if (description) setMeta('description', description);
    return () => { document.title = prevTitle; };
  }, [title, description, siteName]);
}
