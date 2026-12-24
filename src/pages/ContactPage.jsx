import { Link } from 'react-router-dom';
import { useSettings } from '../context/SettingsContext';
import { useSeo } from '../hooks/useCommon';
import { usePageContent } from '../hooks/usePageContent';
import Markdown from '../components/common/Markdown';
import { Skeleton } from '../components/common/Feedback';
import { BUSINESS } from '../config/business';
import { isSafeUrl } from '../utils/validation';
import { mapsHref, SOCIAL_LABELS, telHref, whatsappHref } from '../utils/contact';

function ContactCard({ title, children }) {
  return (
    <div className="contact-card">
      <div>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}

function DefaultHelp() {
  return (
    <>
      <h2 className="h3">How we can help</h2>
      <ul>
        <li><strong>Ordering:</strong> browse our <Link to="/products">products</Link>, add them to your cart and check out. You pay with Cash on Delivery.</li>
        <li><strong>Your orders:</strong> sign in and open <Link to="/account/orders">My orders</Link> to see the status of an order or cancel it while it is still pending.</li>
        <li><strong>Bulk and event orders:</strong> planning a party, festival or restaurant order? Contact us and we will arrange the quantity and delivery.</li>
        <li><strong>Delivery:</strong> we deliver across {BUSINESS.serviceArea}. Delivery charges are shown at checkout.</li>
      </ul>
    </>
  );
}

/** Contact Us: store contact details from settings, plus the admin's Contact content when written. */
export default function ContactPage() {
  const { store, settings } = useSettings();
  const { content, loading, data } = usePageContent('contactUs');
  useSeo({ title: 'Contact Us', siteName: store.name, description: `Contact ${store.name} in ${BUSINESS.location}.` });

  const whatsapp = BUSINESS.whatsapp || null;
  const address = store.address || BUSINESS.location;
  const socials = Object.entries(settings.social || {}).filter(([key, url]) => SOCIAL_LABELS[key] && url && isSafeUrl(url));
  const hasDirectContact = Boolean(store.phone || store.email || whatsapp);

  return (
    <div>
      <section className="page-hero">
        <div className="page-hero-bg"><img src={BUSINESS.images.delivery} alt="" /><div className="page-hero-overlay" /></div>
        <div className="container page-hero-content">
          <nav className="breadcrumb breadcrumb-light" aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Contact Us</span></nav>
          <p className="eyebrow">Contact us</p>
          <h1>Get in touch</h1>
          <p>Questions about our pork, an order or delivery? The {store.name} team is here to help.</p>
        </div>
      </section>

      <section className="section">
        <div className="container contact-layout">
          <div>
            <div className="contact-cards">
              {store.phone && (
                <ContactCard title="Phone"><a href={telHref(store.phone)}>{store.phone}</a></ContactCard>
              )}
              {whatsapp && (
                <ContactCard title="WhatsApp">
                  <a href={whatsappHref(whatsapp)} target="_blank" rel="noopener noreferrer">{whatsapp}</a>
                </ContactCard>
              )}
              {store.email && (
                <ContactCard title="Email"><a href={`mailto:${store.email}`}>{store.email}</a></ContactCard>
              )}
              <ContactCard title="Address">
                <p className="pre-line">{address}</p>
                <a href={mapsHref(address)} target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>
              </ContactCard>
              {BUSINESS.hours && <ContactCard title="Opening hours"><p>{BUSINESS.hours}</p></ContactCard>}
              <ContactCard title="Delivery area"><p>{BUSINESS.serviceArea}</p></ContactCard>
            </div>

            {!hasDirectContact && (
              <p className="muted small">Our phone number and email will be listed here soon.</p>
            )}

            {socials.length > 0 && (
              <div className="contact-socials">
                <h2 className="h3">Follow us</h2>
                <div className="footer-socials">
                  {socials.map(([key, url]) => (
                    <a key={key} href={url} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">{SOCIAL_LABELS[key]}</a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="info-card">
            {loading && !data ? (
              <><Skeleton /><Skeleton /><Skeleton width="70%" /></>
            ) : content ? (
              <Markdown source={content} />
            ) : (
              <DefaultHelp />
            )}
            <div className="cta-actions contact-actions">
              {store.phone && <a href={telHref(store.phone)} className="btn btn-primary">Call us</a>}
              {store.email && <a href={`mailto:${store.email}`} className="btn btn-ghost">Email us</a>}
              <Link to="/products" className="btn btn-ghost">Browse products</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
