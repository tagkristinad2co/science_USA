// Single source of truth for pricing & founding launch dates

export const FOUNDING_ENDS_AT = '2026-10-28T23:59:00+08:00';

export interface PricingTier {
  price100: string;
  price200: string;
  upgrade: string;
}

export const PRICING_CONFIG = {
  foundingEndsAt: FOUNDING_ENDS_AT,
  founding: {
    price100: '$12.99',
    price200: '$19.99',
    upgrade: '$7',
  } as PricingTier,
  official: {
    price100: '$12.99',
    price200: '$19.99',
    upgrade: '$7',
  } as PricingTier,
};

export interface ServerPricingCalculation {
  amountCents: number;
  formatted: string;
  isFounding: boolean;
  packDescription: string;
}

export function calculatePrice(pack: '100' | '200', nowMs: number = Date.now()): ServerPricingCalculation {
  const targetTime = new Date(FOUNDING_ENDS_AT).getTime();
  const isFounding = nowMs < targetTime;

  if (isFounding) {
    if (pack === '200') {
      return {
        amountCents: 1999,
        formatted: '$19.99',
        isFounding: true,
        packDescription: '200 illustrated science sheets (PDF)',
      };
    }
    return {
      amountCents: 1299,
      formatted: '$12.99',
      isFounding: true,
      packDescription: '100 illustrated science sheets (PDF)',
    };
  } else {
    if (pack === '200') {
      return {
        amountCents: 1999,
        formatted: '$19.99',
        isFounding: false,
        packDescription: '200 illustrated science sheets (PDF)',
      };
    }
    return {
      amountCents: 1299,
      formatted: '$12.99',
      isFounding: false,
      packDescription: '100 illustrated science sheets (PDF)',
    };
  }
}
