# ARVANT — marketplace preview

ARVANT is a pre-launch, multi-department ecommerce marketplace prototype with a customer storefront, product catalogue, cart preview, account/support areas, owner dashboard and hosted AI operations.

## Preview and code

- Storefront preview is deployed from the `arvant-background-product-agent` branch.
- Source repository: `myousry92012-ship-it/dropshipping-store`.
- The background workforce and product discovery setup is described in `BACKGROUND_PRODUCT_AGENT.md` and `AGENT_OPERATIONS.md`.

## Hosted AI workforce

A Supabase Cron job wakes the hosted Edge Function every minute. It schedules 12 specialists at different intervals and stores their tasks and reports in Supabase. Product Research can search CJ's supplier catalogue and automatically add approved-relevance candidates to the internal product catalogue as drafts. Drafts do not become public listings automatically.

The AI workforce is paused by default. An adult parent/owner must configure OpenAI and CJ credentials, review cost limits and enable the controls in `/ai-control.html`. The scheduler continues independently of the user's computer once correctly configured.

## Testing and launch boundaries

This branch is a preview, not a live store. Payments, real customer order creation, supplier order placement and supplier auto-pay are disabled. Any future order/tracking simulation must be visibly marked as a demo. Product publication requires parent/owner verification of exact variants, quality, stock, destination shipping, product compliance, landed cost and pricing.

See `BACKEND_SETUP.md`, `BACKGROUND_PRODUCT_AGENT.md` and `OPERATIONS_AND_SAFETY.md` before making any live account or launch changes.
