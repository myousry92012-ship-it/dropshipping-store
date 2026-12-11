# PLAYFORM — build status and remaining pre-payment steps

Updated: December 11, 2026 — additional discovery audit and Canada-warehouse search

## Step-by-step status

| Step | Status | What is done / what remains |
|---|---|---|
| 1. Audit current website and repository | Complete | Reviewed the existing GitHub Pages HTML/CSS/JS. Preserved the main branch and created a separate build branch. |
| 2. Research 3–5 candidates in each of six categories | First pass complete; product approval blocked | 24 CJ variants remain in the shortlist across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel. Follow-up discovery candidates were excluded where variants, reviews, battery performance, stock or landed economics were weak. A filtered Canada-warehouse search returned no matches in six category queries. 18 remain on hold and 6 are rejected; none are approved for sale. No samples have been physically inspected. |
| 3. Build the store catalogue and customer-facing pages | Complete for pre-launch review | Homepage and catalogue show six categories, 24 research cards, proposed CAD prices, estimated landed cost and status labels. All pages keep the store clearly pre-launch; no checkout or buy buttons. |
| 4. Create the secure automation foundation | Partial | Added a server-only helper using CJ's current standard dropshipping flow: freight quote, create order, confirm order, separate balance payment, plus sandbox create/confirm/simulated-payment/test-tracking helpers. Added webhook signature helper, health endpoint and database schema. Still needed: database connection, payment checkout/webhook, durable CJ webhook route and customer email notifications. |
| 5. Deploy a separate review copy | Complete | Created a separate Vercel project and deployed the refreshed 24-product research snapshot. The latest staging build has been checked; it does not replace the existing GitHub Pages site and is not automatically synced with the GitHub branch. |
| 6. Run end-to-end sandbox tests | Blocked pending adult account setup | No CJ/payment/database credentials are configured. An adult account owner must decide whether to create/connect the required accounts and secrets before the sandbox flow can be completed. Then test CJ create → confirm → simulate-pay → test-tracking, plus payment webhook, database idempotency, emails and failure/retry cases. Sandbox does not deliver real items. |
| 7. Adult handoff for financial accounts | Handoff reached — STOP before payment setup | An eligible adult/legal guardian must now decide whether to own/manage the payment account, supplier account and required credentials, review legal/tax/refund obligations, and approve or reject the CJ wallet working-capital plan. No payment account has been created or connected. This is not approval to accept live orders. |

## Current product decision

- 24 candidates on the research catalogue.
- 18 hold for more checks.
- 6 rejected.
- 0 approved for sale.

The aim is not to list random products just to fill each category. Replace weak options before launch.

## Review copy and code branch

- GitHub branch: playform-prelaunch-build
- Review site: https://playform-prelaunch-bksrfa3fk-myousry92012-4492s-projects.vercel.app/
- Catalogue: https://playform-prelaunch-bksrfa3fk-myousry92012-4492s-projects.vercel.app/shop.html
- Health check: https://playform-prelaunch-bksrfa3fk-myousry92012-4492s-projects.vercel.app/api/health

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


## December 11 follow-up audit

- The research shortlist remains 24 candidates (18 hold, 6 reject, 0 approved). No discovery item was promoted without enough evidence.
- A filtered Canada-warehouse search found no matches across six keyword/category searches. It does not prove the full CJ catalogue has no Canadian stock; it means no relevant local-stock option was surfaced and verified.
- New discovery checks rejected a RGB mouse mat with ambiguous variant sizing and no reviews, a rechargeable rabbit/deer nightlight with a review reporting short battery life, and a heavy car trunk organizer whose generic landed cost was close to Canadian competitor pricing.
- No physical samples have been inspected. Supplier listings, inventory and reviews cannot replace hands-on quality checks.

## Exact parent handoff blocker

The pre-parent work has reached its safe stopping point. An eligible adult/legal guardian is now needed before setting up payment/supplier credentials and running full sandbox tests. Stripe states that a legal guardian must assume account ownership before a user's under-18 account can accept charges and receive payouts. The adult must also review the CJ wallet-funding exposure and the Canadian tax/refund obligations. No Stripe or CJ credentials are configured. Keep checkout and live fulfilment off.
