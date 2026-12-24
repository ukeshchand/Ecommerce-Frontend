import { tokenStore } from './tokens';

export const API_URL = (import.meta.env.VITE_API_URL || 'https://shop.nexteratech.com.np/api/v1').replace(/\/+$/, '');

const LEGACY_ASSET_ORIGIN = /^https?:\/\/(?:localhost|127\.0\.0\.1):5000(?=\/)/i;
const ASSET_ORIGIN = (() => {
  try { return new URL(API_URL).origin; } catch { return 'https://shop.nexteratech.com.np'; }
})();

function rewriteAssetUrls(value) {
  if (typeof value === 'string') return value.replace(LEGACY_ASSET_ORIGIN, ASSET_ORIGIN);
  if (Array.isArray(value)) return value.map(rewriteAssetUrls);
  if (value && typeof value === 'object') {
    const out = {};
    Object.entries(value).forEach(([key, item]) => { out[key] = rewriteAssetUrls(item); });
    return out;
  }
  return value;
}

const DEFAULT_MESSAGES = {
  0: 'Unable to reach the server. Check your connection and try again.',
  400: 'The request could not be processed.',
  401: 'Your session has expired. Please log in again.',
  403: 'You do not have access to this resource.',
  404: 'The requested item was not found.',
  409: 'This action conflicts with the current data. Please refresh and try again.',
  413: 'The upload is too large.',
  422: 'Please check the highlighted fields.',
  429: 'Too many requests. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again later.',
};

const DEFAULT_CODES = {
  0: 'NETWORK_ERROR',
  400: 'BAD_REQUEST',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  422: 'VALIDATION_ERROR',
  429: 'TOO_MANY_REQUESTS',
  500: 'INTERNAL_ERROR',
};

export class ApiError extends Error {
  constructor({ status, code, message, details }) {
    super(message || DEFAULT_MESSAGES[status] || DEFAULT_MESSAGES[500]);
    this.name = 'ApiError';
    this.status = status;
    this.code = code || DEFAULT_CODES[status] || (status >= 500 ? 'INTERNAL_ERROR' : 'BAD_REQUEST');
    this.details = Array.isArray(details) ? details : [];
  }
}

export const isAbortError = (err) => err?.name === 'AbortError';

/* ---------- auth failure hooks (one per token scope) ---------- */

const authFailureHandlers = { customer: null, admin: null };

/** Called with the ApiError when a request made with this scope's token returns 401 or ACCOUNT_DISABLED. */
export function setAuthFailureHandler(scope, handler) {
  authFailureHandlers[scope] = handler;
  return () => {
    if (authFailureHandlers[scope] === handler) authFailureHandlers[scope] = null;
  };
}

/* ---------- query serialization ---------- */

export function buildQuery(params) {
  if (!params) return '';
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    search.append(key, typeof value === 'boolean' ? String(value) : String(value).trim());
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/* ---------- core request ---------- */

async function send(url, { method, headers, body, signal }, { auth, responseType }) {
  let res;
  try {
    res = await fetch(url, { method, headers, body, signal });
  } catch (err) {
    if (isAbortError(err)) throw err;
    throw new ApiError({ status: 0 });
  }

  const contentType = res.headers.get('content-type') || '';

  if (res.ok && responseType === 'text') return res.text();

  let json = null;
  if (contentType.includes('application/json')) json = await res.json().catch(() => null);

  if (!res.ok) {
    const error = new ApiError({
      status: res.status,
      code: json?.error?.code,
      message: json?.error?.message,
      details: json?.error?.details,
    });
    if (res.status === 429) {
      // Only readable if the API lists Retry-After in Access-Control-Expose-Headers.
      const retryAfter = Number(res.headers.get('retry-after'));
      if (Number.isFinite(retryAfter) && retryAfter > 0) error.retryAfter = retryAfter;
    }
    if (auth && (res.status === 401 || error.code === 'ACCOUNT_DISABLED')) {
      authFailureHandlers[auth]?.(error);
    }
    throw error;
  }

  return rewriteAssetUrls({ data: json?.data ?? null, meta: json?.meta ?? null, message: json?.message ?? null });
}

/*
 * Identical GET requests that are in flight at the same time share one network
 * request. The shared request is aborted only when every caller has aborted.
 */
const inflight = new Map();

function dedupedGet(key, url, init, opts, signal) {
  let entry = inflight.get(key);
  if (!entry) {
    const controller = new AbortController();
    entry = { controller, consumers: 0 };
    entry.promise = send(url, { ...init, signal: controller.signal }, opts).finally(() => {
      if (inflight.get(key) === entry) inflight.delete(key);
    });
    inflight.set(key, entry);
  }
  const shared = entry;
  shared.consumers += 1;

  if (!signal) return shared.promise;

  return new Promise((resolve, reject) => {
    const onAbort = () => {
      shared.consumers -= 1;
      if (shared.consumers <= 0) {
        shared.controller.abort();
        if (inflight.get(key) === shared) inflight.delete(key);
      }
      reject(new DOMException('Aborted', 'AbortError'));
    };
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    shared.promise.then(
      (value) => { signal.removeEventListener('abort', onAbort); resolve(value); },
      (error) => { signal.removeEventListener('abort', onAbort); reject(error); },
    );
  });
}

/**
 * @param {string} path      path relative to API_URL, e.g. "/products"
 * @param {object} options
 *   method       HTTP method (default GET)
 *   query        object serialized into the query string (empty values dropped)
 *   body         plain object (sent as JSON) or FormData (Content-Type left to the browser)
 *   auth         'customer' | 'admin' | undefined: which token to attach
 *   signal       AbortSignal for cancellation
 *   responseType 'json' (default) or 'text' (e.g. the HTML invoice)
 * @returns {Promise<{data, meta, message}>} or a string for responseType 'text'
 */
export function request(path, { method = 'GET', query, body, auth, signal, responseType = 'json' } = {}) {
  const url = `${API_URL}${path}${buildQuery(query)}`;
  const headers = { Accept: responseType === 'text' ? 'text/html' : 'application/json' };

  const token = auth ? tokenStore.get(auth) : null;
  if (token) headers.Authorization = `Bearer ${token}`;

  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isForm) headers['Content-Type'] = 'application/json';

  const init = {
    method,
    headers,
    body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
  };
  const opts = { auth, responseType };

  if (method === 'GET') {
    return dedupedGet(`${auth || 'public'}|${token || ''}|${responseType}|${url}`, url, init, opts, signal);
  }
  return send(url, { ...init, signal }, opts);
}

export const http = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  del: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
