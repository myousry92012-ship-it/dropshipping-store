# PLAYFORM — Order automation blueprint

## Goal

After a customer's payment is successfully confirmed, PLAYFORM should automatically create the corresponding CJ order, pay CJ from the CJ account balance (when authorised and funded), receive order/tracking updates, and send those updates to the customer.

## Intended architecture

1. **Storefront** — current HTML/CSS/JavaScript site. Checkout remains disabled in pre-launch.
2. **Hosted checkout** — Stripe Checkout or another adult-owned Canadian payment account. Card details stay with the payment provider; PLAYFORM never stores card numbers.
3. **Server-side webhook** — verifies the payment provider's signed event. It must never trust a browser redirect or a client-side "paid" flag.
4. **Order database** — stores the store order ID, provider payment ID, order state, CJ order ID, tracking number and notification state. A unique constraint on the payment event/order ID prevents duplicate fulfilment.
5. **CJ API** — server-only credentials. Calculate freight for the exact product variants and customer postal code, choose a returned Canadian logistics option, then create the CJ order.
6. **CJ balance payment** — after successful customer payment, the backend can use CJ's documented balance-payment flow. The CJ wallet must have enough funds before the supplier order is paid.
7. **Tracking webhooks** — CJ pushes logistics/order changes to a public HTTPS endpoint. The backend updates the database and sends the customer a tracking email.

## Verified CJ API capabilities

The current CJ API v2.0 documentation describes:
- Authentication with an API key/access token; access tokens and refresh tokens are intended to be stored server-side.
- Freight calculation at `/logistic/freightCalculate` and more detailed freight calculation at `/logistic/freightCalculateTip`.
- Order creation at `/shopping/order/createOrderV2`. `payType=2` uses CJ balance; `payType=3` creates the order without initiating payment, then the balance-payment endpoint can be called separately.
- Order and logistics webhooks, including tracking-number changes and tracking-event updates.

References:
- CJ authentication: https://developers.cjdropshipping.com/en/api/api2/api/auth.html
- CJ order/payment APIs: https://developers.cjdropshipping.com/en/api/api2/api/shopping.html
- CJ logistics/freight APIs: https://developers.cjdropshipping.com/en/api/api2/api/logistic.html
- CJ webhook API: https://developers.cjdropshipping.com/en/api/api2/api/webhook.html

## Security and duplicate-order controls

- Never put CJ or payment-provider secrets in JavaScript, HTML, GitHub commits or public environment variables.
- Only the server can call CJ. The browser sends a product/quantity selection, never supplier prices or a "paid=true" flag.
- Use server-calculated product prices and freight. Validate destination country and address fields.
- Verify Stripe/payment webhook signatures.
- Persist webhook event IDs and store order IDs with unique constraints before calling CJ. Retried webhooks must not create a second supplier order.
- Keep fulfilment off until every required environment variable is set and an adult account owner has reviewed it.
- Log request IDs and order status transitions, but never log customer addresses, phone numbers, payment secrets or full tokens.
- Never send a real order or deduct CJ balance during testing. Use CJ's sandbox flow first.

## Current implementation boundary

The repository can contain the server-side CJ request helper and a health/readiness endpoint before payments are configured. The checkout endpoint, payment webhook and real automatic CJ order creation must remain disabled until:
- an adult is the payment-account owner and completes provider verification;
- the CJ API credentials are stored as Vercel server-side secrets;
- a persistent order database is connected;
- freight has been recalculated for real destination postal codes;
- the CJ sandbox flow has passed.

The final production activation must be a deliberate adult-approved step. A failed/duplicate/uncertain payment event must stop for reconciliation, not blindly retry a supplier charge.
