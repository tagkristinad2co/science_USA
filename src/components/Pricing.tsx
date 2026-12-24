import React from 'react';
import { CountdownState } from '../hooks/useFoundingTimer';
import { trackAddToCart } from '../utils/metaPixel';

interface PricingProps {
  onCheckout: (pack: '100' | '200') => void;
  price100: string;
  price200: string;
  upgrade: string;
  futurePrice100: string;
  futurePrice200: string;
  perSheet100: string;
  perSheet200: string;
  countdown: CountdownState;
  allowsCards?: boolean;
}

export const Pricing: React.FC<PricingProps> = ({
  onCheckout,
  price100,
  price200,
  upgrade: _upgrade,
  futurePrice100: _futurePrice100,
  futurePrice200: _futurePrice200,
  perSheet100,
  perSheet200,
  countdown: _countdown,
  allowsCards: _allowsCards = false,
}) => {
  const handleSelectPack = (pack: '100' | '200') => {
    if (pack === '200') {
      trackAddToCart('200', 19.99);
    } else {
      trackAddToCart('100', 12.99);
    }
    onCheckout(pack);
  };

  return (
    <section className="section" id="pricing" style={{ background: '#f7f9ff' }}>
      <div className="shell" style={{ maxWidth: '960px', margin: '0 auto', textAlign: 'center' }}>
        <h2>Choose your pack</h2>
        <p className="lead" style={{ margin: '0 auto 36px', maxWidth: '640px', fontSize: '17px', color: '#5a667f' }}>
          Select the study sheet collection that fits your student. One-time payment, digital PDF pack, no subscription.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            alignItems: 'stretch',
          }}
        >
          {/* STANDARD PACK */}
          <div
            style={{
              background: '#fff',
              border: '2px solid #dbe3ec',
              borderRadius: '24px',
              padding: '36px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 10px 30px rgba(20,35,77,.06)',
              textAlign: 'left',
              position: 'relative',
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-block',
                  background: '#f0f3f8',
                  color: 'var(--navy)',
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '6px 14px',
                  borderRadius: '100px',
                  textTransform: 'uppercase',
                  marginBottom: '16px',
                  letterSpacing: '0.04em',
                }}
              >
                Standard Pack
              </div>
              <h3 style={{ fontSize: '22px', marginBottom: '8px', color: 'var(--navy)', fontWeight: 900 }}>
                100 Illustrated Science Sheets
              </h3>
              <div style={{ fontSize: '48px', fontWeight: 950, color: 'var(--navy)', margin: '14px 0 6px', letterSpacing: '-0.03em' }}>
                {price100} <span style={{ fontSize: '14px', fontWeight: 600, color: '#65728d' }}>USD</span>
              </div>
              <div style={{ fontSize: '13px', color: '#65728d', marginBottom: '20px' }}>
                One-time payment · {perSheet100}
              </div>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> 100 printable PDF science study sheets
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Biology, chemistry, physics & Earth science
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Print at home or view on any screen
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Digital PDF pack delivered after payment confirmation
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="btn btn-dark"
              onClick={() => handleSelectPack('100')}
              style={{
                width: '100%',
                minHeight: '54px',
                fontWeight: 900,
                fontSize: '15px',
                borderRadius: '14px',
                boxShadow: '0 8px 24px rgba(16,29,61,.2)',
              }}
            >
              CHOOSE 100 SHEETS – {price100}
            </button>
          </div>

          {/* BEST VALUE PACK */}
          <div
            style={{
              background: '#fff',
              border: '3px solid var(--purple)',
              borderRadius: '24px',
              padding: '36px 28px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              boxShadow: '0 20px 50px rgba(120,85,245,.15)',
              textAlign: 'left',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '-14px',
                right: '24px',
                background: 'var(--purple)',
                color: '#fff',
                fontSize: '11px',
                fontWeight: 900,
                textTransform: 'uppercase',
                padding: '6px 16px',
                borderRadius: '100px',
                letterSpacing: '0.06em',
                boxShadow: '0 4px 12px rgba(120,85,245,0.4)',
              }}
            >
              Best Value
            </div>

            <div>
              <div
                style={{
                  display: 'inline-block',
                  background: '#f4f0ff',
                  color: 'var(--purple)',
                  fontWeight: 800,
                  fontSize: '12px',
                  padding: '6px 14px',
                  borderRadius: '100px',
                  textTransform: 'uppercase',
                  marginBottom: '16px',
                  letterSpacing: '0.04em',
                }}
              >
                Best Value Pack
              </div>
              <h3 style={{ fontSize: '22px', marginBottom: '8px', color: 'var(--navy)', fontWeight: 900 }}>
                200 Illustrated Science Sheets
              </h3>
              <div style={{ fontSize: '48px', fontWeight: 950, color: 'var(--navy)', margin: '14px 0 6px', letterSpacing: '-0.03em' }}>
                {price200} <span style={{ fontSize: '14px', fontWeight: 600, color: '#65728d' }}>USD</span>
              </div>
              <div style={{ fontSize: '13px', color: 'var(--purple)', fontWeight: 800, marginBottom: '4px' }}>
                Double the collection for only $7 more
              </div>
              <div style={{ fontSize: '13px', color: '#65728d', marginBottom: '20px' }}>
                One-time payment · {perSheet200}
              </div>

              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 32px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> 200 complete printable PDF science study sheets
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Expanded coverage across all 4 core science areas
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Print at home or view on any screen
                </li>
                <li style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '14px', color: 'var(--ink)' }}>
                  <span style={{ color: '#30a27a', fontWeight: 900, fontSize: '16px' }}>✓</span> Digital PDF pack delivered after payment confirmation
                </li>
              </ul>
            </div>

            <button
              type="button"
              className="btn-lime"
              onClick={() => handleSelectPack('200')}
              style={{
                width: '100%',
                minHeight: '54px',
                fontWeight: 900,
                fontSize: '15px',
                borderRadius: '14px',
              }}
            >
              CHOOSE 200 SHEETS – {price200} →
            </button>
          </div>
        </div>

        <div style={{ marginTop: '28px', fontSize: '13px', color: '#65728d', fontWeight: 600 }}>
          🔒 Secure credit or debit card checkout via Stripe · USD · No recurring subscription
        </div>
      </div>
    </section>
  );
};
