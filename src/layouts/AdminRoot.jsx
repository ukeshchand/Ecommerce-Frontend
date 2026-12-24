import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { AdminAuthProvider } from '../context/AdminAuthContext';
import Loader from '../components/common/Loader';

/** Everything under /admin: admin session only, no customer providers. */
export default function AdminRoot() {
  useEffect(() => {
    const prev = document.title;
    document.title = 'Admin';
    // Keep the admin panel out of search engines.
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    return () => { document.title = prev; robots.remove(); };
  }, []);

  return (
    <AdminAuthProvider>
      <Suspense fallback={<Loader />}>
        <Outlet />
      </Suspense>
    </AdminAuthProvider>
  );
}
