/**
 * Friendly messages for error codes whose server text may be too technical, or
 * where the UI should say what to do next. Anything not listed falls back to
 * the server's `error.message`, which the API guarantees is safe to show.
 */
const CODE_MESSAGES = {
  NETWORK_ERROR: 'Unable to reach the server. Check your connection and try again.',
  INVALID_JSON: 'The request was malformed. Please try again.',
  UPLOAD_ERROR: 'Upload failed: files must be 5 MB or smaller, with at most 10 per upload.',
  INVALID_FILE_TYPE: 'Only JPEG, PNG or WebP images are allowed.',
  CART_EMPTY: 'Your cart is empty.',
  INVALID_PASSWORD: 'Your current password is incorrect.',
  INVALID_RESET_TOKEN: 'This reset link is invalid or has expired. Please request a new one.',
  UNAUTHENTICATED: 'Please log in to continue.',
  INVALID_TOKEN: 'Your session has expired. Please log in again.',
  INVALID_CREDENTIALS: 'Incorrect login details.',
  ACCOUNT_DISABLED: 'This account has been deactivated. Please contact the store.',
  PAYLOAD_TOO_LARGE: 'The request is too large.',
  TOO_MANY_REQUESTS: 'Too many requests. Please wait a moment and try again.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again later.',
};

export function errorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  if (error.status >= 500) return CODE_MESSAGES.INTERNAL_ERROR;
  if (error.status === 429) {
    if (error.retryAfter) {
      const minutes = Math.ceil(error.retryAfter / 60);
      return `Too many attempts. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
    }
    return 'Too many attempts. For your security, please wait a few minutes (up to 15) before trying again.';
  }
  if (['UPLOAD_ERROR', 'NETWORK_ERROR', 'INVALID_JSON'].includes(error.code)) return CODE_MESSAGES[error.code];
  return error.message || CODE_MESSAGES[error.code] || fallback;
}

/** Maps a 422/409 `details[]` array to { field: message } for inline form errors. */
export function fieldErrors(error) {
  const out = {};
  (error?.details || []).forEach((detail) => {
    if (detail?.field && detail?.message && !out[detail.field]) out[detail.field] = detail.message;
  });
  return out;
}

export const hasCode = (error, ...codes) => Boolean(error && codes.includes(error.code));
