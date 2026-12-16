# ARVANT background product discovery

## What it does

A Supabase Cron job invokes the Supabase Edge Function `arvant-product-agent` every minute. The hosted Edge Function:

1. Verifies a server-only shared secret.
2. Exits unless the owner has enabled AI runs, scheduled runs and product discovery.
3. Uses a database lease to prevent overlapping runs.
4. Rotates through eight desk/gaming accessory search terms.
5. Searches the CJ catalogue for Canada-filtered, verified-warehouse candidates.
6. Rejects missing SKUs, invalid images, zero/implausible costs, low aggregate stock and risky product categories.
7. Uses the configured AI model to rank relevance.
8. Adds new matches to the Supabase product catalogue as **drafts** and records an agent task/run report.
9. Never sets a retail price, verifies final variant stock, publishes a product, creates a customer order or pays a supplier.

The public catalogue continues to show only products that a parent/owner has approved and whose stock and shipping checks are fresh. Drafts appear in the owner product dashboard.

## Required owner setup

A parent/guardian must complete these steps in the ARVANT Supabase project:

1. Apply the original migrations in timestamp order, then `20261216000100_arvant_background_product_agent.sql`.
2. Set Supabase Edge Function secrets `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), `CJ_API_KEY`, `OPENAI_API_KEY`, and a long random `ARVANT_CRON_SECRET`. Keep all secrets server-side. These do not belong in browser code or GitHub.
3. In Supabase Vault, save two secrets:
   - `arvant_product_agent_url`: `https://tfbamcajwynoqejzehmu.supabase.co/functions/v1/arvant-product-agent`
   - `arvant_product_agent_secret`: the same value as `ARVANT_CRON_SECRET`
4. Confirm the cron job exists and inspect `cron.job_run_details` for successful invocations.
5. In the owner AI Control Centre, enable AI runs, scheduled runs and product discovery only after reviewing model costs and CJ API usage.

The minute schedule is hosted in Supabase Postgres, so it continues when the browser, ChatGPT and the user's computer are closed. The product-discovery switch and AI-run switch are both OFF by default. Runs may still be delayed by provider availability, rate limits, database/network issues or account limits; a one-minute schedule is not a guarantee of one successful product addition every minute.

## Safety

- The scanner can create draft candidates only.
- It cannot publish, set retail prices, change existing product prices, place supplier orders, pay suppliers, issue refunds or change checkout settings.
- A supplier search result is not proof of exact variant stock, shipping to a customer's postal code, quality, compliance or profitability.
- The owner must inspect the exact variant and sample, verify Canadian shipping and landed cost, set the price and explicitly approve publication.
- The daily AI-run limit in `agent_controls` is enforced.
- Disable `product_discovery_enabled` or unschedule `arvant-product-discovery-minute` to pause the worker.
