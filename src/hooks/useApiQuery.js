import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { isAbortError } from '../api/client';

/*
 * Small server-state cache. Entries are keyed by a serialized key and reused
 * for `staleTime` ms. Mutations call invalidateQueries(prefix) so mounted
 * queries refetch and later reads go back to the server.
 */
const cache = new Map();
const subscribers = new Set();

const toArray = (key) => (Array.isArray(key) ? key : [key]);
const serialize = (key) => JSON.stringify(toArray(key));

/** True when `key` starts with every segment of `prefix` (both serialized arrays). */
function matchesPrefix(key, prefix) {
  const open = prefix.slice(0, -1); // drop the closing "]"
  return key === prefix || key.startsWith(`${open},`);
}

/** Drops cached entries under the prefix (e.g. ['admin', 'products']) and refetches mounted queries. */
export function invalidateQueries(prefix) {
  const p = serialize(prefix);
  [...cache.keys()].forEach((k) => {
    if (matchesPrefix(k, p)) cache.delete(k);
  });
  subscribers.forEach((fn) => fn(p));
}

/**
 * Fetches on mount and whenever `key` changes, cancelling the obsolete request.
 * Previous data stays visible while the next key loads (no empty flash between pages).
 *
 * @param key      string or array identifying the data (also the cache key)
 * @param fetcher  ({ signal }) => Promise<{ data, meta }>
 * @param options  enabled (default true), staleTime in ms (default 0 = always refetch)
 * @returns { data, meta, error, loading, refetch, setData }
 */
export function useApiQuery(key, fetcher, { enabled = true, staleTime = 0 } = {}) {
  const cacheKey = serialize(key);
  const [reloadToken, setReloadToken] = useState(0);
  // The last settled result, tagged with the key and reload token it belongs to.
  const [result, setResult] = useState(() => {
    const hit = cache.get(cacheKey);
    return { key: hit ? cacheKey : null, token: 0, data: hit?.value.data ?? null, meta: hit?.value.meta ?? null, error: null };
  });

  const runFetch = useEffectEvent((signal) => fetcher({ signal }));

  useEffect(() => {
    if (!enabled) return undefined;
    const controller = new AbortController();
    const hit = cache.get(cacheKey);
    const fresh = hit && reloadToken === 0 && Date.now() - hit.time < staleTime;
    const source = fresh
      ? Promise.resolve(hit.value)
      : runFetch(controller.signal).then((res) => {
        const value = { data: res?.data ?? null, meta: res?.meta ?? null };
        if (staleTime > 0) cache.set(cacheKey, { value, time: Date.now() });
        return value;
      });

    source
      .then((value) => {
        if (!controller.signal.aborted) setResult({ key: cacheKey, token: reloadToken, ...value, error: null });
      })
      .catch((error) => {
        if (isAbortError(error) || controller.signal.aborted) return;
        setResult((prev) => ({ ...prev, key: cacheKey, token: reloadToken, error }));
      });
    return () => controller.abort();
  }, [cacheKey, enabled, staleTime, reloadToken]);

  useEffect(() => {
    const onInvalidate = (prefix) => {
      if (matchesPrefix(cacheKey, prefix)) setReloadToken((n) => n + 1);
    };
    subscribers.add(onInvalidate);
    return () => subscribers.delete(onInvalidate);
  }, [cacheKey]);

  const refetch = useCallback(() => {
    cache.delete(cacheKey);
    setReloadToken((n) => n + 1);
  }, [cacheKey]);

  const setData = useCallback((updater) => {
    setResult((prev) => {
      const data = typeof updater === 'function' ? updater(prev.data) : updater;
      if (cache.has(cacheKey)) cache.set(cacheKey, { value: { data, meta: prev.meta }, time: Date.now() });
      return { ...prev, data };
    });
  }, [cacheKey]);

  const settled = result.key === cacheKey && result.token === reloadToken;
  return {
    data: result.data,
    meta: result.meta,
    error: settled ? result.error : null,
    loading: enabled && !settled,
    refetch,
    setData,
  };
}
