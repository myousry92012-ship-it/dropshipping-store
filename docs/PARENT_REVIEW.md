# PLAYFORM — Parent review

## Project summary

PLAYFORM is a pre-launch Canadian ecommerce project. The current code branch contains a storefront refresh and research catalogue with 24 possible supplier products across Gaming, Phone & Tech, Room, Kitchen, Car, and Outdoor & Travel.

The main GitHub Pages website has not been changed. The work is on a separate GitHub branch called playform-prelaunch-build and a separate Vercel review project.

No samples or inventory have been purchased. The website does not accept orders or payments.

## What supplier research found

- 24 product variants researched with CJ supplier costs, weights, variant IDs and sample shipping estimates to Canada.
- 18 products are on hold for further quality, stock, compliance, shipping or competitor checks.
- 6 are rejected because of low-value shipping economics, weak reviews, unclear variant data or poor price competitiveness.
- 0 products are approved for sale.

The research report is docs/PRODUCT_RESEARCH.md. The step-by-step state is docs/PROJECT_STATUS.md. Six new candidates were added: thumbstick caps, rabbit touch light, 3-piece utensil rest, faucet-mounted sink rack, 2-piece seat-gap filler and magnetic windshield cover. All six remain on hold.

## Intended automation

1. Customer pays through a hosted payment provider.
2. PLAYFORM verifies the payment provider's signed webhook and stores the event once.
3. Server recalculates freight for the exact CJ variant and destination postal code.
4. Server creates and confirms a normal CJ dropshipping order.
5. Server pays the CJ order using the CJ wallet balance, once only.
6. CJ status/tracking updates are stored and sent to the customer.

The API foundation exists in code, but no payment provider or database is connected, no API key is configured, and no real supplier order has been placed.

## Costs and cash-flow risk

The catalogue's contribution figures are planning estimates, not net profit. Taxes, customs/duties, refunds, returns, replacements, advertising, chargebacks and customer support are not included.

The CJ wallet needs sufficient balance for supplier cost and shipping. Customer card payments may not become withdrawable before CJ requires the supplier payment. The project therefore still needs a realistic cash-flow plan before accepting orders.

## When parent involvement is needed

Parent/guardian involvement is reserved for the financial-account stage, which is now the next handoff:
- before payment/supplier credentials and end-to-end sandbox testing, the legally eligible adult must own/administer payment accounts where the provider requires an adult;
- review the store's tax, refund, privacy and consumer obligations;
- approve or reject the CJ wallet funding and the amount of working balance at risk;
- after sandbox tests and product checks pass, separately approve or reject activation of real payments and live supplier ordering.

A parent does not need to set up payment accounts merely to inspect the research catalogue. However, an adult is required now before connecting financial accounts or proceeding to the full payment/supplier sandbox tests. Keep checkout disabled.


## Final handoff gate — adult account owner required

The next stage is not simply adding a card form to the website. It involves a legally eligible adult taking responsibility for payment accounts, supplier funding and business administration.

### Payment account ownership

Stripe's current policy says a user under 18 needs a legal guardian to assume the Stripe account owner role before the account can accept charges or transfer funds to a bank account. The adult must complete Stripe's identity/verification steps themselves and own/manage the account as required. Do not use false birth dates or try to bypass account checks.

Official Stripe age policy: https://support.stripe.com/questions/age-requirement-to-create-a-stripe-account

### First-payout and CJ wallet cash-flow risk

Stripe says the first payout in Canada is delayed by 7 business days in many cases; after that the normal payout timing is generally 3 business days. Verification, risk review or the account's own schedule may make it longer.

Official Stripe payout timing: https://support.stripe.com/questions/default-payout-speeds-in-europe-and-canada

CJ's normal dropshipping order must be paid from the CJ wallet separately from the customer's card payment. Therefore:
- A customer payment does not mean the money is immediately available to pay CJ.
- The adult must decide whether to maintain a working balance in CJ, use a deliberately delayed order/fulfilment policy, or not launch until payout timing and supplier payment timing can be reconciled.
- A true zero-cash, same-day automated fulfilment promise cannot be made on the current setup.
- Do not accept customer orders until there is a funded, approved cash-flow plan and an adult accepts the maximum amount that could be at risk.

### Canadian tax and operating obligations

CRA's current guidance says most businesses are small suppliers while taxable supplies do not exceed CA$30,000 over four consecutive calendar quarters; exceeding CA$30,000 in a single calendar quarter can trigger registration and charging GST/HST on the sale that crosses the threshold. The rules have additional details and exceptions, so the adult should confirm the actual seller, associated-person revenue, registration date and obligations with CRA or an accountant before launch.

Official CRA guidance: https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/when-register-charge.html

The adult should also review provincial/federal business registration, privacy, consumer-protection, shipping, returns/refunds and record-keeping obligations before taking orders.

### What is and is not ready

Ready for adult review:
- Research catalogue and customer-facing pre-launch site.
- Draft CJ API create/confirm/pay helpers with live fulfilment disabled by default.
- CJ webhook signature verification helper.
- Database schema draft.
- Written automated order/tracking workflow and cash-flow risk summary.

Not ready for launch:
- No product has passed all approval gates; all 24 remain research-only (18 hold, 6 reject).
- No sample has been physically inspected.
- No exact customer-postal-code freight quote or final tax-inclusive pricing has been approved.
- No hosted checkout endpoint or verified payment webhook is connected.
- No live database is provisioned or schema deployed.
- No CJ or payment-provider API credentials are configured.
- End-to-end CJ sandbox tests and real email/tracking notifications are not complete.
- No live order has been created and no money has been charged.

### Adult setup sequence

1. Adult decides whether they are willing to be the actual account owner and responsible operator. If not, the store stays a demo.
2. Adult reviews business/tax, privacy, refund/return and consumer obligations and confirms the permitted business structure.
3. Adult reviews the cash-flow model and explicitly accepts or rejects the working-capital amount needed for CJ wallet charges and payout delays.
4. Only then, adult sets up/owns the eligible payment account and supplier account if required by their terms, and controls the credentials.
5. Connect server-side credentials and database. Never put secrets in browser JavaScript or GitHub.
6. Complete hosted checkout, signed webhook, idempotent database writes, CJ sandbox tests, tracking updates and notification tests.
7. Adult reviews the results and explicitly approves any live activation. Until that separate approval, keep checkout and live fulfilment disabled.


## Demonstrate the automation before connecting accounts

Open the staging website and choose **Automation demo** in the navigation, or go directly to `/automation-demo.html`.

Ask the parent to run all four buttons:
1. **Run successful order** — shows the full simulated path from payment verification to tracking notification.
2. **Test duplicate webhook** — shows why repeated payment-provider notifications must not create two supplier orders.
3. **Test invalid payment signature** — demonstrates that an untrusted payment event is rejected before fulfilment.
4. **Test supplier payment failure** — demonstrates that a supplier-payment problem stops dispatch/tracking notification and is flagged for reconciliation.

The page returns a server-side trace and a JSON response. The Node test suite is run with `npm test`. The GitHub Actions quality workflow has also completed successfully, including all six unit tests and JavaScript syntax checks.

**Be clear when demonstrating:** these are executable server-side simulations, not actual Stripe or CJ account transactions. They do not collect card information, contact CJ, spend money, create real shipping labels or send email. That allows the workflow and its safety behaviour to be shown before any payment credentials or supplier-account access are connected.

## What is needed for real provider sandbox testing

The next integration stage uses test credentials only:
- Stripe restricted to a test-mode secret key and a test webhook signing secret.
- CJ API access token with all supplier order creation explicitly set to `isSandbox=1`.
- A persistent PostgreSQL connection for durable order/event idempotency.
- Email test/preview mode for customer notification checks.

Do not add live Stripe keys, switch CJ to live order mode, add real products to checkout, or enable `LIVE_FULFILLMENT_ENABLED` as part of a parent demonstration. The store currently has zero approved products.


### Verified staging link

Parent-facing automation demo: https://playform-prelaunch-myousry92012-4492s-projects.vercel.app/automation-demo.html

The success, duplicate-event, invalid-signature and supplier-payment-failure scenarios were smoke-tested against the deployed server endpoint. These are synthetic demo events and do not touch actual payment, supplier or customer accounts.
