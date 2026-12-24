import { Suspense } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Loader from '../../components/common/Loader';

const links = [
  { to: '/account', label: 'Profile', end: true },
  { to: '/account/orders', label: 'My orders' },
  { to: '/account/addresses', label: 'Addresses' },
  { to: '/account/security', label: 'Password' },
];

export default function AccountLayout() {
  const { customer, logout } = useAuth();
  const navigate = useNavigate();

  const onLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="page">
      <div className="container">
        <div className="page-header">
          <div><p className="eyebrow">My account</p><h1>Hello, {customer?.fullName?.split(' ')[0]}</h1></div>
        </div>
        <div className="account-layout">
          <nav className="account-nav" aria-label="Account">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => (isActive ? 'active' : '')}>{l.label}</NavLink>
            ))}
            <button type="button" onClick={onLogout}>Log out</button>
            <p className="account-nav-note">Logging out signs you out on every device.</p>
          </nav>
          <div>
            <Suspense fallback={<Loader />}><Outlet /></Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}
