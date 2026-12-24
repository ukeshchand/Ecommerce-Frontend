import { STATUS_LABELS } from '../../constants';
import { formatDate } from '../../utils/format';

const FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

/**
 * Order progress. Customer history entries are { status, at }; admin entries are
 * { toStatus, createdAt, note, actorType } and are listed in full with `detailed`.
 */
export default function OrderTimeline({ order, history = [], detailed = false }) {
  const normalized = history.map((h) => ({
    status: h.status || h.toStatus,
    at: h.at || h.createdAt,
    note: h.note,
    actor: h.actorType,
    id: h.id,
  }));

  if (detailed) {
    return (
      <ol className="timeline">
        {normalized.map((h, i) => (
          <li key={h.id || i} className={`timeline-item done status-line-${h.status}`}>
            <span className="timeline-dot" aria-hidden="true" />
            <div>
              <strong>{STATUS_LABELS[h.status] || h.status}</strong>
              <span className="timeline-time">{formatDate(h.at)}{h.actor ? ` · by ${h.actor}` : ''}</span>
              {h.note && <p className="timeline-note">{h.note}</p>}
            </div>
          </li>
        ))}
      </ol>
    );
  }

  const reached = new Map(normalized.map((h) => [h.status, h.at]));
  if (order.status === 'cancelled') {
    return (
      <ol className="timeline">
        {normalized.map((h, i) => (
          <li key={i} className={`timeline-item done ${h.status === 'cancelled' ? 'cancelled' : ''}`}>
            <span className="timeline-dot" aria-hidden="true" />
            <div><strong>{STATUS_LABELS[h.status]}</strong><span className="timeline-time">{formatDate(h.at)}</span></div>
          </li>
        ))}
      </ol>
    );
  }

  const currentIndex = FLOW.indexOf(order.status);
  return (
    <ol className="timeline">
      {FLOW.map((status, i) => {
        const done = i <= currentIndex;
        return (
          <li key={status} className={`timeline-item ${done ? 'done' : ''} ${i === currentIndex ? 'current' : ''}`} aria-current={i === currentIndex ? 'step' : undefined}>
            <span className="timeline-dot" aria-hidden="true" />
            <div>
              <strong>{STATUS_LABELS[status]}</strong>
              <span className="timeline-time">{reached.get(status) ? formatDate(reached.get(status)) : done ? '' : 'Upcoming'}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
