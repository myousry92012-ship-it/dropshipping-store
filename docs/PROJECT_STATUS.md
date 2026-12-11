# PLAYFORM — build status and remaining pre-payment steps

Updated: December 11, 2026 — six additional supplier candidates and staging refresh

## Step-by-step status

| Step | Status | What is done / what remains |
|---|---|---|
| 1. Audit current website and repository | Complete | Reviewed the existing GitHub Pages HTML/CSS/JS. Preserved the main branch and created a separate build branch. |
| 2. Research 3–5 candidates in each of six categories | First pass complete; not launch-ready | 24 CJ variants were researched across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel. Costs, weights, variants, sample Canada freight, reviews, competitor checks and stock locations were inspected. 18 remain on hold and 6 are rejected; none are approved for sale. The six additions are still provisional and require fit, quality, stock and exact-postal-code checks. |
| 3. Build the store catalogue and customer-facing pages | Complete for pre-launch review | Homepage and catalogue show six categories, 24 research cards, proposed CAD prices, estimated landed cost and status labels. All pages keep the store clearly pre-launch; no checkout or buy buttons. |
| 4. Create the secure automation foundation | Partial | Added a server-only helper using CJ's current standard dropshipping flow: freight quote, create order, confirm order, separate balance payment, plus sandbox create/confirm/simulated-payment/test-tracking helpers. Added webhook signature helper, health endpoint and database schema. Still needed: database connection, payment checkout/webhook, durable CJ webhook route and customer email notifications. |
| 5. Deploy a separate review copy | Complete | Created a separate Vercel project and deployed the refreshed 24-product research snapshot. The latest staging build has been checked; it does not replace the existing GitHub Pages site and is not automatically synced with the GitHub branch. |
| 6. Run end-to-end sandbox tests | Not yet complete | The public endpoint confirms that no CJ/payment/database credentials are configured and live fulfilment is off. To test CJ's sandbox, the server will need an API token stored as a Vercel secret; sandbox orders simulate payment/tracking but do not deliver real items. A database and webhook tests are also required. |
| 7. Live payment and parent approval | Not started — final stage | Only after steps 2–6 pass should an eligible adult own/manage the payment account, review legal/tax/refund obligations and approve funding/management of the CJ wallet. |

## Current product decision

- 24 candidates on the research catalogue.
- 18 hold for more checks.
- 6 rejected.
- 0 approved for sale.

The aim is not to list random products just to fill each category. Replace weak options before launch.

## Review copy and code branch

- GitHub branch: playform-prelaunch-build
- Review site: https://playform-prelaunch-p9nwachjg-myousry92012-4492s-projects.vercel.app/
- Catalogue: https://playform-prelaunch-p9nwachjg-myousry92012-4492s-projects.vercel.app/shop.html
- Health check: https://playform-prelaunch-p9nwachjg-myousry92012-4492s-projects.vercel.app/api/health

The review copy is a separate Vercel project, not the current GitHub Pages website. The Vercel account has no GitHub Login Connection, so this deployment is a snapshot and will not auto-update from GitHub. The existing main branch and GitHub Pages site were not replaced.

## Financial safety

The store is currently configured with:
- checkout disabled;
- CJ credentials absent;
- payment credentials absent;
- database not connected;
- LIVE_FULFILLMENT_ENABLED=false;
- CJ_SANDBOX=true.

No customer payment has been collected and no supplier payment has been made. CJ wallet funds may be needed before shipping an order; a customer's card payment is not guaranteed to be withdrawable immediately.
