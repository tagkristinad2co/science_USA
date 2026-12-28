import React from 'react';
import { calculatePrice } from '../../shared/pricing';
import { CountdownState } from '../hooks/useFoundingTimer';

interface FinalCTAProps {
  onScrollToPricing: () => void;
  price100: string;
  countdown: CountdownState;
  ultimateAvailable: boolean;
  allowsCards?: boolean;
}

export const FinalCTA: React.FC<FinalCTAProps> = ({
  onScrollToPricing,
  price100,
  countdown: _countdown,
  ultimateAvailable,
  allowsCards: _allowsCards = false,
}) => {
  const offer = calculatePrice('ultimate');
  return (
    <section className="section navy">
      <div className="ebook-shell center">
        <h2>Make science easier to see.</h2>
        <div style={{ fontSize: '18px', fontWeight: 700, color: '#e1e9f5', margin: '14px 0 20px' }}>
          {ultimateAvailable ? 'Ultimate Science Bundle · '+offer.formatted : 'Illustrated sheet packs from '+price100} · one-time
          {ultimateAvailable && offer.isYearEndOffer && <div style={{fontSize:'14px',marginTop:'8px'}}>Year-end launch offer · Through December 31, 11:59 PM ET</div>}
        </div>
        <div>
          <button
            type="button"
            className="btn-lime"
            onClick={onScrollToPricing}
            style={{ width: '100%', maxWidth: '440px' }}
          >
            CHOOSE MY SCIENCE PACK →
          </button>
        </div>

        <div style={{ fontSize: '12px', color: '#bdd0e5', marginTop: '16px' }}>
          Download after payment confirmation · 🔒 Secure checkout by Stripe
        </div>
      </div>
    </section>
  );
};
