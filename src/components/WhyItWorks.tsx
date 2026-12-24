import React from 'react';

export const WhyItWorks: React.FC = () => {
  const reasons = [
    'Make difficult science concepts easier to understand',
    'Review biology, chemistry, physics and Earth science',
    'Print at home or study on a screen',
    'Use alongside school lessons or homeschooling',
  ];

  return (
    <section className="section navy">
      <div className="ebook-shell center">
        <h2>Why visual sheets work</h2>
        <div className="benefit-list">
          {reasons.map((text, i) => (
            <div key={i} className="benefit-item">
              <span className="benefit-icon" aria-hidden="true">
                ✓
              </span>
              <span style={{ fontSize: '15px', color: '#fff', lineHeight: 1.5, fontWeight: 500 }}>
                {text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
