/**
 * Separate storage for the customer and admin JWTs.
 *
 * The backend issues bearer tokens in the response body (no HttpOnly cookie
 * option), so they have to live in browser storage. localStorage keeps the
 * session across reloads, but any script running on this origin can read it:
 * it is NOT equivalent to HttpOnly cookie protection. Mitigations: we never
 * render untrusted HTML, admin tokens expire after 8h, and logout revokes the
 * token on the server for every device.
 */
export const TOKEN_KEYS = {
  customer: 'customerToken',
  admin: 'adminToken',
};

const listeners = new Set();

function read(scope) {
  try {
    return localStorage.getItem(TOKEN_KEYS[scope]) || null;
  } catch {
    return null;
  }
}

export const tokenStore = {
  get: read,
  set(scope, token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEYS[scope], token);
      else localStorage.removeItem(TOKEN_KEYS[scope]);
    } catch {
      /* storage unavailable (private mode): session lasts for this page only */
    }
    listeners.forEach((fn) => fn(scope, token || null));
  },
  clear(scope) {
    tokenStore.set(scope, null);
  },
  /** Notified on changes in this tab and in other tabs. Returns an unsubscribe function. */
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    const scope = Object.keys(TOKEN_KEYS).find((key) => TOKEN_KEYS[key] === event.key);
    if (scope) listeners.forEach((fn) => fn(scope, event.newValue || null));
  });
}
