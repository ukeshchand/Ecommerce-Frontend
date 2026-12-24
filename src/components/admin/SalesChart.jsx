import { useState } from 'react';
import { formatMoney, formatNumber } from '../../utils/format';

const fmtDay = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/** "Nice" axis maximum so gridlines land on round numbers. */
function niceMax(value) {
  if (value <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(value));
  const f = value / exp;
  const step = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return step * exp;
}

/**
 * Single-series daily bar chart (one hue; revenue OR orders, never two axes).
 * Hover or arrow keys show a tooltip; a table view is available for screen readers and exact values.
 * Number() is used only for bar geometry: displayed values are the API strings.
 */
export default function SalesChart({ days, metric, symbol }) {
  const [active, setActive] = useState(null);
  const [showTable, setShowTable] = useState(false);
  const values = days.map((d) => (metric === 'revenue' ? Number(d.revenue) : d.orders));
  const max = niceMax(Math.max(0, ...values));
  const fmt = (d) => (metric === 'revenue' ? formatMoney(d.revenue, symbol) : `${formatNumber(d.orders)} order${d.orders === 1 ? '' : 's'}`);
  const axisFmt = (v) => (metric === 'revenue' ? `${symbol} ${formatNumber(Math.round(v))}` : formatNumber(Math.round(v)));
  const labelEvery = Math.max(1, Math.ceil(days.length / 8));
  const dense = days.length > 60;
  const current = active !== null ? days[active] : null;

  const onKeyDown = (e) => {
    if (!days.length) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); setActive((i) => (i === null ? 0 : Math.min(days.length - 1, i + 1))); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); setActive((i) => (i === null ? days.length - 1 : Math.max(0, i - 1))); }
    if (e.key === 'Escape') setActive(null);
  };

  if (!days.length) return <div className="admin-empty">No data for this period.</div>;

  return (
    <div className="chart">
      <div className="chart-toolbar">
        <span className="chart-readout" aria-live="polite">
          {current ? <><strong>{fmtDay(current.date)}</strong> · {fmt(current)}</> : <span className="muted">Hover or use arrow keys for daily values</span>}
        </span>
        <button type="button" className="link-btn" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
          {showTable ? 'Hide table' : 'Show table'}
        </button>
      </div>

      <div className="chart-area">
        <div className="chart-y" aria-hidden="true">
          {[1, 0.5, 0].map((f) => <span key={f} style={{ bottom: `${f * 100}%` }}>{axisFmt(max * f)}</span>)}
        </div>
        <div
          className="chart-plot"
          tabIndex={0}
          role="img"
          aria-label={`Daily ${metric} for the last ${days.length} days. Use arrow keys to read values.`}
          onKeyDown={onKeyDown}
          onMouseLeave={() => setActive(null)}
          onBlur={() => setActive(null)}
        >
          {[1, 0.5].map((f) => <span key={f} className="chart-grid" style={{ bottom: `${f * 100}%` }} aria-hidden="true" />)}
          <div className={`chart-bars ${dense ? 'dense' : ''}`}>
            {days.map((d, i) => (
              <div key={d.date} className={`chart-col ${active === i ? 'active' : ''}`} onMouseEnter={() => setActive(i)}>
                <span className="chart-bar" style={{ height: `${(values[i] / max) * 100}%` }} />
                {active === i && (
                  <span className={`chart-tip ${i > days.length * 0.7 ? 'left' : ''}`} role="presentation">
                    <strong>{fmtDay(d.date)}</strong>
                    <span>{formatMoney(d.revenue, symbol)}</span>
                    <span>{formatNumber(d.orders)} order{d.orders === 1 ? '' : 's'}</span>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="chart-x" aria-hidden="true">
        {days.map((d, i) => <span key={d.date}>{i % labelEvery === 0 ? fmtDay(d.date) : ''}</span>)}
      </div>

      {showTable && (
        <div className="table-wrap chart-table">
          <table className="admin-table">
            <caption className="visually-hidden">Daily sales</caption>
            <thead><tr><th scope="col">Date</th><th scope="col">Revenue (paid)</th><th scope="col">Orders</th></tr></thead>
            <tbody>
              {[...days].reverse().map((d) => (
                <tr key={d.date}><td>{d.date}</td><td>{formatMoney(d.revenue, symbol)}</td><td>{d.orders}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Horizontal bars for the order status overview: one hue, labelled values. */
export function StatusBars({ overview, labels }) {
  const entries = Object.entries(overview || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <ul className="status-bars">
      {entries.map(([status, count]) => (
        <li key={status}>
          <span className="status-bars-label">{labels[status] || status}</span>
          <span className="status-bars-track"><span className="status-bars-fill" style={{ width: `${(count / max) * 100}%` }} /></span>
          <span className="status-bars-value">{formatNumber(count)}</span>
        </li>
      ))}
    </ul>
  );
}
