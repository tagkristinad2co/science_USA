import React from 'react';

interface StickyBarProps {
  onScrollToPricing: () => void;
  price100: string;
}

export const StickyBar: React.FC<StickyBarProps> = ({ onScrollToPricing, price100 }) => {
  return (
    <div className="sticky">
      <div>
        <strong style={{ color: '#101d3d', fontSize: '14px', display: 'block' }}>
          Packs from {price100}
        </strong>
        <div className="fine" style={{ color: 'var(--purple)', fontWeight: 800 }}>
          Printable PDFs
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
