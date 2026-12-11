# PLAYFORM — pre-launch storefront and product research

A responsive storefront for a small Canadian e-commerce project. The current branch adds a 24-item supplier research catalogue across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel.

## Run locally
Open `index.html` with VS Code Live Server or another local static web server.

## Current launch status
- Research catalogue only; it is not an operating store.
- No checkout, card collection, payment processing or live orders.
- Product cards show proposed prices and estimated landed costs for planning only.
- Supplier photos/specs/stock and delivery routes must be rechecked before any product is offered.
- No samples or inventory have been purchased.

## Research and cost files
- `products.js`: supplier product IDs, variant IDs, sample shipping estimates, proposed prices and review status.
- `docs/PRODUCT_RESEARCH.md`: Canadian freight and pricing calculations.
- `docs/ORDER_AUTOMATION.md`: intended automated order and tracking workflow.
- `docs/PARENT_REVIEW.md`: parent-facing project summary and final-stage decisions.

## Backend foundation
The `api/health.js` endpoint reports readiness without exposing secrets. `lib/cj-api.js` contains server-only CJ API helpers for freight calculations and guarded order creation. Live supplier ordering is deliberately locked behind server environment flags and is not called by the public site.

Database schema draft: `database/schema.sql`.

## Environment variables
See `.env.example`. Secrets must be stored in Vercel server-side environment variables only. Never put CJ or payment-provider secrets in browser JavaScript or commit a populated `.env` file.

For development and pre-launch testing:
- `LIVE_FULFILLMENT_ENABLED=false`
- `CJ_SANDBOX=true`

Keep these settings until payment and order flows have passed sandbox tests and an adult account owner has reviewed the final activation.

## Important cost assumptions
Freight estimates are generic China-to-Canada examples, not guaranteed prices for every postal code. Final freight, stock, compliance, tax, returns and payment costs must be checked before launch. The contribution estimate in the catalogue is not net profit.

## Before launch
1. Approve only products with verified quality, variant mapping, stock and exact destination freight.
2. Recheck prices, competitor offers, payment fees, taxes and returns/refunds.
3. Set up a hosted payment provider with the legally required adult account owner.
4. Fund and test the CJ wallet flow in sandbox; understand that CJ supplier charges are separate from customer payouts.
5. Connect the database, webhook signatures and tracking notifications.
6. Enable real orders only after end-to-end tests and adult approval.


## Current pre-launch handoff (December 11, 2026)

- Research catalogue: 24 candidates; 18 hold, 6 reject, 0 approved for sale. No product has been sample-tested.
- A follow-up six-category Canada-warehouse query did not return a usable Canadian-stock match. Additional discovery listings were excluded where variant data, review evidence or landed economics were weak.
- Current staging preview: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/
- Research catalogue: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/shop.html
- Health check: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/api/health

Checkout and live fulfilment remain disabled. The health endpoint currently reports no CJ credentials, no payment credentials and no database. The next financial-account stage needs a legal guardian/account owner; see `docs/PARENT_REVIEW.md` before setting up payments. Stripe's first payout delay and the separate CJ-wallet supplier charge mean zero-upfront same-day fulfilment is not assured.

The working branch remains `playform-prelaunch-build`; pull request #1 is still draft and unmerged into `main`. Do not merge or enable live fulfilment without a separate adult review and explicit approval.


## Safe automation demonstration

- Open `automation-demo.html` to run the server-side test workflow.
- `POST /api/demo/workflow` supports the successful-order, duplicate-event, invalid-signature and supplier-payment-failure scenarios.
- The demo is isolated from real Stripe, CJ, payment, email and carrier systems.
- Run the built-in Node test suite with `npm test`.

The demonstration shows the order sequence and the fail-closed behaviour, but is not a live third-party sandbox integration. Real Stripe test mode and CJ sandbox testing remain a separate adult-account setup step.


## Verified staging automation demo

- Parent demo: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/automation-demo.html
- Demo API smoke test: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/api/demo/workflow?scenario=success
- Health: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/api/health
- GitHub Actions quality check: successful (6 unit tests and JavaScript syntax checks).
- Server demo smoke scenarios verified on staging: success, duplicate event, invalid signature, and supplier-payment failure.

The four demo scenarios are synthetic and do not connect to Stripe or CJ. The separate provider sandbox still requires an adult to connect the test credentials and a persistent database.
