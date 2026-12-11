# PLAYFORM — Order automation blueprint

## Goal

After a customer's payment is confirmed by a signed payment-provider webhook, PLAYFORM should create the corresponding CJ order, pay CJ from the CJ account balance, receive CJ order/logistics changes, and send tracking to the customer. The current repository contains a guarded CJ API helper and an order/webhook schema draft. **It does not yet process live payments or create live CJ orders.**

## Intended architecture

1. **Storefront** — current HTML/CSS/JavaScript pages and 18-candidate research catalogue. Checkout remains disabled.
2. **Hosted checkout** — a payment provider owned and administered by an eligible adult. Card data remains with the provider; PLAYFORM should never store card numbers/CVV.
3. **Payment webhook** — verifies the provider's signed event on the server; never trust a redirect or browser-supplied "paid" value.
4. **Order database** — persist order state and unique payment event IDs before supplier fulfilment. The schema draft is in `database/schema.sql`.
5. **CJ freight quote** — recalculate shipping for exact CJ variant IDs, quantities, destination country and customer postal code. Select a current returned logistics method, not a hardcoded guessed method.
6. **CJ order creation and supplier payment** — call CJ's order API only after payment has been verified and the store order has been locked against duplicate processing.
7. **Tracking** — receive CJ logistics updates, persist them idempotently, then send tracking links/status messages to customers.

## CJ API behaviour verified against current CJ API v2.0 documentation

### Creating a standard dropshipping order

Endpoint: `POST /shopping/order/createOrderV2`

- `payType=2`: create the order and pay from the CJ account balance through the order flow.
- `payType=3`: create the order without initiating payment, then call the balance-payment endpoint separately if/when payment is approved.
- `isSandbox=1`: simulated order/payment only. CJ explicitly states sandbox orders do not create real charges, real logistics or fulfilment.
- The `logisticName` should be a method returned by the current freight calculation for that exact order.
- Products are sent as CJ variant IDs (`vid`), quantities and stable store line-item IDs.
- Use a unique store `orderNumber`. CJ's response includes the CJ order ID, order number, product amount, postage amount and order status.

CJ references:
- Create Order V2: https://developers.cjdropshipping.com/en/api/api2/api/shopping.html
- Freight calculation: https://developers.cjdropshipping.com/en/api/api2/api/logistic.html
- Balance payment: https://developers.cjdropshipping.com/en/api/api2/api/shopping.html

The helper `lib/cj-api.js` implements:
- exact-variant freight calculation including an optional postal code;
- real order creation locked behind `LIVE_FULFILLMENT_ENABLED=true`, `CJ_SANDBOX=false`, a verified payment and an idempotency confirmation;
- a separate sandbox order helper using `isSandbox=1`.

### CJ tracking webhook

CJ webhook requirements in the current documentation:
- public HTTPS callback, POST JSON;
- request header `sign` is Base64(HMAC-SHA256(secret = the API account's openId, message = raw JSON request body));
- use the `messageId` as a deduplication key;
- persist a validated event durably before acknowledging it;
- return HTTP 200 within 3 seconds. CJ states failed pushes are not resent, so webhook handling must be reliable and idempotent.

`lib/cj-webhook.js` contains raw-body signature verification. The actual callback route is deliberately not registered until a persistent database is connected and the event processing has been tested.

CJ webhook reference: https://developers.cjdropshipping.com/en/api/api2/api/webhook.html

## Security and duplicate-order controls

- Never put CJ or payment-provider secrets in HTML, browser JavaScript, GitHub commits or public environment variables.
- Only the server can call CJ. Never trust item prices, postage or payment status submitted by the browser.
- Verify payment-provider webhook signatures before fulfilment.
- Store unique payment event IDs and unique store order numbers before calling CJ; retries must not create duplicate supplier orders.
- Keep live fulfilment disabled until the payment provider, database, CJ credentials and final postal-code freight are configured and sandbox tests pass.
- Store only necessary customer data. Never log full address/phone data, card details or credentials.
- If payment status or supplier creation is uncertain, stop for reconciliation; do not blindly retry a supplier payment.
- CJ wallet balance must be sufficient for item cost and postage. Customer payouts and CJ supplier charges are separate cash flows.

## Current implementation boundary

Implemented on the build branch:
- `lib/cj-api.js`: CJ freight helper, guarded live-order helper, sandbox-order helper.
- `lib/cj-webhook.js`: CJ HMAC signature verification.
- `api/health.js`: safe pre-launch readiness endpoint.
- `database/schema.sql`: draft order and webhook-event schema.
- `.env.example`: server-only environment variable names and safe default flags.

Not yet implemented/configured:
- payment checkout and verified payment webhook;
- provisioned production database and migrations;
- CJ webhook callback route plus customer email notifications;
- live Vercel GitHub connection (the Vercel account currently reports no GitHub Login Connection);
- CJ sandbox round-trip using a real API credential;
- production supplier order flow.

Do not enable live fulfilment until all of the above are complete and an adult account owner has reviewed the final financial and account setup.
