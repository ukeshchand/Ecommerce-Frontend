import { createContext, useContext, useMemo } from 'react';
import { catalogApi } from '../api/storefront';
import { useApiQuery } from '../hooks/useApiQuery';
import { BUSINESS, PLACEHOLDER_STORE_NAMES } from '../config/business';

const SettingsContext = createContext(null);

const FALLBACK = {
  store: { name: BUSINESS.name, tagline: BUSINESS.tagline, email: BUSINESS.email, phone: BUSINESS.phone, address: BUSINESS.address, logoUrl: null, currency: { code: 'NPR', symbol: 'Rs.' } },
  shipping: { defaultCharge: null, freeShippingThreshold: null },
  tax: { enabled: false, label: 'VAT', percentage: 0 },
  social: {},
  seo: { metaTitle: null, metaDescription: null },
};

/** Settings values win, but empty values and the backend's placeholder name fall back to the built-in business details. */
function mergeStore(remote = {}) {
  const store = { ...FALLBACK.store };
  for (const [key, value] of Object.entries(remote || {})) {
    if (value === null || value === undefined || value === '') continue;
    if (key === 'name' && PLACEHOLDER_STORE_NAMES.includes(String(value).trim())) continue;
    store[key] = value;
  }
  return store;
}

/** Public store settings (GET /settings) for header, footer, currency and SEO. Cached for 5 minutes. */
export function SettingsProvider({ children }) {
  const { data, loading, error, refetch } = useApiQuery(['settings'], (o) => catalogApi.settings(o), { staleTime: 5 * 60 * 1000 });

  const value = useMemo(() => {
    const settings = data || FALLBACK;
    return {
      settings,
      store: mergeStore(settings.store),
      currencySymbol: settings.store?.currency?.symbol || 'Rs.',
      loading,
      error,
      refetch,
    };
  }, [data, loading, error, refetch]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

// Context hook lives with its provider (standard pattern).
// eslint-disable-next-line react-refresh/only-export-components
export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
