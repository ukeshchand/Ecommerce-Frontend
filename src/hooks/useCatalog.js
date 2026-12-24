import { catalogApi } from '../api/storefront';
import { useApiQuery } from './useApiQuery';

const FIVE_MINUTES = 5 * 60 * 1000;

/** Active categories (GET /categories), shared by header, footer and filters. */
export function useCategories() {
  return useApiQuery(['categories'], (o) => catalogApi.categories(o), { staleTime: FIVE_MINUTES });
}

export function useProducts(query, options) {
  return useApiQuery(['products', query], (o) => catalogApi.products(query, o), { staleTime: 30 * 1000, ...options });
}
