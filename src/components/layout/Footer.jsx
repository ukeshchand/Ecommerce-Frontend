import { Link } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
import { useCategories } from '../../hooks/useCatalog';
import { isSafeUrl } from '../../utils/validation';
import { formatMoney } from '../../utils/format';
import { StoreBrand } from './Header';
import { SOCIAL_LABELS, telHref } from '../../utils/contact';

export default function Footer() {
  const { store, settings, currencySymbol } = useSettings();
  const { data: categories } = useCategories();
  const socials = Object.entries(settings.social || {}).filter(([key, url]) => SOCIAL_LABELS[key] && url && isSafeUrl(url));
  const threshold = settings.shipping?.freeShippingThreshold;

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo"><StoreBrand light /></div>
          {store.tagline && <p className="footer-tagline">{store.tagline}</p>}
          {threshold && <p className="footer-tagline">Free shipping on orders of {formatMoney(threshold, currencySymbol)} or more.</p>}
          {socials.length > 0 && (
            <div className="footer-socials">
              {socials.map(([key, url]) => (
                <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="social-btn social-btn-text">{SOCIAL_LABELS[key]}</a>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="footer-title">Shop</h2>
          <ul className="footer-links">
            <li><Link to="/products">All products</Link></li>
            <li><Link to="/products?featured=true">Featured</Link></li>
            {(categories || []).slice(0, 6).map((c) => <li key={c.id}><Link to={`/categories/${c.slug}`}>{c.name}</Link></li>)}
          </ul>
        </div>

        <div>
          <h2 className="footer-title">Information</h2>
          <ul className="footer-links">
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
            <li><Link to="/terms">Terms and Conditions</Link></li>
            <li><Link to="/account/orders">Track my orders</Link></li>
            <li><Link to="/admin/login">Admin login</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="footer-title">Contact</h2>
          <ul className="footer-contact">
            {store.address && <li><span className="fc-label">Address</span>{store.address}</li>}
            {store.phone && <li><span className="fc-label">Phone</span><a href={telHref(store.phone)}>{store.phone}</a></li>}
            {store.email && <li><span className="fc-label">Email</span><a href={`mailto:${store.email}`}>{store.email}</a></li>}
            {!store.address && !store.phone && !store.email && <li><Link to="/contact">Get in touch</Link></li>}
          </ul>
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} {store.name}. All rights reserved.</p>
        <div className="footer-bottom-links">
          <span>Prices in {settings.store?.currency?.code || 'NPR'} ({currencySymbol})</span>
          <span className="dot">·</span>
          <span>Cash on Delivery</span>
        </div>
      </div>
      <div className="container footer-credit">Developed by Nextera Technology</div>
    </footer>
  );
}
