import { IMAGE_TYPES, LIMITS } from '../constants';

/* Client-side checks mirror the backend rules so users get fast feedback.
   They never replace the server's validation. */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SKU_RE = /^[A-Za-z0-9._-]{1,64}$/;
export const MONEY_RE = /^\d+(\.\d{1,2})?$/;
export const ORDER_NUMBER_RE = /^ORD-\d{6}-\d{5}$/;

export const normalizePhone = (value) => String(value || '').replace(/[\s\-()]/g, '');
export const isPhone = (value) => /^\+?\d{7,15}$/.test(normalizePhone(value));
export const isEmail = (value) => EMAIL_RE.test(String(value || '').trim()) && String(value).length <= 255;
export const isMoney = (value) => MONEY_RE.test(String(value ?? '').trim());

export function passwordError(value) {
  const v = String(value || '');
  if (v.length < 8 || v.length > 72) return 'Password must be 8 to 72 characters.';
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return 'Password needs at least one letter and one number.';
  return null;
}

export function isSafeUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Banner links: a site-relative path ("/products?…") or an http(s) URL. */
export function isValidLink(value) {
  const v = String(value || '').trim();
  if (!v) return true;
  if (v.startsWith('/') && !v.startsWith('//')) return true;
  return isSafeUrl(v);
}

/** Returns an error message for an image file, or null when acceptable. */
export function imageFileError(file) {
  if (!file) return null;
  if (!IMAGE_TYPES.includes(file.type)) return `${file.name}: only JPEG, PNG or WebP images are allowed.`;
  if (file.size > LIMITS.MAX_UPLOAD_BYTES) return `${file.name}: images must be 5 MB or smaller.`;
  return null;
}

/** Collects { field: message } from a rules object: { field: () => message|null }. */
export function runRules(rules) {
  const errors = {};
  Object.entries(rules).forEach(([field, rule]) => {
    const message = rule();
    if (message) errors[field] = message;
  });
  return errors;
}

/** Only the keys whose values differ from the original. */
export function diffFields(original, current, keys) {
  const out = {};
  keys.forEach((key) => {
    const before = original?.[key] ?? null;
    const after = current?.[key] ?? null;
    const a = typeof before === 'string' ? before.trim() : before;
    const b = typeof after === 'string' ? after.trim() : after;
    if ((a === '' ? null : a) !== (b === '' ? null : b)) out[key] = after;
  });
  return out;
}
