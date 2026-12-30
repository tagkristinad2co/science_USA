import Stripe from 'stripe';
import type { Order, OrderStore } from './types.ts';
import { getEnv } from './env.ts';
import { calculatePrice, getProduct } from '../shared/pricing.ts';
import { validateCheckoutInput, generateOrderId } from './validation.ts';
import { getDownloadResources, getDownloadLink, isUltimateAvailable, isUltimateCheckoutEnabled } from './downloads.ts';
import { sendTelegramAlert, sendOrderApprovedEmail, escapeTelegramHtml } from './notifications.ts';
import { sendMetaCapiPurchase } from './meta-capi.ts';
import type { PremiumAssetStore } from './premium.ts';
import { config } from '../src/config.ts';

let stripeClient: Stripe | null = null;

export function getStripeClient(): Stripe {
  const secretKey = getEnv('STRIPE_SECRET_KEY');
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  if (!stripeClient) {
    stripeClient = new Stripe(secretKey);
  }
  return stripeClient;
}

export async function processStripeCheckout(
  store: OrderStore,
  siteUrl: string,
  body: any,
  metaInfo?: { clientIp?: string; userAgent?: string; fbp?: string; fbc?: string },
  premiumStore?: PremiumAssetStore
): Promise<{ status: number; body: any }> {
  const validation = validateCheckoutInput(body, { allowMissingName: true });
  if (!validation.ok) {
    return { status: 400, body: { error: validation.error } };
  }

  const { pack, name, email, phone } = validation.value;
  const pricing = calculatePrice(pack);
  const amount = pricing.amountCents;
  if (body?.expectedAmountCents !== undefined &&
      (!Number.isSafeInteger(body.expectedAmountCents) || body.expectedAmountCents !== amount)) {
    return { status: 409, body: { error: 'The offer price has changed. Close and reopen checkout to confirm the current price.' } };
  }

  // 1. Refuse if download link is missing
  const downloadLink = pack === 'ultimate' ? await isUltimateCheckoutEnabled(premiumStore, true) : getDownloadLink(pack);
  if (!downloadLink) {
    console.error(`[Checkout Refused] Download link missing for pack ${pack}`);
    return {
      status: 503,
      body: { error: 'This pack is not available for purchase yet. Please contact support.' },
    };
  }

  // 2. Refuse if Stripe secret key is missing
  const secretKey = getEnv('STRIPE_SECRET_KEY');
  if (!secretKey) {
    console.error('[Checkout Refused] STRIPE_SECRET_KEY is not configured.');
    return {
      status: 500,
      body: { error: 'Payment gateway is currently unconfigured. Please contact support.' },
    };
  }

  const orderId = generateOrderId();
  const now = new Date().toISOString();

  const fbp = metaInfo?.fbp || (typeof body?.fbp === 'string' ? body.fbp : undefined);
  const fbc = metaInfo?.fbc || (typeof body?.fbc === 'string' ? body.fbc : undefined);
  const clientIp = metaInfo?.clientIp || (typeof body?.clientIp === 'string' ? body.clientIp : undefined);
  const userAgent = metaInfo?.userAgent || (typeof body?.userAgent === 'string' ? body.userAgent : undefined);

  // 3. Save order FIRST before creating Stripe session
  const newOrder: Order = {
    orderId,
    pack,
    amount,
    name,
    email,
    phone,
    method: 'stripe',
    currency: 'usd',
    status: 'pending',
    createdAt: now,
    fbp,
    fbc,
    clientIp,
    userAgent,
  };

  await store.create(newOrder);

  // 4. Create Stripe Checkout Session
  try {
    const stripe = getStripeClient();
    const cleanSiteUrl = siteUrl.replace(/\/+$/, '');
    const productName = 'Science Made Visual — ' + getProduct(pack).title;

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      currency: 'usd',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            unit_amount: amount,
            product_data: {
              name: productName,
            },
          },
          quantity: 1,
        },
      ],
      customer_email: email,
      branding_settings: {
        display_name: 'Science Made Visual',
        button_color: '#7855f5',
        // Reuse the public storefront header identity; do not change the shared Stripe account branding.
        ...(cleanSiteUrl.startsWith('https://') ? {
          icon: { type: 'url' as const, url: cleanSiteUrl + '/assets/checkout-brand-icon.png' },
          logo: { type: 'url' as const, url: cleanSiteUrl + '/assets/checkout-brand-logo.png' },
        } : {}),
      },
      metadata: {
        orderId,
        pack,
        content_id: getProduct(pack).contentId,
      },
      client_reference_id: orderId,
      payment_intent_data: {
        metadata: {
          orderId,
          pack,
          content_id: getProduct(pack).contentId,
        },
      },
      allowed_payment_method_types: ['card'],
      adaptive_pricing: { enabled: false },
      success_url: `${cleanSiteUrl}/thank-you?order_id=${orderId}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${cleanSiteUrl}/#pricing`,
    });

    if (!session.url) {
      throw new Error('No checkout URL returned from Stripe');
    }

    // Save stripeSessionId on the order
    await store.update(orderId, {
      stripeSessionId: session.id,
    });

    console.info('[Stripe Checkout Created]', { pack, amount, currency: 'usd' });
    return {
      status: 200,
      body: { url: session.url },
    };
  } catch (err: any) {
    console.error('[Stripe Checkout Session Error]', err);
    await store.update(orderId, { status: 'failed' });
    return {
      status: 500,
      body: { error: 'Failed to create payment session. Please try again.' },
    };
  }
}

// Browser Purchase is intentionally omitted on private pages. Retry recent unsent CAPI
// on a verified Stripe replay or a customer's authenticated status refresh, without replaying old sales.
async function retryRecentPaidCapi(store: OrderStore, order: Order, siteUrl: string) {
  const age=order.paidAt ? Date.now()-new Date(order.paidAt).getTime() : Infinity;
  if (order.status==='paid' && order.method==='stripe' && order.capiRetryEligible===true && !order.capiSentAt && age>=0 && age<24*60*60*1000) {
    await sendMetaCapiPurchase(store,order,siteUrl);
  }
}

/**
 * Common helper to mark a Stripe order as paid with all strict security rules.
 */
export async function applyStripePaid(
  store: OrderStore,
  order: Order,
  session: Stripe.Checkout.Session,
  siteUrl: string,
  premiumStore?: PremiumAssetStore
): Promise<boolean> {
  // Security Checks:
  // 1. Order method must be stripe (never mark manual orders paid via Stripe)
  if (order.method !== 'stripe') {
    console.error(`[Stripe Validation Error] Order ${order.orderId} is not a Stripe order.`);
    return false;
  }

  // 2. Session ID must equal saved stripeSessionId
  if (session.id !== order.stripeSessionId) {
    console.error(
      `[Stripe Validation Error] Session ID mismatch for order ${order.orderId}. Expected ${order.stripeSessionId}, got ${session.id}`
    );
    return false;
  }

  // 3. Amount and currency must match exactly
  if (session.amount_total !== order.amount) {
    console.error(
      `[Stripe Validation Error] Amount mismatch for order ${order.orderId}. Expected ${order.amount}, got ${session.amount_total}`
    );
    return false;
  }

  if (session.currency?.toLowerCase() !== (order.currency ?? 'myr')) {
    console.error(
      `[Stripe Validation Error] Currency mismatch for order ${order.orderId}. Expected ${order.currency ?? 'myr'}, got ${session.currency}`
    );
    return false;
  }

  // Metadata must not conflict. Existing paid sessions may predate extra metadata fields.
  if (session.payment_status !== 'paid' ||
      (session.metadata?.orderId && session.metadata.orderId !== order.orderId) ||
      (session.metadata?.pack && session.metadata.pack !== order.pack) ||
      (session.client_reference_id && session.client_reference_id !== order.orderId) ||
      (order.pack === 'ultimate' && session.metadata?.pack !== 'ultimate')) {
    console.error('[Stripe Validation Error] Payment status or metadata does not match order.');
    return false;
  }

  // Idempotency: if already paid, do nothing
  if (order.status === 'paid') {
    await retryRecentPaidCapi(store, order, siteUrl);
    return true;
  }

  const now = new Date().toISOString();
  const paymentIntentId =
    typeof session.payment_intent === 'string'
      ? session.payment_intent
      : (session.payment_intent as Stripe.PaymentIntent)?.id;

  // For the new email-only checkout, use Stripe's verified checkout details after payment.
  // Preserve names supplied by legacy buyers and never substitute a fabricated name.
  const paidName = order.name || (typeof session.customer_details?.name === 'string'
    ? session.customer_details.name.trim().slice(0, 200) : '');
  await store.update(order.orderId, {
    name: paidName,
    status: 'paid',
    paidAt: now,
    stripePaymentIntentId: paymentIntentId,
    capiRetryEligible: true,
  });

  order.name = paidName;
  console.log(`[Stripe Paid Confirmed] Order ${order.orderId} marked as PAID.`);

  // Send download email only once
  if (!order.emailSentAt && (order.pack !== 'ultimate' || await isUltimateAvailable(premiumStore, true))) {
    const downloadUrl = getDownloadLink(order.pack) || '';
    const orderPageUrl = `${siteUrl}/thank-you?order_id=${order.orderId}&session_id=${session.id}`;

    try {
      const sent = await sendOrderApprovedEmail({
        customerEmail: order.email,
        customerName: order.name,
        orderId: order.orderId,
        pack: order.pack,
        downloadUrl,
        orderPageUrl,
        replyTo: config.business?.email || 'support.mathceria@gmail.com',
      });

      if (sent) await store.update(order.orderId, {
        emailSentAt: now,
        emailSentCount: 1,
        emailLastSentTo: order.email,
      });
    } catch (emailErr) {
      console.warn('[Stripe Approval Email Error]', emailErr);
    }
  }

  // Send Telegram alert if configured
  const displayAmount = (order.amount / 100).toFixed(2);
  try {
    const safeOrderId = escapeTelegramHtml(order.orderId);
    const safePack = escapeTelegramHtml(getProduct(order.pack).title);
    const safeName = escapeTelegramHtml(order.name);
    await sendTelegramAlert(
      `💳 Stripe sale: <b>${safeOrderId}</b> · ${safePack} · ${(order.currency ?? 'myr').toUpperCase()} ${displayAmount} · ${safeName}`
    );
  } catch (tgErr) {
    console.warn('[Stripe Telegram Alert Error]', tgErr);
  }

  // Send server-side Meta Conversions API purchase event
  order.status = 'paid';
  order.paidAt = now;
  try {
    await sendMetaCapiPurchase(store, order, siteUrl);
  } catch (err) {
    console.warn('[Meta CAPI] Error in applyStripePaid:', err);
  }

  return true;
}

export async function processStripeWebhook(
  store: OrderStore,
  rawBody: string,
  signatureHeader: string | null | undefined,
  siteUrl: string,
  premiumStore?: PremiumAssetStore
): Promise<{ status: number; body: any }> {
  const webhookSecret = getEnv('STRIPE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    console.error('[Stripe Webhook Error] STRIPE_WEBHOOK_SECRET is not configured.');
    return { status: 500, body: { error: 'Webhook secret not configured' } };
  }

  if (!signatureHeader) {
    console.warn('[Stripe Webhook Warning] Missing stripe-signature header.');
    return { status: 400, body: { error: 'Missing stripe-signature header' } };
  }

  let event: Stripe.Event;
  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret);
  } catch (err: any) {
    console.error(`[Stripe Webhook Signature Verification Failed]:`, err.message);
    return { status: 400, body: { error: `Webhook signature verification failed: ${err.message}` } };
  }

  console.log(`[Stripe Webhook] Received verified event: ${event.type}`);

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId || session.client_reference_id;
        if (!orderId) {
          console.warn('[Stripe Webhook] No orderId found in session metadata.');
          break;
        }

        const order = await store.get(orderId);
        if (!order) {
          console.warn(`[Stripe Webhook] Order ${orderId} not found in store.`);
          break;
        }

        if (session.payment_status === 'paid') {
          await applyStripePaid(store, order, session, siteUrl, premiumStore);
        } else {
          console.log(`[Stripe Webhook] Session ${session.id} payment_status is ${session.payment_status}, leaving order pending.`);
        }
        break;
      }

      case 'checkout.session.async_payment_succeeded': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId || session.client_reference_id;
        if (!orderId) break;

        const order = await store.get(orderId);
        if (order) {
          await applyStripePaid(store, order, session, siteUrl, premiumStore);
        }
        break;
      }

      case 'checkout.session.async_payment_failed':
      case 'checkout.session.expired': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orderId = session.metadata?.orderId || session.client_reference_id;
        if (orderId) {
          const order = await store.get(orderId);
          if (order && order.status !== 'paid') {
            await store.update(orderId, { status: 'failed' });
            console.log(`[Stripe Webhook] Order ${orderId} marked as failed due to ${event.type}`);
          }
        }
        break;
      }

      default:
        // Ignore other events
        break;
    }

    return { status: 200, body: { received: true } };
  } catch (err: any) {
    console.error('[Stripe Webhook Handler Exception]', err);
    return { status: 500, body: { error: 'Webhook processing error' } };
  }
}

async function orderStatusBody(order: Order, siteUrl: string, premiumStore?: PremiumAssetStore) {
  const ready = order.pack !== 'ultimate' || (order.status === 'paid' && await isUltimateAvailable(premiumStore));
  const links = order.status === 'paid' && ready ? getDownloadResources(order.pack, order.orderId, siteUrl) : null;
  return {
    status: order.status,
    orderId: order.orderId,
    pack: order.pack,
    amount: order.amount,
    currency: order.currency ?? 'myr',
    paidAt: order.paidAt,
    emailSent: Boolean(order.emailSentAt),
    ...(order.status === 'paid' && links ? { downloadLink: links[0].url, downloadLinks: links } : {}),
    ...(order.status === 'paid' && !links ? { downloadUnavailable: true } : {}),
  };
}

export async function processStripeOrderStatus(
  store: OrderStore,
  orderId: string,
  sessionId: string,
  siteUrl: string,
  premiumStore?: PremiumAssetStore
): Promise<{ status: number; body: any }> {
  if (!orderId || !sessionId) {
    return { status: 400, body: { error: 'Missing order_id or session_id' } };
  }

  const order = await store.get(orderId);
  if (!order || !order.stripeSessionId || order.stripeSessionId !== sessionId) {
    return { status: 404, body: { error: 'Order not found' } };
  }

  // Preserve existing confirmed orders. Never release links after a failed Stripe verification.
  if (order.status === 'pending') {
    try {
      const stripe = getStripeClient();
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      if (session.payment_status === 'paid') {
        const confirmed = await applyStripePaid(store, order, session, siteUrl, premiumStore);
        if (confirmed) {
          const updated = await store.get(orderId);
          if (updated) return { status: 200, body: await orderStatusBody(updated, siteUrl, premiumStore) };
        }
      } else if (session.id === order.stripeSessionId && session.status === 'expired') {
        await store.update(orderId, { status: 'failed' });
        return { status: 200, body: await orderStatusBody({ ...order, status: 'failed' }, siteUrl, premiumStore) };
      }
    } catch (err) {
      console.error('[Order Status Check Stripe Retrieve Failed]', err);
    }
  }

  if (order.status === 'paid') await retryRecentPaidCapi(store,order,siteUrl);
  return { status: 200, body: await orderStatusBody(order, siteUrl, premiumStore) };
}
