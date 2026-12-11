# PLAYFORM — Parent review

## What the project currently contains

PLAYFORM is a pre-launch online retail project and responsive storefront. Its research catalogue has 18 candidates across six categories:
- Gaming
- Phone & Tech
- Room
- Kitchen
- Car
- Outdoor & Travel

The existing GitHub Pages site has not been replaced. The new work is on a separate Git branch called `playform-prelaunch-build`, so the original `main` site remains unchanged until the changes are reviewed and merged.

No samples or inventory have been purchased. The research and website work uses free tools. The site does not accept orders or payments.

## What the supplier research found

The first 18 items have CJ product/variant IDs, item prices, sample freight quotes to Canada, proposed CAD prices and an illustrative contribution estimate after an online domestic-card fee.

The review/stock audit currently marks:
- **12 products on hold** for more checks.
- **6 rejected** due to weak value, serious product feedback, unclear variants or poor price competitiveness.
- **0 approved for sale** yet.

Important findings:
- Some product freight costs are as high as or higher than the supplier item cost.
- The phone stand has only six CJ reviews and one quality complaint.
- The motion-sensor light has 121 reviews, mostly positive, but the selected variant showed China factory stock only.
- The car magnetic mount has multiple one-star complaints about missing parts and weak magnets/adhesive.
- The oil sprayer has a newer report of breakage and is more expensive landed than several Canadian retail alternatives.
- The galaxy projector and small pasta measurer do not look competitive once delivery is included.

This is why the catalogue is marked **research only**. The product pool needs replacements and more verification before any items are offered.

## Planned automatic order flow

1. Customer checks out through an adult-owned hosted payment provider.
2. Payment provider sends a signed payment-confirmation webhook.
3. PLAYFORM verifies and records the payment event in its database, preventing duplicate fulfilment.
4. Backend calculates live shipping for the customer's exact address and selected CJ variants.
5. Backend submits the order to CJ using the chosen shipping route.
6. CJ supplier cost and shipping are paid from the CJ account balance.
7. CJ tracking updates are stored and shared with the customer.

The repository now has a CJ API helper, a CJ webhook-signature verifier, a health/readiness endpoint and a draft database schema. It does **not** yet accept payments, process customer orders or send live supplier orders.

## What must happen before launch

- Replace weak or rejected candidates with stronger products and recheck exact variants/reviews.
- Confirm final destination shipping prices for Canada, including Newfoundland postal codes, before publishing delivery promises.
- Verify product compliance, returns/refunds and all business obligations.
- Connect a persistent order database.
- Finish and sandbox-test the payment and CJ webhook flow.
- Decide which adult will legally own and manage the payment/business accounts.
- Agree how much money must be kept available in the CJ wallet to cover supplier orders before customer payouts become withdrawable.

## Parent involvement

A parent or guardian is needed at the final financial-account stage, not to review this research. They would need to own/manage any payment account that requires an adult, review the cash-flow risk, and approve any transition to real customer orders. Until then, checkout and real fulfilment remain disabled.

No money is required to inspect this project and the research report.
