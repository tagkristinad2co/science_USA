import React from 'react';
import { CountdownState } from '../hooks/useFoundingTimer';
import { config } from '../config';

interface HeroProps {
  onScrollToPricing: () => void;
  onPreviewImage: (image: string, title: string, alt: string) => void;
  price100: string;
  perSheet100: string;
  futurePrice100: string;
  countdown: CountdownState;
  allowsCards?: boolean;
}

export const Hero: React.FC<HeroProps> = ({
  onScrollToPricing,
  onPreviewImage,
  price100: _price100,
  perSheet100: _perSheet100,
  futurePrice100: _futurePrice100,
  countdown: _countdown,
  allowsCards: _allowsCards = false,
}) => {
  return (
    <section className="section" style={{ paddingTop: '32px', paddingBottom: '56px' }}>
      <div className="hero-container">
        <div className="hero-grid">
          {/* Left Column: Text, Subheadline, Bullets, CTAs */}
          <div>
            <div className="eyebrow" style={{ marginBottom: '14px' }}>
              Visual Science Study Sheets
            </div>
            <h1>
              100 Illustrated Science Study Sheets for Just $12.99
            </h1>
            <p
              className="lead"
              style={{ margin: '0 0 24px', fontSize: '18px', color: '#5a667f', lineHeight: 1.6 }}
            >
              Help your child understand science with colorful diagrams, clear explanations and
              easy-to-review visual study sheets.
            </p>

            {/* Immediate before scroll display points */}
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 28px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                textAlign: 'left',
              }}
            >
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: 800, color: 'var(--navy)' }}>
                <span style={{ color: '#30a27a', fontSize: '18px' }}>✓</span> $12.99 USD – One-Time Payment
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: 800, color: 'var(--navy)' }}>
                <span style={{ color: '#30a27a', fontSize: '18px' }}>✓</span> 100 Printable PDF Study Sheets
              </li>
              <li style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '15px', fontWeight: 800, color: 'var(--navy)' }}>
                <span style={{ color: '#30a27a', fontSize: '18px' }}>✓</span> No Subscription
              </li>
            </ul>

            {/* CTAs */}
            <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="btn-lime"
                onClick={onScrollToPricing}
                style={{ flex: 1, minWidth: '260px', fontSize: '15px', padding: '16px 24px' }}
              >
                GET MY 100 SCIENCE SHEETS – $12.99 →
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  const el = document.getElementById('gallery');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                  else onScrollToPricing();
                }}
                style={{ padding: '15px 22px', borderRadius: '12px', fontWeight: 700 }}
              >
                VIEW SAMPLE PAGES
              </button>
            </div>

            <div className="offer-trust" style={{ justifyContent: 'flex-start', marginTop: '18px' }}>
              <span>📦 Digital PDF Pack</span>
              <span>🔒 Secure checkout by Stripe</span>
              <span>💳 {config.onlinePaymentLabel}</span>
            </div>
          </div>

          {/* Right Column: Prominent Study Sheet Previews */}
          <div className="mockup-container" style={{ margin: '0 auto', maxWidth: '420px', width: '100%' }}>
            <div className="mockup-glow" />
            <div
              className="mockup-sheet one"
              style={{ cursor: 'pointer' }}
              onClick={() =>
                onPreviewImage(
                  '/assets/page-30.webp',
                  'Sound Waves',
                  'Sound waves science study sheet'
                )
              }
              title="Click to preview sheet"
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="protected-preview" style={{ width: '100%', height: '100%', position: 'relative' }}>
                <div className="watermark-overlay" aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />
                <img
                  src="/assets/page-30.webp"
                  alt="Sound waves sheet"
                  loading="eager"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>
            </div>
            <div
              className="mockup-sheet two"
              style={{ cursor: 'pointer' }}
              onClick={() =>
                onPreviewImage(
                  '/assets/page-42.webp',
                  'Periodic Table',
                  'Periodic table science study sheet'
                )
              }
              title="Click to preview sheet"
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="protected-preview" style={{ width: '100%', height: '100%', position: 'relative' }}>
                <div className="watermark-overlay" aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />
                <img
                  src="/assets/page-42.webp"
                  alt="Periodic table sheet"
                  loading="eager"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>
            </div>
            <div
              className="mockup-sheet three"
              style={{ cursor: 'pointer' }}
              onClick={() =>
                onPreviewImage(
                  '/assets/page-22.webp',
                  'Human Heart',
                  'Human heart science study sheet'
                )
              }
              title="Click to preview sheet"
              onContextMenu={(e) => e.preventDefault()}
            >
              <div className="mockup-ribbon">100 SHEETS</div>
              <div className="protected-preview" style={{ width: '100%', height: '100%', position: 'relative' }}>
                <div className="watermark-overlay" aria-hidden="true" onContextMenu={(e) => e.preventDefault()} />
                <img
                  src="/assets/page-22.webp"
                  alt="Human heart sheet"
                  loading="eager"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
