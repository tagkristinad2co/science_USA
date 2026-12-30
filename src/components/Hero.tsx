import React from 'react';
import { calculatePrice, YEAR_END_END_TEXT } from '../../shared/pricing';
import { config } from '../config';
interface HeroProps {
  onScrollToPricing: () => void;
  onCheckout: () => void;
  availability: 'checking' | 'available' | 'unavailable' | 'error';
  onRetryAvailability: () => void;
}
export const Hero: React.FC<HeroProps> = ({ onScrollToPricing, onCheckout, availability, onRetryAvailability }) => {
  const quote = calculatePrice('ultimate');
  const price = quote.formatted;
  return (
    <section className="section ultimate-hero">
      <div className="hero-container">
        <div className="hero-grid ultimate-hero-grid">
          <div>
            <div className="eyebrow">Grades 6–8 • Digital PDF bundle</div>
            <h1>Science revision, made visual.</h1>
            <p className="ultimate-subtitle">The Ultimate Science Bundle: seven revision workbooks plus 200 illustrated science sheets.</p>
            <p className="lead">Review a topic, practice what you know, check the separate answer key, and plan the next study session.</p>
            <div className="ultimate-mini-stats" aria-label="Bundle contents">
              <div><strong>7</strong><span>Subjects</span></div>
              <div><strong>70</strong><span>Topic units</span></div>
              <div><strong>560</strong><span>Revision pages</span></div>
            </div>
            {quote.isYearEndOffer && <div className="year-end-badge">YEAR-END LAUNCH OFFER · 30% LESS</div>}
            <div className="ultimate-hero-price"><strong>{price}</strong><span>USD · One-time payment</span></div>
            {quote.isYearEndOffer && <p className="year-end-detail">30% below the price of $59.99 from January 1. Offer ends {YEAR_END_END_TEXT}.</p>}
            <p className="ultimate-inclusions">Includes 70 parent answer-key pages, master index and printable study planner, plus the 200-sheet collection.</p>
            <div className="ultimate-hero-actions">
              <button type="button" className="btn-lime" aria-busy={availability === 'checking'}
                disabled={availability === 'checking'}
                onClick={availability === 'available' ? onCheckout : availability === 'error' ? onRetryAvailability : onScrollToPricing}>
                {availability === 'available' ? 'GET THE ULTIMATE BUNDLE →' : availability === 'checking' ? 'CHECKING SECURE CHECKOUT…' : availability === 'error' ? 'TRY AGAIN →' : 'EXPLORE THE PACKS →'}
              </button>
              <a className="btn btn-outline ultimate-secondary" href="#pricing">Sheet packs from {calculatePrice('100').formatted} →</a>
            </div>
            {availability === 'checking' && <p className="availability-note" role="status">Checking the bundle’s secure checkout…</p>}
            {availability === 'error' && <p className="availability-note" role="status">We couldn't check the bundle just now. Try again, or choose a sheet pack below.</p>}
            {availability === 'unavailable' && <p className="availability-note">Ultimate purchase is unavailable at the moment. The 100- and 200-sheet packs remain available.</p>}
            <div className="offer-trust ultimate-trust">
              <span>Printable PDFs</span><span>🔒 Stripe checkout</span><span>{config.onlinePaymentLabel}</span><span>No subscription</span>
            </div>
          </div>
          <div className="ultimate-hero-art">
            <img src="/assets/revision-hero.png" alt="Actual Science Made Visual biology and Earth science workbook covers and an illustrated space science revision page" width="1200" height="628" fetchPriority="high" />
            <div className="ultimate-art-caption"><span>Real workbook previews</span><span>Grades 6–8</span></div>
            <div className="ultimate-original-sheets">
              <div className="ultimate-sheet-stack" aria-hidden="true">
                <img src="/assets/page-22.webp" alt="" width="70" height="90" />
                <img src="/assets/page-30.webp" alt="" width="70" height="90" />
              </div>
              <div><strong>Plus 200 illustrated science sheets</strong><p>Original visual reference collection included in the Ultimate bundle.</p></div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
