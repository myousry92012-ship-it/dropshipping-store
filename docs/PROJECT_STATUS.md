# PLAYFORM — build status and remaining pre-payment steps

Updated: December 11, 2026 — additional discovery audit and Canada-warehouse search

## Step-by-step status

| Step | Status | What is done / what remains |
|---|---|---|
| 1. Audit current website and repository | Complete | Reviewed the existing GitHub Pages HTML/CSS/JS. Preserved the main branch and created a separate build branch. |
| 2. Research 3–5 candidates in each of six categories | First pass complete; product approval blocked | 24 CJ variants remain in the shortlist across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel. Follow-up discovery candidates were excluded where variants, reviews, battery performance, stock or landed economics were weak. A filtered Canada-warehouse search returned no matches in six category queries. 18 remain on hold and 6 are rejected; none are approved for sale. No samples have been physically inspected. |
| 3. Build the store catalogue and customer-facing pages | Complete for pre-launch review | Homepage and catalogue show six categories, 24 research cards, proposed CAD prices, estimated landed cost and status labels. All pages keep the store clearly pre-launch; no checkout or buy buttons. |
| 4. Build and demonstrate the order automation | Demo workflow complete; provider integration pending | Added a server-side demo endpoint and parent-facing dashboard with successful-order, duplicate-webhook, invalid-signature and supplier-payment-failure scenarios. The demo contains no external calls or money movement. Existing CJ sandbox helpers, webhook-signature helper and database schema remain the foundations for the real provider connection. Stripe test checkout, persistent database processing, CJ sandbox API calls and customer email delivery still require adult-owned credentials and setup. |
| 5. Deploy a separate review copy | Complete | Created a separate Vercel project and deployed the refreshed 24-product research snapshot. The latest staging build has been checked; it does not replace the existing GitHub Pages site and is not automatically synced with the GitHub branch. |
| 6. Run automated tests | Demo unit tests pass; external sandbox tests pending | Six Node tests pass for signature verification, successful workflow, duplicate event handling, invalid signature rejection, supplier-payment failure and invalid scenario handling. The Stripe/CJ provider sandbox and database end-to-end tests cannot run until an adult connects the test credentials and database. |
| 7. Adult handoff for financial accounts | Handoff reached — STOP before payment setup | An eligible adult/legal guardian must now decide whether to own/manage the payment account, supplier account and required credentials, review legal/tax/refund obligations, and approve or reject the CJ wallet working-capital plan. No payment account has been created or connected. This is not approval to accept live orders. |

## Current product decision

- 24 candidates on the research catalogue.
- 18 hold for more checks.
- 6 rejected.
- 0 approved for sale.

The aim is not to list random products just to fill each category. Replace weak options before launch.

## Review copy and code branch

- GitHub branch: playform-prelaunch-build
- Review site: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/
- Catalogue: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/shop.html
- Health check: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/api/health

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


## Parent demonstration ready

- Open `automation-demo.html` from the staging navigation.
- Run all four scenarios: successful simulated order, duplicate webhook, invalid signature, supplier payment failure.
- Each scenario calls the server-side `/api/demo/workflow` function and renders the returned trace.
- The repository test suite is `npm test`; six tests passed locally on December 11, 2026.
- The demo performs no external Stripe/CJ calls, does not store orders, send email or move money. It is for demonstrating workflow logic and failure controls. Real Stripe test checkout and CJ sandbox testing remain pending adult account credentials and a persistent database.


## Latest staging and CI verification

- Staging preview: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/
- Automation demo: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/automation-demo.html
- Read-only smoke-test API: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/api/demo/workflow?scenario=success
- The staging page and health endpoint returned HTTP 200.
- All four read-only server demo scenarios returned HTTP 200 with the expected final states.
- GitHub Actions workflow `PLAYFORM quality checks` completed successfully for commit `ebe4f255e0322b284f73600af6ec5210d9f677fe`: all six unit tests and all three JavaScript syntax checks passed.
- The latest browser buttons now call the verified GET demo endpoint; the refreshed staging snapshot is being published separately from the GitHub branch.
