/** Only follow same-site paths after login (prevents open redirects). */
export const safeRedirect = (path, fallback = '/account') => (
  typeof path === 'string' && path.startsWith('/') && !path.startsWith('//') ? path : fallback
);
