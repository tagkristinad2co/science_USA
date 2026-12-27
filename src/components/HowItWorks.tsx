import React from 'react';

interface HowItWorksProps {
  allowsCards?: boolean;
}

export const HowItWorks: React.FC<HowItWorksProps> = ({ allowsCards: _allowsCards = false }) => {
  const steps = [
    'Choose your pack and pay securely by card through Stripe.',
    'Get your pack download link(s) after payment confirmation on screen and by email.',
    'Print or open your PDFs and start learning. Unzip the Ultimate revision library first.',
  ];

  return (
    <section className="section alt">
      <div className="ebook-shell center">
        <h2>How it works</h2>
        <div className="steps-grid">
          {steps.map((desc, idx) => (
            <div key={idx} className="step-card">
              <div className="step-badge">{idx + 1}</div>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
