import { useState } from 'react';
import { telHref } from '../utils/contact';
import { Link } from 'react-router-dom';
import { catalogApi } from '../api/storefront';
import { useApiQuery } from '../hooks/useApiQuery';
import { useSettings } from '../context/SettingsContext';
import ProductGrid from '../components/product/ProductGrid';
import { CategoryGrid } from '../components/product/CategoryCard';
import SmartLink from '../components/common/SmartLink';
import { CardGridSkeleton, ErrorState } from '../components/common/Feedback';
import { formatMoney } from '../utils/format';
import { BUSINESS } from '../config/business';
import { Icon } from '../components/common/Icon';

function BannerCarousel({ banners }) {
  const [index, setIndex] = useState(0);
  const count = banners.length;
  const current = banners[Math.min(index, count - 1)];
  const go = (delta) => setIndex((i) => (i + delta + count) % count);

  return (
    <section className="banner-hero" aria-roledescription="carousel" aria-label="Featured promotions">
      <div className="banner-slide" aria-roledescription="slide" aria-label={`${index + 1} of ${count}`}>
        <img src={current.imageUrl} alt="" className="banner-image" />
        <div className="hero-overlay" />
        <div className="container hero-content">
          <h1>{current.title}</h1>
          {current.subtitle && <p className="hero-sub">{current.subtitle}</p>}
          {current.linkUrl && (
            <div className="hero-actions">
              <SmartLink href={current.linkUrl} className="btn btn-primary btn-lg">{current.buttonText || 'Shop now'}</SmartLink>
            </div>
          )}
        </div>
      </div>
      {count > 1 && (
        <div className="banner-controls">
          <button type="button" className="banner-arrow" onClick={() => go(-1)} aria-label="Previous banner">‹</button>
          <div className="banner-dots">
            {banners.map((b, i) => (
              <button
                type="button"
                key={b.id}
                className={`banner-dot ${i === index ? 'active' : ''}`}
                onClick={() => setIndex(i)}
                aria-label={`Show banner ${i + 1}: ${b.title}`}
                aria-current={i === index}
              />
            ))}
          </div>
          <button type="button" className="banner-arrow" onClick={() => go(1)} aria-label="Next banner">›</button>
        </div>
      )}
    </section>
  );
}

function FallbackHero() {
  const { store } = useSettings();
  return (
    <section className="hero hero-home">
      <div className="hero-bg"><img src={BUSINESS.images.farm} alt="" fetchPriority="high" /></div>
      <div className="hero-overlay" />
      <div className="container hero-content">
        <p className="eyebrow hero-eyebrow">Farm fresh · {BUSINESS.location}</p>
        <h1>Fresh pork from our farm <span className="hero-accent">to your table.</span></h1>
        <p className="hero-sub">{store.tagline || BUSINESS.tagline}</p>
        <div className="hero-actions">
          <Link to="/products" className="btn btn-primary btn-lg">Shop now <Icon name="arrow" size={18} /></Link>
          <Link to="/about" className="btn btn-outline-light btn-lg">Our story</Link>
        </div>
        <ul className="hero-trust">
          <li><Icon name="leaf" size={18} /> Farm raised</li>
          <li><Icon name="snow" size={18} /> Cold stored</li>
          <li><Icon name="cash" size={18} /> Cash on Delivery</li>
        </ul>
      </div>
    </section>
  );
}

function AboutIntro() {
  const { store } = useSettings();
  return (
    <section className="section" aria-labelledby="home-about-title">
      <div className="container intro-grid">
        <div className="intro-media">
          <img src={BUSINESS.images.farm} alt={`${store.name} farm`} className="intro-img" loading="lazy" />
          <div className="intro-badge"><strong>Farm</strong><span>to your table</span></div>
        </div>
        <div className="intro-copy">
          <p className="eyebrow">About us</p>
          <h2 id="home-about-title">Welcome to {store.name}</h2>
          {BUSINESS.intro.map((p) => <p key={p}>{p}</p>)}
          <p className="muted small">Based in {BUSINESS.location}. Delivering across {BUSINESS.serviceArea}.</p>
          <div className="cta-actions">
            <Link to="/about" className="btn btn-primary">Our story</Link>
            <Link to="/our-farm" className="btn btn-ghost">Visit our farm</Link>
            <Link to="/quality-hygiene" className="btn btn-ghost">Quality &amp; hygiene</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

const HIGHLIGHT_ICONS = ['leaf', 'snow', 'shield', 'truck'];

function Highlights() {
  return (
    <section className="section section-soft" aria-labelledby="home-why-title">
      <div className="container">
        <div className="section-header center">
          <p className="eyebrow">Why choose us</p>
          <h2 id="home-why-title">From our farm, kept cold, delivered fresh</h2>
        </div>
        <div className="features-grid features-grid-4">
          {BUSINESS.highlights.map((h, i) => (
            <div className="feature-card" key={h.title}>
              <span className="feature-icon-wrap"><Icon name={HIGHLIGHT_ICONS[i] || 'leaf'} size={24} /></span>
              <h3>{h.title}</h3>
              <p>{h.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ContactBand() {
  const { store } = useSettings();
  return (
    <section className="section cta-band">
      <div className="container cta-inner">
        <div>
          <p className="eyebrow">Questions or bulk orders?</p>
          <h2>Talk to {store.name}</h2>
          <p className="muted">We are happy to help with cuts, quantities and delivery.</p>
        </div>
        <div className="cta-actions">
          <Link to="/contact" className="btn btn-primary">Contact us</Link>
          {store.phone && <a href={telHref(store.phone)} className="btn btn-ghost">Call {store.phone}</a>}
        </div>
      </div>
    </section>
  );
}

function ProductSection({ eyebrow, title, products, link, soft }) {
  if (!products?.length) return null;
  return (
    <section className={`section ${soft ? 'section-soft' : ''}`}>
      <div className="container">
        <div className="section-header section-header-row">
          <div><p className="eyebrow">{eyebrow}</p><h2>{title}</h2></div>
          <Link to={link} className="btn btn-ghost">View all <Icon name="arrow" size={16} /></Link>
        </div>
        <ProductGrid products={products} />
      </div>
    </section>
  );
}

export default function HomePage() {
  const { data, loading, error, refetch } = useApiQuery(['home'], (o) => catalogApi.home(o), { staleTime: 60 * 1000 });
  const { currencySymbol } = useSettings();

  const { banners = [], categories = [], featuredProducts = [], latestProducts = [], settings } = data || {};
  const shipping = settings?.shipping;
  const tax = settings?.tax;

  return (
    <div className="home">
      {banners.length ? <BannerCarousel banners={banners} /> : <FallbackHero />}

      {(shipping?.freeShippingThreshold || shipping?.defaultCharge || tax?.enabled) && (
        <div className="info-strip">
          <div className="container info-strip-inner">
            <span><Icon name="cash" size={16} /> Cash on Delivery</span>
            {shipping?.freeShippingThreshold
              ? <span>Free shipping on orders of {formatMoney(shipping.freeShippingThreshold, currencySymbol)}+</span>
              : shipping?.defaultCharge && <span>Shipping {formatMoney(shipping.defaultCharge, currencySymbol)}</span>}
            {tax?.enabled && <span>{tax.label} {tax.percentage}% added at checkout</span>}
          </div>
        </div>
      )}

      <AboutIntro />

      {categories.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-header section-header-row">
              <div><p className="eyebrow">Categories</p><h2>Shop by category</h2></div>
              <Link to="/categories" className="btn btn-ghost">All categories</Link>
            </div>
            <CategoryGrid categories={categories.slice(0, 8)} />
          </div>
        </section>
      )}

      {error && (
        <section className="section"><div className="container"><ErrorState error={error} onRetry={refetch} /></div></section>
      )}
      {loading && !data && (
        <section className="section"><div className="container"><CardGridSkeleton count={4} /></div></section>
      )}

      <ProductSection eyebrow="Featured" title="Featured products" products={featuredProducts} link="/products?featured=true" soft />
      <ProductSection eyebrow="New arrivals" title="Latest products" products={latestProducts} link="/products" />

      <Highlights />

      {data && !featuredProducts.length && !latestProducts.length && (
        <section className="section"><div className="container">
          <div className="empty-state"><h3>Products coming soon</h3><p>Our fresh pork range will be listed here shortly. Contact us to order in the meantime.</p></div>
        </div></section>
      )}

      <ContactBand />
    </div>
  );
}
