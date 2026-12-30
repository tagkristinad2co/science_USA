import React, { useState, useEffect, useCallback } from 'react';
import { config, isSecureUrl } from './config';
import { SheetPreview, getFaqItems } from './data/content';
import { useFoundingTimer } from './hooks/useFoundingTimer';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { RevisionLibrary } from './components/RevisionLibrary';
import { SoundFamiliar } from './components/SoundFamiliar';
import { WhatInside } from './components/WhatInside';
import { WhyItWorks } from './components/WhyItWorks';
import { WhoItIsFor } from './components/WhoItIsFor';
import { Pricing } from './components/Pricing';
import { HowItWorks } from './components/HowItWorks';
import { Reviews } from './components/Reviews';
import { RefundPromise } from './components/RefundPromise';
import { FAQ } from './components/FAQ';
import { FinalCTA } from './components/FinalCTA';
import { Footer } from './components/Footer';
import { StickyBar } from './components/StickyBar';
import { PreviewModal } from './components/PreviewModal';
import { PolicyModal, PolicyType } from './components/PolicyModal';
import { CheckoutModal } from './components/CheckoutModal';
import { ThankYouPage } from './components/ThankYouPage';
import { Toast } from './components/Toast';
import { initMetaPixel, trackPageView, trackViewContent, trackAddToCart } from './utils/metaPixel';
import { clearOrderAccess } from './utils/orderAccess';
import { calculatePrice, type Pack } from '../shared/pricing';

// Policy Pages
import { TermsPage } from './pages/TermsPage';
import { BookingPolicyPage } from './pages/BookingPolicyPage';
import { PaymentPolicyPage } from './pages/PaymentPolicyPage';
import { SecurityPolicyPage } from './pages/SecurityPolicyPage';

// Admin page
import { AdminPage } from './pages/AdminPage';

type AppRoute =
  | 'home'
  | 'thank-you'
  | 'terms'
  | 'booking-policy'
  | 'payment-policy'
  | 'security-policy'
  | 'admin';

interface RouteState {
  route: AppRoute;
}

function getRouteFromLocation(): RouteState {
  const path = window.location.pathname.replace(/\/+$/, '');

  if (path === '/admin') {
    return { route: 'admin' };
  }

  const hash = window.location.hash.replace('#', '');
  if (path === '/terms' || hash === 'terms') return { route: 'terms' };
  if (path === '/booking-policy' || hash === 'booking-policy') return { route: 'booking-policy' };
  if (path === '/payment-policy' || hash === 'payment-policy') return { route: 'payment-policy' };
  if (path === '/security-policy' || hash === 'security-policy') return { route: 'security-policy' };
  if (path.startsWith('/thank-you') || hash.startsWith('thank-you')) return { route: 'thank-you' };
  return { route: 'home' };
}

export const App: React.FC = () => {
  const countdown = useFoundingTimer();
  const [activeSheet, setActiveSheet] = useState<SheetPreview | null>(null);
  const [activePolicy, setActivePolicy] = useState<PolicyType>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const allowsCards = true;
  useEffect(() => { initMetaPixel(); }, []);

  // View state / Routing
  const [routeState, setRouteState] = useState<RouteState>(getRouteFromLocation);
  const currentRoute = routeState.route;

  // Track PageView on SPA route changes (never twice for same URL)
  useEffect(() => {
    if (currentRoute !== 'thank-you') {
      clearOrderAccess();
      initMetaPixel();
    }
    trackPageView();
  }, [routeState, currentRoute]);

  // Server exposes only product availability, never the private purchase links.
  const [availability, setAvailability] = useState<'checking' | 'available' | 'unavailable' | 'error'>('checking');
  const [availabilityAttempt, setAvailabilityAttempt] = useState(0);
  const ultimateAvailable = availability === 'available';
  const retryAvailability = () => {
    setAvailability('checking');
    setAvailabilityAttempt(attempt => attempt + 1);
  };
  useEffect(() => {
    if (currentRoute !== 'home') return;
    let active = true;
    const controller = new AbortController();
    setAvailability('checking');
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    fetch('/api/payment-methods', { cache: 'no-store', signal: controller.signal })
      .then(res => { if (!res.ok) throw new Error('Availability check failed'); return res.json(); })
      .then(data => {
        if (typeof data.ultimateAvailable !== 'boolean') throw new Error('Invalid availability response');
        if (active) setAvailability(data.ultimateAvailable ? 'available' : 'unavailable');
      })
      .catch(() => { if (active) setAvailability('error'); })
      .finally(() => window.clearTimeout(timeout));
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [currentRoute, availabilityAttempt]);
  // ViewContent reflects the primary offer actually available on this page.
  useEffect(() => {
    if (currentRoute === 'home' && (availability === 'available' || availability === 'unavailable')) {
      const pack = ultimateAvailable ? 'ultimate' : '100';
      trackViewContent(pack, calculatePrice(pack).amountCents / 100);
    }
  }, [currentRoute, availability, ultimateAvailable]);

  // Checkout modal state
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [selectedPack, setSelectedPack] = useState<Pack>('100');
  const [checkoutDisplayPrice, setCheckoutDisplayPrice] = useState<string>('');

  // Dynamic pricing based on founding state
  const currentTier = countdown.isFounding ? config.founding : config.official;
  const price100 = currentTier.price100;
  const price200 = currentTier.price200;
  const upgrade = currentTier.upgrade;


  // Navigation handler
  const handleNavigate = useCallback((path: string) => {
    if (path.startsWith('/#')) {
      const hash = path.replace('/#', '');
      window.history.pushState(null, '', `/#${hash}`);
      setRouteState({ route: 'home' });
      setTimeout(() => {
        const el = document.getElementById(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 100);
      return;
    }

    if (path === '/') {
      window.history.pushState(null, '', '/');
      setRouteState({ route: 'home' });
      window.scrollTo(0, 0);
      return;
    }

    window.history.pushState(null, '', path);
    setRouteState(getRouteFromLocation());
    window.scrollTo(0, 0);
  }, []);

  // Handle routing, redirects, popstate, and hash changes
  useEffect(() => {
    if (window.location.pathname.includes('free-sample')) {
      window.history.replaceState(null, '', '/');
    }

    const handlePopState = () => {
      const nextRouteState = getRouteFromLocation();
      setRouteState(nextRouteState);
      const hash = window.location.hash.replace('#', '');
      if (nextRouteState.route === 'home' && hash && hash !== 'sample' && hash !== 'free-sample') {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('hashchange', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('hashchange', handlePopState);
    };
  }, []);

  // Sync document title and meta description
  useEffect(() => {
    if (currentRoute === 'admin') {
      document.title = 'Owner Admin | Science Made Visual';
      return;
    }
    if (currentRoute === 'thank-you') {
      document.title = 'Thank You | Science Made Visual';
      return;
    }
    if (currentRoute === 'terms') {
      document.title = 'Service Terms and Conditions | Science Made Visual';
      return;
    }
    if (currentRoute === 'booking-policy') {
      document.title = 'Booking Policy | Science Made Visual';
      return;
    }
    if (currentRoute === 'payment-policy') {
      document.title = 'Payment Policy | Science Made Visual';
      return;
    }
    if (currentRoute === 'security-policy') {
      document.title = 'Security Policy | Science Made Visual';
      return;
    }

    document.title = 'Science Made Visual | Ultimate Science Bundle & Illustrated Study Sheets';
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute(
        'content',
        'Seven-subject science revision workbooks for Grades 6–8, plus 200 illustrated science sheets in the Ultimate bundle. Shop digital printable PDF packs.'
      );
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc) {
      ogDesc.setAttribute(
        'content',
        'Seven-subject science revision workbooks for Grades 6–8, plus 200 illustrated science sheets in the Ultimate bundle. Shop digital printable PDF packs.'
      );
    }
  }, [currentRoute]);

  const handleScrollTo = (hash: string) => {
    if (currentRoute !== 'home') {
      handleNavigate(hash ? `/#${hash}` : '/');
      return;
    }

    if (!hash) {
      window.history.replaceState(null, '', '/');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.location.hash = hash;
    setTimeout(() => {
      const el = document.getElementById(hash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }, 100);
  };

  const handleScrollToPricing = () => {
    handleScrollTo('pricing');
  };

  const handleCheckout = (pack: Pack) => {
    if (pack === 'ultimate' && !ultimateAvailable) return;
    const price = calculatePrice(pack);
    trackAddToCart(pack, price.amountCents / 100);
    setSelectedPack(pack);
    setCheckoutDisplayPrice(price.formatted);
    setCheckoutModalOpen(true);
  };

  const handleOpenPolicy = (type: PolicyType) => {
    if (!type) return;

    if (type === 'terms') {
      handleNavigate('/terms');
      return;
    }

    if (type === 'privacy') {
      if (isSecureUrl(config.privacyUrl)) {
        window.open(config.privacyUrl, '_blank', 'noopener,noreferrer');
      } else {
        setActivePolicy('privacy');
      }
      return;
    }

    if (type === 'refund') {
      if (isSecureUrl(config.refundUrl)) {
        window.open(config.refundUrl, '_blank', 'noopener,noreferrer');
      } else {
        setActivePolicy('refund');
      }
      return;
    }

    if (type === 'contact') {
      setActivePolicy('contact');
      return;
    }

    setActivePolicy(type);
  };

  const handleCloseCheckoutModal = useCallback(() => {
    setCheckoutModalOpen(false);
  }, []);

  const handleClosePreviewModal = useCallback(() => {
    setActiveSheet(null);
  }, []);

  const handleClosePolicyModal = useCallback(() => {
    setActivePolicy(null);
  }, []);

  const handleCloseToast = useCallback(() => {
    setToastMessage(null);
  }, []);

  const faqItems = getFaqItems(
    countdown.isFounding,
    countdown.endDateText,
    upgrade,
    price200,
    allowsCards
  );

  return (
    <div>
      {/* Route matching */}
      {currentRoute === 'admin' ? (
        <AdminPage onNavigate={handleNavigate} />
      ) : currentRoute === 'terms' ? (
        <TermsPage onNavigate={handleNavigate} onOpenPolicy={handleOpenPolicy} />
      ) : currentRoute === 'booking-policy' ? (
        <BookingPolicyPage onNavigate={handleNavigate} onOpenPolicy={handleOpenPolicy} />
      ) : currentRoute === 'payment-policy' ? (
        <PaymentPolicyPage
          onNavigate={handleNavigate}
          onOpenPolicy={handleOpenPolicy}
          allowsCards={allowsCards}
        />
      ) : currentRoute === 'security-policy' ? (
        <SecurityPolicyPage onNavigate={handleNavigate} onOpenPolicy={handleOpenPolicy} />
      ) : currentRoute === 'thank-you' ? (
        <>
          <Navbar
            onScrollTo={handleScrollTo}
            countdown={countdown}
            allowsCards={allowsCards}
          />
          <ThankYouPage onBackToHome={() => handleNavigate('/')} />
          <Footer
            onScrollTo={handleScrollTo}
            onOpenPolicy={handleOpenPolicy}
            onNavigate={handleNavigate}
          />
        </>
      ) : (
        <>
          {/* 1. Top bar & Header */}
          <Navbar
            onScrollTo={handleScrollTo}
            countdown={countdown}
            allowsCards={allowsCards}
          />

          <main id="main">
            {/* 2. Hero with Mockup & Offer box */}
            <Hero onScrollToPricing={handleScrollToPricing}
              onCheckout={() => handleCheckout('ultimate')}
              availability={availability} onRetryAvailability={retryAvailability} />
            <RevisionLibrary />
            {/* 3. Sound familiar? */}
            <SoundFamiliar />

            {/* 4. What's inside */}
            <WhatInside
              onSelectSheet={setActiveSheet}
              onScrollToPricing={handleScrollToPricing}
              price100={price100}
            />

            {/* 5. Why it works (navy section) */}
            <WhyItWorks />

            {/* 6. Who it's for */}
            <WhoItIsFor />

            {/* 7. Pricing / offer */}
            <Pricing onCheckout={handleCheckout} availability={availability} onRetryAvailability={retryAvailability} />

            {/* 8. How it works */}
            <HowItWorks allowsCards={allowsCards} />

            {/* 9. Reviews (hidden when config.testimonials is empty) */}
            <Reviews testimonials={config.testimonials} />

            {/* 10. Refund promise */}
            <RefundPromise
              refundSummary={config.refundSummary}
              onOpenRefundPolicy={() => handleOpenPolicy('refund')}
            />

            {/* 11. FAQ */}
            <FAQ items={faqItems} />

            {/* 12. Final CTA (navy) */}
            <FinalCTA
              onScrollToPricing={handleScrollToPricing}
              price100={price100}
              ultimateAvailable={ultimateAvailable}
              countdown={countdown}
              allowsCards={allowsCards}
            />
          </main>

          {/* 13. Footer */}
          <Footer
            onScrollTo={handleScrollTo}
            onOpenPolicy={handleOpenPolicy}
            onNavigate={handleNavigate}
          />

          {/* 14. Mobile sticky bar (below 600px) */}
          <StickyBar
            onScrollToPricing={handleScrollToPricing}
            price100={price100}
            ultimateAvailable={ultimateAvailable}
          />
        </>
      )}

      {/* Modals & Overlays */}
      <PreviewModal
        sheet={activeSheet}
        onClose={handleClosePreviewModal}
        onScrollToPricing={handleScrollToPricing}
      />

      <CheckoutModal
        isOpen={checkoutModalOpen}
        onClose={handleCloseCheckoutModal}
        pack={selectedPack}
        displayPrice={checkoutDisplayPrice}
      />

      <PolicyModal
        type={activePolicy}
        onClose={handleClosePolicyModal}
      />

      <Toast
        message={toastMessage}
        onClose={handleCloseToast}
      />

    </div>
  );
};

export default App;
