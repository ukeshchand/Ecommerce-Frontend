import { Link } from 'react-router-dom';

export default function EmptyState({ title = 'Nothing here yet', message, actionLabel, actionTo, onAction }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {message && <p>{message}</p>}
      {actionTo && actionLabel && <Link className="btn btn-primary" to={actionTo}>{actionLabel}</Link>}
      {onAction && actionLabel && <button className="btn btn-primary" onClick={onAction}>{actionLabel}</button>}
    </div>
  );
}

