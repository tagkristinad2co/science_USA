# Science Made Visual checkout improvement (review candidate)
Prepared 30 December 2026 (Malaysia) from production source commit edebaab28f1c14d1167a0553807d182bba1cee7a. The production website and Meta campaign have not been changed.

## Changes
- Separate checking, available, unavailable, and retryable network error states. Retain fail-closed server-side verification of the private Ultimate asset.
- Email-only storefront modal, prefilled in Stripe; Stripe collects the billing name. Existing name-bearing requests continue to work, and manual-order validation is unchanged. A newly paid Stripe order uses the verified Stripe customer name if no name was provided.
- Per-session Science Made Visual display name, header identity, and purple button styling. Clear BloxMath receipt-account disclosure; no Stripe account-wide change.
- Remove misleading AddPaymentInfo event on clicking Continue; add StripeCheckoutCreated only after a valid session URL is returned. A distinct server log records successful session creation (pack, amount and currency only); the browser event is best effort. Purchase stays server-side after verified Stripe payment.
- Retain current tier prices, promotion expiry, private ZIP checksum/HMAC gate, original sheet links, existing CAPI Purchase and receipt/email workflows.

## Verification
- Production build succeeded.
- Offline regression: all three tiers, email-only Ultimate order, strict amount/currency/session checks, expiration/offer change, paid-only delivery, approved ZIP integrity, old-tier checks, CAPI event identity and receipt dispatch with simulated services.
- DOM regression: pending availability, failure/retry, selected price and contents, no AddPaymentInfo, successful session event only, post-promotion pricing, paid-page privacy.
- Headless viewport regression: 360, 390, 430, 768, and 1366 px; email-only all tiers; no horizontal overflow; successful session event only after response; no simulated purchase event.
- Actual isolated Stripe sandbox $12.99 test payment succeeded and correct 100-sheet download control appeared. Final $41.99 Ultimate sandbox payment succeeded with U.S. billing ZIP, matching Science Made Visual logo/wordmark/brand color and both paid-order download controls. The browser did not expose a new download-event receipt for the clicked ZIP; approved ZIP bytes and authorization were verified by the offline handler regression. Test deployment suppresses storefront Pixel, CAPI and outgoing customer email / Telegram during tests. No real payment.
- Separate isolated test deployment is the only preview; production candidate in this archive does not include sandbox-only banners or safeguards.

## Release guard
Do not deploy this review candidate to production until Kristina approves publication and the release preflight is accepted. Do not restart Meta ads automatically. Preserve all existing production environment values, including the private download signing secret and Stripe/Meta configuration. Verify production offer price, correct session branding, no synthetic purchase, and negative access checks after any approved release.
