import { getEnv } from './env.ts';
import type { Pack } from '../shared/pricing.ts';
import { getPremiumDownloadUrl, isPremiumAssetReady, type PremiumAssetStore } from './premium.ts';

export type DownloadResource = { label: string; url: string };

function secureHttps(raw: string | undefined): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && !u.username && !u.password ? u.href : null;
  } catch { return null; }
}

function getSheetLink(pack: '100' | '200'): string | null {
  // Preserve existing non-production fallback; never add a hardcoded premium fallback.
  const fallback = pack === '200'
    ? 'https://drive.google.com/drive/folders/1cEqKJ4sx3U9PAdl7y9a1vMtsaBW-JPQj?usp=sharing'
    : 'https://drive.google.com/drive/folders/1bw7ChoyRw9NE7Jyzdt6CEZGp8w0SrKTu?usp=sharing';
  const link = secureHttps(getEnv('DOWNLOAD_LINK_' + pack) || (process.env.NODE_ENV !== 'production' ? fallback : undefined));
  if (!link) console.error('[Download Link Missing] DOWNLOAD_LINK_' + pack + ' is not configured.');
  return link;
}

// Only call in authenticated, paid-order fulfillment paths or server checkout checks.
export function getDownloadResources(pack: Pack, orderId?: string, siteUrl?: string): DownloadResource[] | null {
  if (pack === 'ultimate') {
    // Require both real configured destinations even in local previews; checkout is all-or-nothing.
    const sheets = secureHttps(getEnv('DOWNLOAD_LINK_200'));
    const revision = orderId && siteUrl ? getPremiumDownloadUrl(orderId, siteUrl) : null;
    if (!sheets || !revision) return null;
    return [
      { label: 'Download 200 illustrated science sheets (PDF)', url: sheets },
      { label: 'Download complete revision library (ZIP)', url: revision },
    ];
  }
  if (pack !== '100' && pack !== '200') return null;
  const url = getSheetLink(pack);
  return url ? [{ label: 'Download ' + pack + ' illustrated science sheets (PDF)', url }] : null;
}

export async function isUltimateAvailable(store?: PremiumAssetStore, deep = false): Promise<boolean> {
  return Boolean(secureHttps(getEnv('DOWNLOAD_LINK_200'))) && await isPremiumAssetReady(store, deep);
}

// Controls NEW sessions only. Paid links, status, webhook completion and email delivery
// deliberately continue to use isUltimateAvailable, even when sales are paused.
export async function isUltimateCheckoutEnabled(store?: PremiumAssetStore, deep = false): Promise<boolean> {
  return getEnv('ULTIMATE_CHECKOUT_ENABLED') === 'true' && await isUltimateAvailable(store, deep);
}

// Backward-compatible legacy field used by existing paid orders and manual admin tools.
export function getDownloadLink(pack: Pack): string | null {
  return pack === 'ultimate' ? secureHttps(getEnv('DOWNLOAD_LINK_200')) : getDownloadResources(pack)?.[0]?.url ?? null;
}
