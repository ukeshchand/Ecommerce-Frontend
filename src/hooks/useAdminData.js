import { adminCategoriesApi } from '../api/admin';
import { useApiQuery, invalidateQueries } from './useApiQuery';
import { LIMITS } from '../constants';

/** All categories (active and inactive) for admin dropdowns; first page of 100 is plenty for a select. */
export function useAdminCategoryOptions() {
  const query = { page: 1, limit: LIMITS.MAX_PAGE_SIZE };
  return useApiQuery(['admin', 'categories', 'options'], (o) => adminCategoriesApi.list(query, o), { staleTime: 60 * 1000 });
}

/** After any product change: admin lists, dashboard counts and storefront product caches. */
export function invalidateProducts() {
  invalidateQueries(['admin', 'products']);
  invalidateQueries(['admin', 'dashboard']);
  invalidateQueries(['products']);
  invalidateQueries(['product']);
  invalidateQueries(['home']);
}
