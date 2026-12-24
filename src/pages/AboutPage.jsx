import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useCommon';
import { usePageContent } from '../hooks/usePageContent';
import Markdown from '../components/common/Markdown';
import { Skeleton } from '../components/common/Feedback';
import { BUSINESS } from '../config/business';

/** About Us: the admin's About content when written, otherwise the built-in story. */
export default function AboutPage() {
  const { store } = useSettings();
  const { content, loading, data } = usePageContent('aboutUs');
  useSeo({ title: 'About Us', siteName: store.name, description: BUSINESS.intro[0] });

  return (
    <div>
      <section className="page-hero">
        <div className="page-hero-bg"><img src={BUSINESS.images.farm} alt="" /><div className="page-hero-overlay" /></div>
        <div className="container page-hero-content">
          <nav className="breadcrumb breadcrumb-light" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>About Us</span></nav>
          <p className="eyebrow">About us</p>
          <h1>{store.name}</h1>
          <p>{store.tagline || BUSINESS.tagline}</p>
        </div>
      </section>

      <section className="section">
        <div className="container intro-grid">
          <div className="intro-copy">
            <p className="eyebrow">Our story</p>
            <h2>From our farm to your table</h2>
            {loading && !data ? (
              <><Skeleton /><Skeleton /><Skeleton width="70%" /></>
            ) : content ? (
              <div className="prose"><Markdown source={content} /></div>
            ) : (
              BUSINESS.story.map((p) => <p key={p}>{p}</p>)
            )}
          </div>
          <div className="about-facts">
            <div className="info-card">
              <h3>At a glance</h3>
              <dl className="fact-list">
                <div><dt>Business</dt><dd>Pig farm and cold store</dd></div>
                <div><dt>Based in</dt><dd>{store.address || BUSINESS.location}</dd></div>
                <div><dt>Delivery</dt><dd>Across {BUSINESS.serviceArea}</dd></div>
                <div><dt>Payment</dt><dd>Cash on Delivery</dd></div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <section className="section owner-section" aria-labelledby="owner-title">
        <div className="container owner-grid">
          <figure className="owner-photo">
            <img src={BUSINESS.owner.photo} alt={`${BUSINESS.owner.name}, ${BUSINESS.owner.role}`} loading="lazy" width="480" height="600" />
          </figure>
          <div className="owner-copy">
            <p className="eyebrow">A word from the owner</p>
            <h2 id="owner-title" className="visually-hidden">Message from {BUSINESS.owner.name}</h2>
            <blockquote className="owner-quote">
              <p>“{BUSINESS.owner.quote}”</p>
            </blockquote>
            {BUSINESS.owner.message.map((p) => <p key={p} className="owner-message">{p}</p>)}
            <p className="owner-sign">
              <strong>{BUSINESS.owner.name}</strong>
              <span>{BUSINESS.owner.role}, {store.name}</span>
            </p>
          </div>
        </div>
      </section>

      <section className="section section-soft" aria-labelledby="values-title">
        <div className="container">
          <div className="section-header center">
            <p className="eyebrow">What we stand for</p>
            <h2 id="values-title">Our values</h2>
          </div>
          <div className="values-grid">
            {BUSINESS.values.map((v) => (
              <div className="value-card" key={v.title}>
                <h3>{v.title}</h3>
                <p>{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section" aria-labelledby="learn-title">
        <div className="container">
          <div className="section-header center">
            <p className="eyebrow">Learn more</p>
            <h2 id="learn-title">See how we work</h2>
          </div>
          <div className="content-grid">
            <Link to="/our-farm" className="info-card link-card">
              <h3>Our farm →</h3>
              <p>How we raise, feed and look after our pigs, step by step.</p>
            </Link>
            <Link to="/quality-hygiene" className="info-card link-card">
              <h3>Quality &amp; hygiene →</h3>
              <p>Clean processing, cold storage and careful packaging.</p>
            </Link>
          </div>
        </div>
      </section>

      <section className="section cta-band">
        <div className="container cta-inner">
          <div>
            <p className="eyebrow">Ready to order?</p>
            <h2>Fresh pork, delivered across {BUSINESS.serviceArea}.</h2>
          </div>
          <div className="cta-actions">
            <Link to="/products" className="btn btn-primary">Shop now</Link>
            <Link to="/contact" className="btn btn-ghost">Contact us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
