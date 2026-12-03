# Science Made Visual (React + TypeScript + Vite)

A modern, responsive React application showcasing the **Science Made Visual** 100-sheet illustrated study collection covering Biology, Chemistry, Physics, and Earth Science (with optional $7 upgrade to 200 sheets).

## Features Ported
- **Direct-Response Sales Experience**: Mobile-first single-column direct-response layout with hero 3D mockup stack, pain points, topic overviews, pricing card with upgrade upsell, and collapsible FAQ.
- **Interactive Lightbox Modal**: High-resolution watermarked previews of 10 genuine study sheets with keyboard (ESC) and backdrop dismiss.
- **Responsive Navigation & Mobile Sticky Bar**: Sticky header navigation, smooth section scrolling, and mobile sticky checkout bar.
- **Policy & Contact Modals**: Integrated accessible modals for Terms of Service, Privacy Policy, Refund Policy, and Support.
- **Configurable Integrations**: Server-side Stripe configuration with shared storefront and checkout pricing.

## Getting Started

### Development
```bash
npm install
npm run dev
```
The dev server runs on `http://0.0.0.0:3000`.

### Building
```bash
npm run build
```

### Configuration
Manage prices in `shared/pricing.ts` and storefront copy in `src/config.ts`.

## U.S. storefront on Netlify

Deploy this source to a separate Netlify project to run the U.S. storefront
alongside the Malaysia storefront. Standard one-time prices are USD 12.99
for 100 sheets and USD 19.99 for 200 sheets. The site uses Stripe Checkout
for credit and debit cards.

Set the environment variables from `.env.example` for Netlify Functions,
including the U.S. site URL and both pack-specific Google Drive links. Configure
the Stripe webhook at `https://YOUR-US-SITE/api/stripe/webhook` and put its
signing secret in `STRIPE_WEBHOOK_SECRET`. Configure Resend for buyer download
emails. Use Stripe test keys and complete a test checkout for each pack before
switching to live keys. Verify the USD total, the thank-you page, the download
email, and the folder each button opens.
