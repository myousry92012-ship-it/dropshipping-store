# PLAYFORM — CJ automatic order and tracking blueprint

## Target customer flow

1. A customer places an order through the PLAYFORM checkout.
2. A payment provider sends a signed "payment successful" event to our server.
3. PLAYFORM verifies the signature, checks the amount/currency against its server-side order record, and records the event once.
4. The server checks the exact CJ variant stock and recalculates freight for the selected origin country and customer's postal code.
5. PLAYFORM creates a normal CJ dropshipping order, then confirms it.
6. PLAYFORM pays the CJ order from the CJ balance after the database has recorded the CJ order ID and locked the payment action against retries.
7. CJ sends status/tracking updates. PLAYFORM stores the change and emails the tracking information to the customer.

## Current verified CJ API flow for normal dropshipping

This store uses CJ's standard dropshipping order API, not CJ's separate private-inventory API.

### 1. Freight quote

- Endpoint: POST /logistic/freightCalculate.
- Required: startCountryCode, endCountryCode and product variant IDs/quantities.
- Optional: delivery ZIP/postal code, house number and other fields.
- The response contains available logisticName values, sample costs and transit-time ranges.
- The server must use the actual origin country currently holding the selected variant. It must not assume China if a selected warehouse is in another country.
- At checkout, always calculate freight again for the actual postal code; the catalogue quotes are only research samples.

Official CJ docs: https://developers.cjdropshipping.com/en/api/api2/api/logistic.html

### 2. Create and confirm the normal dropshipping order

- Endpoint: POST /shopping/order/createOrder.
- Required fields include orderNumber, customer shipping fields, fromCountryCode, the exact logisticName, and a products list.
- Each product row uses the CJ vid, integer quantity, and shippingName.
- isSandbox=1 creates a simulated sandbox order. The standard order-create API does not take the payType field shown in the private-inventory API.
- New orders start as CREATED; call PATCH /shopping/order/confirmOrder with the returned order ID to confirm it. The documented status then becomes UNPAID.

Official CJ docs: https://developers.cjdropshipping.com/en/api/api2/api/shopping_new.html

### 3. Pay the normal dropshipping order from CJ balance

- Endpoint: POST /shopping/pay/payBalanceV2.
- For a standard dropshipping order, pass shipmentOrderId and omit orderType. The current CJ documentation says the default (no orderType) is the normal dropshipping-order balance-payment flow.
- The separate private-inventory flow uses orderType=9; do not mix that with this store's normal dropshipping flow.
- CJ wallet balance must be sufficient for the full supplier cost and postage.
- Payment must be a one-time, durably locked action. If a request times out with an uncertain result, reconcile the CJ order/payment status before retrying.

Official CJ docs: https://developers.cjdropshipping.com/en/api/api2/api/shopping.html

### 4. Sandbox testing

- Create an order using isSandbox=1.
- Call POST /shopping/sandbox/simulatePay with the sandbox order ID to simulate payment.
- Use POST /shopping/sandbox/updateTrackNumber to put a test tracking value on that sandbox order and test PLAYFORM's tracking update handling.
- CJ documents that sandbox actions do not create real charges, shipping labels, logistics or fulfillment. They test the software path, not actual delivery.

Official CJ docs: https://developers.cjdropshipping.com/en/api/api2/api/shopping_new.html

## CJ webhook validation

The current CJ webhook documentation requires:
- Public HTTPS callback.
- Read the raw JSON request body before parsing it.
- Verify the sign header as Base64(HMAC-SHA256(secret = the API account's openId, message = raw request body)).
- Use messageId as an idempotency key; a message may be delivered more than once.
- Return HTTP 200 within three seconds. CJ says failed pushes are not resent and continuous failures can cause automatic closure.

The helper lib/cj-webhook.js implements raw-body signature verification, but a durable callback route still needs to be added and tested with a database.

Official CJ docs: https://developers.cjdropshipping.com/en/api/api2/api/webhook.html

## What the repository currently implements

- lib/cj-api.js: freight quote helper; guarded standard dropshipping order creation and confirmation; separate balance-payment helper; sandbox create/simulate-pay/test-tracking helpers.
- lib/cj-webhook.js: CJ HMAC signature verification helper.
- api/health.js: reports readiness without exposing secrets.
- database/schema.sql: PostgreSQL order and webhook-event table draft.
- .env.example: required server-only variable names; live fulfilment defaults off; sandbox defaults on.

## Still required before real orders

- Create/connect a persistent database and deploy its schema.
- Build the hosted checkout session endpoint and signed payment webhook.
- Add a CJ webhook route and durable idempotent processing.
- Add customer email/tracking notifications.
- Add order reconciliation logic for timeouts, stock failures and refunds.
- Configure CJ API credentials as Vercel server-only secrets.
- Run the full CJ sandbox create → confirm → simulate-pay → test-tracking flow.
- Test actual postal-code freight and check the CJ wallet funding requirement.
- Have an adult account owner complete payment-provider verification and approve the financial setup.
- Keep LIVE_FULFILLMENT_ENABLED=false until all checks pass and an adult approves the switch.

No payment account has been configured, no real order has been created, and no CJ balance has been charged.


## Current implementation boundary — December 11, 2026

The repository currently contains the guarded CJ freight/order/payment helpers, CJ webhook signature verification and a draft PostgreSQL schema. It does **not** yet contain a hosted Stripe Checkout route, a verified Stripe payment-webhook route, a live database connection, a customer order persistence workflow, an email sender or an end-to-end tested fulfilment orchestrator. The public health endpoint reports checkout disabled, and no secrets are configured.

Do not describe the order flow as fully automated until the following are all built and tested:
- Server-side product allow-list with approved variants and fixed CAD amounts (never accept product title or price from the browser).
- Hosted Stripe Checkout Session creation from server-defined items.
- Raw-body Stripe signature verification, checking the paid status, amount, currency and order metadata against a server-side order record.
- Durable unique event IDs and transactional order locks in PostgreSQL.
- Exact destination-postal-code CJ freight calculation and current inventory recheck.
- Create/confirm supplier order; store the CJ order ID before attempting the one-time CJ balance payment.
- Reconcile ambiguous timeouts before any retry; never risk duplicate supplier orders or charges.
- CJ tracking webhook/status sync and customer emails.
- Sandbox test suite covering duplicate payment events, unpaid sessions, wrong amount/currency, out-of-stock variants, shipping quote changes, CJ create/confirm/payment failures and duplicate tracking events.

Stripe's Checkout documentation instructs integrations to create a Checkout Session on a server endpoint and to use asynchronous payment events/webhooks to trigger fulfilment instead of trusting the browser's success-page redirect. Official example: https://docs.stripe.com/payments/existing-customers?platform=web&ui=stripe-hosted

## Adult-owned account stage

Stripe requires a legal guardian to assume account ownership for an under-18 account before it can accept charges or transfer funds. The first Canadian payout is generally delayed by 7 business days; subsequent payouts are generally 3 business days, subject to account eligibility. This means the supplier wallet may have to be funded before the first customer payout becomes available.

Official references:
- https://support.stripe.com/questions/age-requirement-to-create-a-stripe-account
- https://support.stripe.com/questions/default-payout-speeds-in-europe-and-canada

The CJ wallet requirement, payout delay and a realistic working-capital plan must be approved by the adult before live orders. Keep `LIVE_FULFILLMENT_ENABLED=false` and `CJ_SANDBOX=true` until the end-to-end sandbox path passes and the adult separately approves launch.


## Parent-facing automation demo — added December 11, 2026

Open `/automation-demo.html` on the staging site. It calls the server-side `POST /api/demo/workflow` endpoint and displays an event-by-event trace.

Available scenarios:
- Successful simulated order: synthetic payment event → signature verification → event-ID de-duplication → sample stock check → sample freight estimate → simulated CJ order creation and confirmation → simulated CJ wallet-payment step → sample tracking reference → notification preview.
- Duplicate payment event: replays the same event ID inside the same test run and shows that the second delivery is ignored.
- Invalid payment signature: rejects the payment event and skips supplier-order creation.
- Supplier-payment failure: stops after the simulated supplier order is confirmed, flags the order for reconciliation, and does not prepare a dispatch notification.

The endpoint uses Node's HMAC functions to sign and verify its own synthetic demo event. It does not call Stripe, CJdropshipping, a bank, an email provider or a carrier. It does not store an order in a database. All amounts, inventory, freight, supplier IDs and tracking references displayed in this page are test fixtures only.

Run automated unit tests from the repository root with `npm test`. The tests cover signature verification, successful flow, duplicate event, invalid signature, supplier payment failure and invalid scenario input.

### Important boundary

This is a genuine executable server-side workflow demonstration, but it is **not** a live or third-party sandbox integration. Real Stripe test checkout and CJ sandbox calls still require the adult-owned credentials, a connected Postgres database and a separate integration test suite. The test demo is designed to prove the sequence and safety gates without asking the parent to risk money or place a real supplier order.
