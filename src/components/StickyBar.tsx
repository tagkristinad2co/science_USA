import React from 'react';
import { calculatePrice } from '../../shared/pricing';

interface StickyBarProps {
  onScrollToPricing: () => void;
  price100: string;
  ultimateAvailable?: boolean;
}

export const StickyBar: React.FC<StickyBarProps> = ({ onScrollToPricing, price100, ultimateAvailable }) => {
  const quote = calculatePrice('ultimate');
  const showOffer = ultimateAvailable && quote.isYearEndOffer;
  return (
    <div className="sticky">
      <div>
        <strong style={{ color: '#101d3d', fontSize: '14px', display: 'block' }}>
          {showOffer ? 'Ultimate · '+quote.formatted : 'Packs from '+price100}
        </strong>
        <div className="fine" style={{ color: 'var(--purple)', fontWeight: 800 }}>
          {showOffer ? 'Year-end launch offer' : 'Printable PDFs'}
        </div>
      </div>
      <button
        type="button"
        className="btn-lime"
        onClick={onScrollToPricing}
      >
        CHOOSE A PACK →
      </button>
    </div>
  );
};
