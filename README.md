# Science Made Visual — U.S. storefront upgrade (review candidate, not deployed)

Source base: verified Dec 25 production Git commit `640ae47b49325fdf512943e600a756d595865a40`.
This is a separate review copy. It does not modify the live project. Deploy through the existing Google AI Studio → Netlify workflow only after the owner approves final staging/test checkout, fulfillment links and production configuration.

## Products and server prices

| Product ID | Price USD | Included | Fulfillment |
| --- | ---: | --- | --- |
| `100` / `smv-100` | $12.99 | Existing 100 illustrated science sheets | Existing 100 link |
| `200` / `smv-200` | $19.99 | Existing 200 illustrated science sheets | Existing 200 link |
| `ultimate` / `smv-ultimate` | $41.99 through Dec 31, 2026 11:59 PM ET; $59.99 from Jan 1, 2027 | Existing 200-sheet collection plus seven revision workbooks, 560 student revision pages, 70 topic units, 70 parent key pages, 6-page index and 14-page planner (664 PDF pages in revision ZIP, including covers and contents) | Two separate links |

`shared/pricing.ts` is the authoritative SKU list, amounts, titles and content IDs. No countdown, fictitious markdown or future price is displayed. The existing two sheet prices are unchanged. Purchase is one-time, no recurring charge.

## Environment settings — Netlify Functions

Keep the currently working existing values. Do **not** copy secrets into AI Studio code, a Git repository, `public/`, Vite variables or the browser.

**Two new production-only Functions settings for the Ultimate bundle:**
- `PREMIUM_DOWNLOAD_SIGNING_SECRET`: generate a distinct strong random secret of at least 32 characters; e.g. use a secure password manager or `openssl rand -hex 32`. Must differ from `ADMIN_SESSION_SECRET`. Add at Netlify Functions runtime only. Keep stable so buyer email links keep working; rotating it invalidates previously sent download links and requires resending.
- `ULTIMATE_CHECKOUT_ENABLED`: default missing/false, blocks ONLY new Ultimate checkout sessions. Set `true` after the private asset is uploaded and verified, with a production redeploy; legacy tier sessions, already-open Ultimate sessions, paid-order status, verified webhook and signed downloads/email continue regardless of this toggle. In an emergency, set `false` and redeploy this compatible release; keep the signing secret and private asset intact. Do not roll back to code that predates paid download support once a customer has bought the Ultimate bundle.
- The approved revision ZIP itself is uploaded via the authenticated owner interface at `/admin`. Do not paste a paid Drive URL or use `PREMIUM_REVISION_DOWNLOAD_URL`; that variable is not used in this protected design.

Existing variable names remain:
- `DOWNLOAD_LINK_100`: existing 100-sheet delivery URL (leave unchanged)
- `DOWNLOAD_LINK_200`: existing 200-sheet delivery URL (leave unchanged; also required for Ultimate)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `SITE_URL`
- `RESEND_API_KEY`, `EMAIL_FROM`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`
- Existing Meta dataset `META_PIXEL_ID` (1663255244980495), `META_CAPI_ACCESS_TOKEN`; `META_TEST_EVENT_CODE` only for test events.
- Optional existing Telegram configuration if already in use.

The availability endpoint returns only an Ultimate availability boolean, never actual download URLs. Explicit Ultimate checkout enablement, an existing HTTPS 200-sheet link, configured signing secret and approved private ZIP metadata are required for new-purchase availability; checkout independently reads and verifies the ZIP's real size, magic bytes and SHA-256 before creating a Stripe order. Legacy packs remain independently usable. Paid order status requires the matching Stripe session ID. No links are returned for pending, failed, wrong-session or rejected validation. Ultimate paid pages and both admin/automatic email paths expose the old 200-sheet link and a separately signed protected server download link.

**Private asset upload:** owner signs in at `/admin`; select the approved 1,559,127-byte ZIP, SHA-256 `6b1de3a4fe7a3c8cc9e28d2a2a1a8b80b330cb4b535b3ff68d4908b30591fd1c` in the private asset panel. Upload checks admin cookie, same-origin request, content type, 5 MB maximum, exact size, ZIP magic and SHA-256. Server writes a private Netlify Blobs store, separate from existing order/receipt stores, with strong reads and conditional no-overwrite. Replacement requires explicit admin action; identical verified upload without replacement is a no-op. It verifies stored bytes before showing success, and checkout cannot create a purchase if readback fails. No public paid ZIP, no paid file committed or deployed.

**Protected paid-order download:** HMAC capability bound to exact paid Ultimate order and approved asset checksum. The server checks token with constant-time comparison, verifies the order is paid, Stripe and USD, then reads and rehashes the approved ZIP before returning attachment bytes with no-store/no-referrer headers. Links remain usable from the buyer email with the same signing secret; a recipient may forward their individual link, but only the paid order's signed capability grants access, not the order ID or unlisted public Drive URL. Invalid, tampered, unpaid and wrong-pack orders receive a denial. The inherited 200-sheet delivery link remains unchanged and may itself be forwarded, as under the previous store. This implementation does not revoke old 100/200 sheet links or modify their sharing. No database migration required.

**Tracking privacy:** the private thank-you page captures order credentials locally and strips its query before rendering. Browser Meta Pixel is not initialized on the private order-confirmation route; CAPI Purchase remains authoritative, with exact purchased SKU, USD amount and order ID as event ID. Ordinary public-page PageView, ViewContent, AddToCart, InitiateCheckout and AddPaymentInfo remain intact. Browser Purchase is intentionally omitted on private thank-you pages to avoid exposing order credentials, rather than sending the same Purchase twice. Recent unsent server Purchase events for newly confirmed orders explicitly marked retry-eligible are retried on authenticated paid-order status refresh or verified Stripe replay for up to 24 hours, throttled to once per minute using the same order event ID. No scheduled retry beyond those triggers. Existing concurrent webhook/poll side-effect race is unchanged; sequential duplicate webhook replay is tested and prevented. Admin sign-out now expires the HttpOnly admin cookie through a server endpoint. Real Stripe/Meta integration requires isolated test-mode verification before publication.

## Build and offline tests

```sh
npm ci
npm run build
npm run lint
node --import tsx tests/netlify-regression.ts /path/to/approved-private-revision-library.zip
```

The offline test patches actual Netlify handler dependencies in an isolated process: in-memory orders, fake Stripe session responses and signed test webhooks, synthetic email/CAPI payload capture, admin-only resend. It does not send any live traffic, charge, send mail or modify real order records. The test checks authenticated upload, byte hash, signed paid-only attachment download and tampered token denial. Result is logged in `tests/netlify-regression-result.txt`. The test reads the approved file from a supplied local path; do not add that ZIP to the repository. All test keys/URLs/orders are synthetic, not credentials. A separate UI test can use the built static bundle with intercepted network requests.

`npm run dev` runs the existing Express/Vite local preview with in-memory order records; no real values or credentials are needed to review the page with Ultimate gated. Use only fake preview URLs on isolated local mock tests (do not take payment). Review the live preview with a simulated availability response. The real Netlify routes inherit the shared checkout, webhook and order-status logic. The root `AdminPage.tsx` duplicate is not the runtime component (runtime is `src/pages/AdminPage.tsx`), both label types updated to avoid SKU mismatch.

## Release checklist — not performed here
1. Set the distinct premium signing secret in an isolated preview context; sign in to the proposed admin and upload the approved ZIP, verify its checksum and private storage status. Do not share the paid Drive folder.
2. Preserve existing Netlify Functions settings, Git repository, site domain, production order stores and Stripe webhook endpoint; no production secrets in source.
3. Build in AI Studio and review a deploy preview. Confirm mobile layout, product prices and no hidden media/claim discrepancies.
4. Use a separate Netlify test site (or isolated local mock) with its own Blobs and order records, Stripe TEST mode and test-only Resend/CAPI. A deploy preview of the production site may share site-wide Blobs; never perform test payments against production order storage. Test the 100, 200 and Ultimate tiers, checkout USD total, thank-you page, both Ultimate links, one-email behavior, admin resend and CAPI dedup (event ID = orderId). Test missing Ultimate link (checkout blocked), verify older tiers still work.
5. Check Meta Events Manager test events: `smv-100`, `smv-200`, `smv-ultimate` with exact USD values and the server Purchase event ID matching the paid order. Browser pixel retains dataset config; no CAPI access token bundled.
6. Review public legal copy, support contact and refund policy. Price, URL and fulfillment verifications are mandatory before owner-approved production publish.
7. After owner-approved release, verify production site asset version, availability, product selection and payment paths. No real payment, live publication or campaign changes were performed for this draft.

Only the approved free revision sampler ZIP and actual mockup images are included as public files. No paid ZIP is in this source or build.
