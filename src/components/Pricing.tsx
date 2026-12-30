import React from 'react';
import { calculatePrice, getProduct, YEAR_END_END_TEXT, type Pack } from '../../shared/pricing';
interface PricingProps {
  onCheckout: (pack: Pack) => void;
  availability: 'checking' | 'available' | 'unavailable' | 'error';
  onRetryAvailability: () => void;
}
const cardData: {pack: Pack; tag: string; summary: string; points: string[]}[] = [
  { pack: '100', tag: 'Standard pack', summary: 'Visual study reference', points: ['100 printable illustrated PDF study sheets','Biology, chemistry, physics and Earth science','Print or view on screen','No revision workbooks included'] },
  { pack: '200', tag: 'Expanded sheets', summary: 'Double the sheet collection', points: ['200 printable illustrated PDF study sheets','Expanded coverage of four core science areas','Only $7 more than the 100-sheet pack','No revision workbooks included'] },
  { pack: 'ultimate', tag: 'Complete bundle', summary: 'Reference + structured revision', points: ['Everything in the 200-sheet pack','7 revision workbooks • 70 topic units','560 student revision pages • 70 parent answer-key pages','6-page master index and 14-page study planner','664 PDF pages in the revision ZIP (including covers and contents), plus 200 illustrated sheets'] },
];
export const Pricing: React.FC<PricingProps> = ({ onCheckout, availability, onRetryAvailability }) => (
  <section className="section ultimate-pricing" id="pricing">
    <div className="shell">
      <div className="center">
        <div className="eyebrow">Choose what suits your learner</div>
        <h2>Three packs. One-time payment.</h2>
        <p className="lead">Start with illustrated reference sheets, or choose the Ultimate bundle for both sheets and a structured revision library.</p>
      </div>
      <div className="ultimate-pricing-grid">
        {cardData.map(({pack,tag,summary,points}) => {
          const premium = pack === 'ultimate';
          const enabled = !premium || availability === 'available';
          const checking = premium && availability === 'checking';
          const retry = premium && availability === 'error';
          const quote = calculatePrice(pack);
          const price = quote.formatted;
          return <article className={'ultimate-price-card'+(premium?' premium-card':'')} key={pack}>
            <div>
              <span className="price-card-tag">{quote.isYearEndOffer ? 'Year-end launch offer' : tag}</span>
              <h3>{getProduct(pack).title}</h3>
              <p className="price-card-summary">{summary}</p>
              <div className="price-card-amount">{price}<small> USD</small></div>
              <p className="fine">One-time payment</p>
              {quote.isYearEndOffer && <p className="year-end-card-note">30% below January 1 price of $59.99 · Ends {YEAR_END_END_TEXT}.</p>}
              <ul>{points.map(point=><li key={point}><span aria-hidden="true">✓</span>{point}</li>)}</ul>
            </div>
            <div>
              <button className={premium?'btn-lime':'btn btn-dark'} disabled={!enabled && !retry} aria-busy={checking} onClick={retry ? onRetryAvailability : ()=>onCheckout(pack)} type="button">
                {enabled ? (premium?'GET ULTIMATE BUNDLE':'CHOOSE '+pack+' SHEETS')+' – '+price : checking ? 'CHECKING SECURE CHECKOUT…' : retry ? 'TRY AGAIN →' : 'CURRENTLY UNAVAILABLE'}
              </button>
              {checking && <p className="availability-note" role="status">Checking the bundle’s secure checkout…</p>}
              {retry && <p className="availability-note" role="status">Unable to check availability. Please try again.</p>}
              {premium && availability === 'unavailable' && <p className="availability-note">Ultimate checkout opens when both download files are ready.</p>}
            </div>
          </article>;
        })}
      </div>
      <p className="center pricing-note">Digital files delivered after payment confirmation · USD · Secure credit or debit card checkout by Stripe · No recurring subscription</p>
    </div>
  </section>
);
