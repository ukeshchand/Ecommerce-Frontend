import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/AdminAuthContext';
import Loader from './Loader';

/** Admin-only routes: requires a valid admin token (never the customer token). */
export default function AdminRoute({ children }) {
  const { isAuthed, loading, status } = useAdminAuth();
  const location = useLocation();
  if (loading) return <Loader message="Checking admin access…" />;
  if (status === 'error') {
    return (
      <div className="auth-page"><div className="empty-state">
        <h3>Cannot reach the server</h3>
        <p>The admin panel needs the API to verify your session.</p>
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Try again</button>
      </div></div>
    );
  }
  if (!isAuthed) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  return children;
}
