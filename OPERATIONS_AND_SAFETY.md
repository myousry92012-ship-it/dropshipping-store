# PLAYFORM safety and incident runbook

## Initial safety posture

The database starts in this state:

- Emergency stop: ON
- New orders: OFF
- Payments: OFF
- CJ supplier auto-payment: OFF
- Chatbot: read-only support mode
- Manual review: ON
- Parent approval: not confirmed
- Per-order and daily spend limits: zero

Do not change these defaults just to make a test pass.

## Emergency stop

The parent/owner administrator can use the red button in `/admin.html`. It requires confirmation and calls the server-side admin endpoint. The endpoint sets all of the following in one control update:

1. `emergency_stop = true`
2. `new_orders_enabled = false`
3. `payments_enabled = false`
4. `auto_supplier_payment_enabled = false`
5. `chatbot_mode = 'read_only'`
6. `require_manual_review = true`

It also attempts to write a critical alert and an audit record.

### Important limitation

There is currently no live checkout, payment worker, scheduled fulfilment job, or CJ order worker in this branch. The emergency-stop endpoint changes the central safety flags; it cannot cancel an existing supplier order, reverse a payment, or stop a separate service that does not check those flags. Every future money-moving or supplier-side worker must read the current `store_controls` row immediately before each side effect and fail closed if the row cannot be read or if the stop is on.

The stop does not cancel or edit existing customer orders. Existing orders must be reviewed one by one by the parent/owner and handled using the payment processor/supplier's supported process.

There is deliberately no one-click "resume" endpoint in this prototype. A parent/owner must investigate the incident, verify outstanding orders and account balances, then explicitly reset controls in the Supabase SQL Editor. Do not resume supplier payments or new orders just by clearing the emergency flag.

## Events that should activate a stop

- Unexpected checkout/payment amount or currency.
- Duplicate order or repeated supplier purchase.
- Supplier cost, stock, product variant or shipping mismatch.
- Unknown admin access, leaked credential or suspicious customer-data access.
- Payment webhook failures, unexplained refunds or chargebacks.
- CJ API returns unclear/repeated errors.
- Tracking updates stop or report unexpected fulfilment state.
- Automation or database controls become unavailable.

## Response sequence

1. Parent/owner activates the stop.
2. Record the time, affected order IDs, provider references and observed error without storing card data or passwords.
3. Do not repeatedly retry a payment or supplier request. Check provider status first to avoid duplicate charges/orders.
4. Parent/owner checks Stripe, CJ and bank dashboards directly, using their official account sessions.
5. Existing orders are reviewed individually. Contact affected customers with verified information only.
6. Rotate any credential that may have been exposed. Removing a secret from Git history is not enough; revoke/rotate it at the provider.
7. Reconcile payments, supplier purchases, refunds, inventory and tracking before reopening.
8. Record the reason for the incident and the person who approved the restart.

## Order gate policy

The shared guard in `api/_lib/order-guards.js` is designed to require:

- Controls exist and are readable.
- Emergency stop is off.
- New orders and payments have been enabled by the parent.
- Parent approval is confirmed.
- Supplier cost is valid and below the parent-set per-order limit.
- Stock is explicitly verified and its timestamp is no older than 24 hours.
- Shipping quote exists and its timestamp is no older than 24 hours.
- Calculated gross margin meets the parent's minimum.
- Manual review is completed whenever the policy requires it.

Current status: the guard has unit tests but is not connected to a checkout/order-processing endpoint. Therefore there is no automated order approval in this branch.

## Chatbot boundaries

- Authenticated customer only; the server verifies the Supabase access token.
- Customer context is restricted to that user's own five latest orders.
- No cross-customer search, unrestricted database tools, payment credentials, supplier costs or admin controls.
- The support chat saves customer messages and creates a human-review ticket.
- If `OPENAI_API_KEY` is configured, the server can generate a restricted AI reply using only the customer's own recent order context.
- If the AI key is missing or the AI service fails, the route saves the support request and returns a clear human-review fallback; it does not pretend that AI handled the request.
- Refund, return, damaged-item, wrong-item and shipping complaints are routed for human review.
- It cannot issue a refund, cancel/edit an order, change a delivery address, create a CJ order, pay a supplier or claim an action completed when it has not.
- Never ask customers for card numbers or passwords.

## Release requirements

A production release is blocked until the parent/owner has reviewed and tested authentication, row-level security, logs, monitoring, privacy policy, customer terms, refunds/returns, tax treatment, product compliance, supplier delivery and chargeback handling. Use dummy accounts and sandbox services only. Live funds and supplier orders require separate explicit parent approval.
