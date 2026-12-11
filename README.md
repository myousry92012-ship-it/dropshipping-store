# PLAYFORM — unified pre-launch storefront

PLAYFORM is a one-page storefront prototype for a Canadian e-commerce project. The home page brings together the brand introduction, all six categories, the 24-item research catalogue, preview cart and planned order journey.

## Open the website

- Main storefront: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/
- The Shop navigation scrolls to the catalogue on the same page.
- The cart includes working Add to Cart, Buy Now, quantity, remove-item and subtotal interactions.
- The Order Now button ends at a preview-only checkout notice. It does not collect payment or create an order.

## Important pre-launch status

- Catalogue contains 24 research candidates: 18 on hold, 6 rejected/parked, 0 approved for sale.
- All product cards and cart actions are interactive demonstrations only.
- Proposed retail prices and shipping windows are estimates, not live offers.
- No samples or inventory have been purchased.
- Checkout, payment processing, customer order acceptance and live supplier fulfilment remain disabled.
- The home page shows the intended order journey, but it is not a live Stripe/CJ connection.

## Run locally

Open `index.html` with VS Code Live Server or another local static web server. The storefront loads product data from `products.js`, styling from `styles.css` and `storefront.css`, and cart interactions from `storefront.js`.

## Research and automation files

- `products.js`: supplier product IDs, variant IDs, sample shipping estimates, proposed prices and review status.
- `docs/PRODUCT_RESEARCH.md`: Canadian freight and pricing research.
- `docs/ORDER_AUTOMATION.md`: intended automated order and tracking workflow.
- `docs/PARENT_REVIEW.md`: parent-facing project summary and account/cash-flow decisions.
- `api/health.js`: readiness endpoint.
- `api/demo/workflow.js` and `lib/demo-workflow.js`: isolated server-side automation simulation.
- `lib/cj-api.js` and `lib/cj-webhook.js`: server-side CJ helper foundation; not connected to live accounts.

## Before real checkout can be opened

1. Approve products only after exact variant, quality, supplier stock, Canadian freight and product compliance checks.
2. Recheck pricing, taxes, refunds/returns, payment fees and customer support requirements.
3. Have a legal guardian/account owner review and create any required payment and supplier accounts.
4. Connect a persistent database and verify payment webhook signatures and duplicate-event handling.
5. Test supplier order creation, supplier-balance payment, tracking and customer notifications in provider sandbox environments.
6. Keep live payment and fulfilment disabled until end-to-end tests pass and the adult account owner explicitly approves activation.

Secrets must be stored in server-side environment variables only. Never put CJ or payment-provider secrets in browser JavaScript or commit a populated `.env` file.

## Test checks

Run the built-in Node test suite with `npm test`. GitHub Actions also checks the storefront and automation JavaScript syntax.

The working branch remains `playform-prelaunch-build`; pull request #1 is draft and unmerged into `main`.