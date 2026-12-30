import { getProduct, type Pack } from '../../shared/pricing';
import { config } from '../config';

declare global {
  interface Window {
    fbq?: any;
    _fbq?: any;
  }
}

let lastTrackedUrl = '';

/**
 * Get cookie value by name
 */
export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const match = document.cookie.match(new RegExp('(^|;\\s*)' + name + '=([^;]*)'));
    return match ? decodeURIComponent(match[2]) : null;
  } catch {
    return null;
  }
}

/**
 * Capture _fbp and _fbc cookies to send with checkout requests for Conversions API matching
 */
export function getMetaCookies(): { fbp?: string; fbc?: string } {
  const fbp = getCookie('_fbp') || undefined;
  const fbc = getCookie('_fbc') || undefined;
  return { fbp, fbc };
}

/**
 * Safe wrapper around window.fbq so ad blockers or missing scripts never throw errors
 */
export function safeFbq(...args: any[]): void {
  if (typeof window === 'undefined') return;
  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;

  try {
    if (typeof window.fbq === 'function') {
      window.fbq(...args);
    }
  } catch (err) {
    // Ad blockers or privacy extensions might intercept or block fbq
    console.debug('[MetaPixel] Call ignored:', err);
  }
}

/**
 * Initialize Meta Pixel base code on app start (only once, never on /admin, only if pixelId is set)
 */
export function initMetaPixel(): void {
  if (typeof window === 'undefined') return;

  // Never load on /admin
  if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/thank-you')) {
    return;
  }

  // Handle ?fbclid= in URL and persist _fbc for 90 days if not already set
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const fbclid = urlParams.get('fbclid');
    if (fbclid) {
      const existingFbc = getCookie('_fbc');
      if (!existingFbc) {
        const timestamp = Date.now();
        const fbcVal = `fb.1.${timestamp}.${fbclid}`;
        const maxAge = 90 * 24 * 60 * 60; // 90 days in seconds
        document.cookie = `_fbc=${encodeURIComponent(fbcVal)}; max-age=${maxAge}; path=/; SameSite=Lax`;
      }
    }
  } catch (e) {
    console.warn('[MetaPixel] Error processing fbclid:', e);
  }

  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) {
    return;
  }

  // Inject Meta base code once
  if (!window.fbq) {
    (function (f: any, b: any, e: any, v: any, n?: any, t?: any, s?: any) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = !0;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = !0;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode?.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    safeFbq('init', pixelId);
    if (!window.location.pathname.startsWith('/thank-you')) safeFbq('track', 'PageView');
    lastTrackedUrl = window.location.href;
  }
}

/**
 * Track SPA route changes: fire PageView on page changes, never twice for the same URL, never on /admin
 */
export function trackPageView(): void {
  if (typeof window === 'undefined') return;
  if (window.location.pathname.startsWith('/admin') || window.location.pathname.startsWith('/thank-you')) return;

  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;

  const currentUrl = window.location.href;
  if (currentUrl === lastTrackedUrl) return;
  lastTrackedUrl = currentUrl;

  safeFbq('track', 'PageView');
}

/**
 * ViewContent: once per visit when the sales page loads
 */
export function trackViewContent(pack: Pack, value: number): void {
  if (typeof window === 'undefined') return;
  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;

  try {
    const alreadyFired = sessionStorage.getItem('smv_pixel_view_content');
    if (alreadyFired) return;
    sessionStorage.setItem('smv_pixel_view_content', '1');
  } catch {}

  safeFbq('track', 'ViewContent', {
    content_name: getProduct(pack).title,
    content_ids: [getProduct(pack).contentId],
    content_type: 'product',
    value,
    currency: 'USD',
  });
}

/**
 * AddToCart: when the visitor selects a pack (100 or 200) with correct pack and value
 */
export function trackAddToCart(pack: Pack, value: number): void {
  if (typeof window === 'undefined') return;
  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;
  // A fast click before React's initialization effect must not permanently mark a lost event.
  if (!window.fbq) initMetaPixel();
  if (!window.fbq) return;

  const storageKey = `smv_pixel_add_to_cart_${pack}`;
  try {
    const alreadyFired = sessionStorage.getItem(storageKey);
    if (alreadyFired) return;
    sessionStorage.setItem(storageKey, '1');
  } catch {}

  safeFbq('track', 'AddToCart', {
    content_ids: [getProduct(pack).contentId],
    value,
    currency: 'USD',
  });
}

/**
 * InitiateCheckout: when the checkout modal opens
 */
export function trackInitiateCheckout(pack: Pack, value: number): void {
  if (typeof window === 'undefined') return;
  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;

  safeFbq('track', 'InitiateCheckout', {
    content_ids: [getProduct(pack).contentId],
    value,
    currency: 'USD',
    num_items: 1,
  });
}

/**
 * StripeCheckoutCreated: a server confirmed a new Stripe Checkout Session.
 * This is NOT payment information entered or a purchase. Stripe-hosted card entry is not observable here.
 */
export function trackStripeCheckoutCreated(pack: Pack, value: number): void {
  if (typeof window === 'undefined' || !config.meta?.pixelId?.trim()) return;
  safeFbq('trackCustom', 'StripeCheckoutCreated', {
    content_ids: [getProduct(pack).contentId],
    content_type: 'product',
    value,
    currency: 'USD',
    num_items: 1,
    payment_method: 'stripe',
  });
}

/**
 * Purchase: on the thank-you page, ONLY when the server says the order is paid.
 * De-duplicated with CAPI via { eventID: orderId } as 4th argument.
 * Fire only once per order via localStorage.
 */
export function trackPurchase(orderId: string, pack: Pack, amount: number, currency: 'USD' | 'MYR' = 'USD'): void {
  if (typeof window === 'undefined' || !orderId) return;
  const pixelId = config.meta?.pixelId?.trim();
  if (!pixelId) return;

  try {
    const raw = localStorage.getItem('smv_pixel_purchases') || '[]';
    const list: string[] = JSON.parse(raw);
    if (list.includes(orderId)) {
      return;
    }
    list.push(orderId);
    localStorage.setItem('smv_pixel_purchases', JSON.stringify(list));
  } catch {}

  safeFbq(
    'track',
    'Purchase',
    {
      value: amount,
      currency,
      content_ids: [getProduct(pack).contentId],
      content_type: 'product',
      num_items: 1,
    },
    { eventID: orderId }
  );
}
