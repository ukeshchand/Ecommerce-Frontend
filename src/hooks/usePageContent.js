import { catalogApi } from '../api/storefront';
import { useApiQuery } from './useApiQuery';

/** Admin-written content page (GET /pages/:page). `content` is '' when the admin has not written it. */
export function usePageContent(pageKey) {
  const query = useApiQuery(['page', pageKey], (o) => catalogApi.page(pageKey, o), { staleTime: 5 * 60 * 1000 });
  return { ...query, content: query.data?.content?.trim() || '' };
}
