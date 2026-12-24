import { Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAdminAuth } from '../context/AdminAuthContext';
import AdminRoute from '../components/common/AdminRoute';
import Loader from '../components/common/Loader';

const links = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/customers', label: 'Customers' },
  { to: '/admin/banners', label: 'Banners' },
  { to: '/admin/settings', label: 'Store settings' },
  { to: '/admin/profile', label: 'Admin profile' },
];

function Shell() {
  const { admin, logout } = useAdminAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  const onLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="admin-shell">
      <a href="#admin-main" className="skip-link">Skip to content</a>
      <aside className={`admin-sidebar ${open ? 'open' : ''}`} aria-label="Admin navigation">
        <div className="admin-brand">
          <span className="brand-mark" aria-hidden="true">A</span>
          <div>
            <div className="admin-brand-name">Admin panel</div>
            <div className="admin-brand-sub">Store management</div>
          </div>
        </div>
        <nav className="admin-nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-sidebar-foot">
          <button type="button" className="btn btn-ghost btn-sm admin-logout" onClick={onLogout}>Log out</button>
          <a href="/" className="admin-back-link" target="_blank" rel="noopener noreferrer">View store ↗</a>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <button type="button" className="admin-menu-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-label="Toggle navigation">☰</button>
          <div className="admin-topbar-user">
            <span className="admin-user-name">{admin?.name}</span>
            <span className="admin-user-role">{admin?.email}</span>
          </div>
        </header>
        <main id="admin-main">
          <Suspense fallback={<Loader />}><Outlet /></Suspense>
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return <AdminRoute><Shell /></AdminRoute>;
}
