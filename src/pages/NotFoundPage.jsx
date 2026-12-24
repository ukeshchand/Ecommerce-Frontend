import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="page">
      <div className="container">
        <div className="empty-state">
          <p className="eyebrow">404</p>
          <h1 style={{ marginBottom: 10 }}>Page not found</h1>
          <p>The page you’re looking for doesn’t exist or has been moved.</p>
          <Link to="/" className="btn btn-primary">Go home</Link>
        </div>
      </div>
    </div>
  );
}

