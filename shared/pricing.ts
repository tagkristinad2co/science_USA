// Shared product catalog: customer display, checkout, fulfillment, order reporting and Meta.
export const FOUNDING_ENDS_AT = '2026-10-28T23:59:00+08:00';
// The first sale of the new Ultimate bundle is a launch offer, not a former-price markdown.
export const YEAR_END_STARTS_AT = '2026-12-27T00:00:00-05:00';
export const YEAR_END_ENDS_AT = '2027-01-01T00:00:00-05:00';
export const YEAR_END_PRICE_CENTS = 4199;
export const YEAR_END_END_TEXT = 'December 31, 2026 at 11:59 PM ET';
export function isYearEndOffer(pack: Pack, nowMs = Date.now()): boolean {
  return pack === 'ultimate' && nowMs >= Date.parse(YEAR_END_STARTS_AT) && nowMs < Date.parse(YEAR_END_ENDS_AT);
}
export type Pack = '100' | '200' | 'ultimate';
export const PACKS: Pack[] = ['100', '200', 'ultimate'];
export function isPack(value: unknown): value is Pack {
  return typeof value === 'string' && PACKS.includes(value as Pack);
}
export const PRODUCTS = {
  '100': {
    title: '100 Illustrated Science Sheets', shortTitle: '100 sheets',
    amountCents: 1299, contentId: 'smv-100',
    packDescription: '100 illustrated science sheets (PDF)',
  },
  '200': {
    title: '200 Illustrated Science Sheets', shortTitle: '200 sheets',
    amountCents: 1999, contentId: 'smv-200',
    packDescription: '200 illustrated science sheets (PDF)',
  },
  ultimate: {
    title: 'Ultimate Science Bundle', shortTitle: 'Ultimate bundle',
    amountCents: 5999, contentId: 'smv-ultimate',
    packDescription: 'Complete Science Revision Library plus 200 illustrated science sheets (digital PDF files)',
  },
} as const;
export function getProduct(pack: Pack) {
  if (!isPack(pack)) throw new Error('Unknown product pack');
  return PRODUCTS[pack];
}
// Preserve historic admin display/CSV labels and tolerate imported legacy orders.
export function orderPackLabel(pack: unknown): string {
  if (pack === 'ultimate') return PRODUCTS.ultimate.title;
  if (pack === '100' || pack === '200') return pack + ' sheets';
  return 'Legacy pack' + (typeof pack === 'string' ? ' (' + pack + ')' : '');
}
export interface PricingTier { price100: string; price200: string; upgrade: string; }
export interface ServerPricingCalculation {
  amountCents: number;
  formatted: string;
  isFounding: boolean;
  packDescription: string;
  isYearEndOffer: boolean;
}
export function calculatePrice(pack: Pack, nowMs: number = Date.now()): ServerPricingCalculation {
  const product = getProduct(pack);
  const isOffer = isYearEndOffer(pack, nowMs);
  const amountCents = isOffer ? YEAR_END_PRICE_CENTS : product.amountCents;
  return {
    amountCents,
    formatted: '$' + (amountCents / 100).toFixed(2),
    isYearEndOffer: isOffer,
    isFounding: nowMs < new Date(FOUNDING_ENDS_AT).getTime(),
    packDescription: product.packDescription,
  };
}
const tier = {
  price100: calculatePrice('100').formatted,
  price200: calculatePrice('200').formatted,
  upgrade: '$7',
};
export const PRICING_CONFIG = { foundingEndsAt: FOUNDING_ENDS_AT, founding: tier, official: tier };
