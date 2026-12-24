import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { BUSINESS } from '../../config/business';
import { telHref } from '../../utils/contact';
import { Icon } from '../common/Icon';

const navItems = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Shop' },
  { to: '/categories', label: 'Categories' },
  { to: '/our-farm', label: 'Our Farm' },
  { to: '/about', label: 'About Us' },
  { to: '/contact', label: 'Contact' },
];

export function StoreBrand({ light = false }) {
  const { store } = useSettings();
  if (store.logoUrl) {
    return <img src={store.logoUrl} alt={store.name} className={`brand-logo ${light ? 'brand-logo-light' : ''}`} />;
  }
  return (
    <span className="brand-text">
      <span className="brand-mark-round" aria-hidden="true">{store.name.charAt(0)}</span>
      <span className="brand-name">{store.name}</span>
    </span>
  );
}

function SearchForm({ id, onDone }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const onSubmit = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setQuery('');
    onDone?.();
  };
  return (
    <form className="header-search" role="search" onSubmit={onSubmit}>
      <Icon name="search" size={18} className="header-search-icon" />
      <input
        id={id}
        className="field-input"
        type="search"
        placeholder="Search fresh pork, cuts…"
        aria-label="Search products"
        value={query}
        maxLength={100}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
}

function AnnouncementBar() {
  const { store, settings, currencySymbol } = useSettings();
  const threshold = settings.shipping?.freeShippingThreshold;
  return (
    <div className="announce-bar">
      <div className="container announce-inner">
        <span><Icon name="truck" size={15} /> Delivery across {BUSINESS.serviceArea}</span>
        <span className="announce-hide-sm"><Icon name="cash" size={15} /> Cash on Delivery</span>
        {threshold && <span className="announce-hide-sm">Free delivery over {currencySymbol} {Number(threshold).toLocaleString('en-IN')}</span>}
        {store.phone && <a href={telHref(store.phone)} className="announce-phone"><Icon name="phone" size={15} /> {store.phone}</a>}
      </div>
    </div>
  );
}

export default function Header() {
  const { count } = useCart();
  const { customer, isAuthed } = useAuth();
  const { store } = useSettings();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the drawer on navigation.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }

  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Lock page scroll and close with Escape while the drawer is open.
  useEffect(() => {
    if (!open) return undefined;
    document.body.classList.add('drawer-open');
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.classList.remove('drawer-open');
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const firstName = customer?.fullName?.split(' ')[0];

  return (
    <>
      <AnnouncementBar />
      <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
        <div className="container header-inner">
          <button type="button" className="mobile-toggle" aria-label="Open menu" aria-expanded={open} aria-controls="mobile-drawer" onClick={() => setOpen(true)}>
            <Icon name="menu" size={24} />
          </button>

          <Link to="/" className="brand" aria-label={`${store.name} home`}>
            <StoreBrand />
          </Link>

          <nav className="nav" aria-label="Main">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'active' : '')}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="header-actions">
            <div className="header-search-desktop"><SearchForm id="header-search" /></div>
            <Link to={isAuthed ? '/account' : '/login'} className="icon-btn icon-btn-account" aria-label={isAuthed ? 'My account' : 'Log in'}>
              <Icon name="user" size={22} />
              <span className="icon-btn-label">{isAuthed ? `Hi, ${firstName}` : 'Log in'}</span>
            </Link>
            <Link to="/cart" className="icon-btn cart-link" aria-label={`Cart, ${count} item${count === 1 ? '' : 's'}`}>
              <Icon name="bag" size={22} />
              {count > 0 && <span className="cart-badge">{count > 99 ? '99+' : count}</span>}
            </Link>
          </div>
        </div>
      </header>

      <div className={`drawer-backdrop ${open ? 'is-open' : ''}`} onClick={() => setOpen(false)} aria-hidden="true" />
      <aside id="mobile-drawer" className={`mobile-drawer ${open ? 'is-open' : ''}`} aria-label="Menu" aria-hidden={!open} inert={!open}>
        <div className="drawer-head">
          <StoreBrand />
          <button type="button" className="icon-btn" aria-label="Close menu" onClick={() => setOpen(false)}><Icon name="close" size={22} /></button>
        </div>
        <SearchForm id="drawer-search" onDone={() => setOpen(false)} />
        <nav className="drawer-nav" aria-label="Mobile">
          {navItems.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {item.label}<Icon name="chevron" size={18} />
            </NavLink>
          ))}
          <NavLink to="/quality-hygiene">Quality &amp; Hygiene<Icon name="chevron" size={18} /></NavLink>
        </nav>
        <div className="drawer-foot">
          {isAuthed ? (
            <Link to="/account" className="btn btn-primary btn-block">My account</Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-primary btn-block">Log in</Link>
              <Link to="/register" className="btn btn-ghost btn-block">Create account</Link>
            </>
          )}
          {store.phone && <a href={telHref(store.phone)} className="drawer-phone"><Icon name="phone" size={16} /> {store.phone}</a>}
        </div>
      </aside>
    </>
  );
}

/** Bottom tab bar shown on phones. */
export function MobileTabBar() {
  const { count } = useCart();
  const { isAuthed } = useAuth();
  const tabs = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/products', label: 'Shop', icon: 'grid' },
    { to: '/categories', label: 'Categories', icon: 'tag' },
    { to: '/cart', label: 'Cart', icon: 'bag', badge: count },
    { to: isAuthed ? '/account' : '/login', label: isAuthed ? 'Account' : 'Log in', icon: 'user' },
  ];
  return (
    <nav className="tab-bar" aria-label="Quick navigation">
      {tabs.map((t) => (
        <NavLink key={t.label} to={t.to} end={t.end} className={({ isActive }) => `tab-item ${isActive ? 'active' : ''}`}>
          <span className="tab-icon">
            <Icon name={t.icon} size={22} />
            {t.badge > 0 && <span className="cart-badge">{t.badge > 99 ? '99+' : t.badge}</span>}
          </span>
          <span className="tab-label">{t.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
