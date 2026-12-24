import { Suspense, useEffect } from 'react';
import { telHref } from '../utils/contact';
import { Outlet, ScrollRestoration } from 'react-router-dom';
import Header, { MobileTabBar } from '../components/layout/Header';
import Footer from '../components/layout/Footer';
import Loader from '../components/common/Loader';
import { SettingsProvider, useSettings } from '../context/SettingsContext';
import { AuthProvider } from '../context/AuthContext';
import { CartProvider } from '../context/CartContext';

/** Default <title>/<meta description> from GET /settings (pages override with useSeo). */
function DefaultSeo() {
  const { settings, store } = useSettings();
  useEffect(() => {
    document.title = settings.seo?.metaTitle || store.name;
    const description = settings.seo?.metaDescription || store.tagline;
    if (description) document.querySelector('meta[name="description"]')?.setAttribute('content', description);
  }, [settings.seo, store.name, store.tagline]);
  return null;
}

function FloatingContact() {
  const { store } = useSettings();
  if (!store.phone) return null;
  return (
    <div className="floating-contact">
      <a className="float-btn float-phone" href={telHref(store.phone)} aria-label={`Call ${store.name}`} title="Call us">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1A19.5 19.5 0 0 1 5.2 12.8 19.8 19.8 0 0 1 2.1 4.1 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.7.7 2.5a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6.1 6.1l1.6-1.3a2 2 0 0 1 2.1-.4c.8.3 1.6.6 2.5.7A2 2 0 0 1 22 17Z" /></svg>
      </a>
    </div>
  );
}

export default function MainLayout() {
  return (
    <SettingsProvider>
      <AuthProvider>
        <CartProvider>
          <DefaultSeo />
          <div className="app-shell">
            <a href="#main" className="skip-link">Skip to content</a>
            <Header />
            <main id="main" className="main-content">
              <Suspense fallback={<Loader />}>
                <Outlet />
              </Suspense>
            </main>
            <Footer />
            <FloatingContact />
            <MobileTabBar />
          </div>
          <ScrollRestoration />
        </CartProvider>
      </AuthProvider>
    </SettingsProvider>
  );
}
