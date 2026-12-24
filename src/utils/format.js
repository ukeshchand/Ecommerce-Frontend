/**
 * Money arrives from the API as NPR strings with two decimals ("1999.99").
 * We only format it for display; totals always come from the server.
 */
export function formatMoney(value, symbol = 'Rs.') {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return `${symbol} ${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** Parse a money string into integer paisa without floating-point math. Returns null if invalid. */
export function toPaisa(value) {
  if (value === null || value === undefined) return null;
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value).trim());
  if (!match) return null;
  return Number(match[1]) * 100 + Number((match[2] || '0').padEnd(2, '0'));
}

export function paisaToString(paisa) {
  const whole = Math.floor(paisa / 100);
  const fraction = String(paisa % 100).padStart(2, '0');
  return `${whole}.${fraction}`;
}

const TZ = 'Asia/Kathmandu';

export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('en-GB', {
    timeZone: TZ, year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatDateShort(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('en-GB', { timeZone: TZ, year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

export function titleCase(value) {
  if (!value) return '';
  return String(value).charAt(0).toUpperCase() + String(value).slice(1);
}
