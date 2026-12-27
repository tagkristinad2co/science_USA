import { NetlifyPremiumAssetStore } from '../../server-lib/premium-store-blobs.ts';
const premiumStore = new NetlifyPremiumAssetStore();
import type { Config, Context } from '@netlify/functions';
import { isUltimateAvailable } from '../../server-lib/downloads.ts';

export default async (_req: Request, _context: Context): Promise<Response> => {
  return new Response(
    JSON.stringify({
      onlineLabel: 'Credit or debit card via Stripe',
      manualEnabled: false,
      ultimateAvailable: await isUltimateAvailable(premiumStore),
    }),
    {
      status: 200,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
    }
  );
};

export const config: Config = {
  path: '/api/payment-methods',
};
