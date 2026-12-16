# ARVANT AI operations — parent/owner setup

The ARVANT preview branch includes a hosted 12-specialist agent worker, a Supabase Cron schedule that wakes every minute, agent schedule/task/run tables, private worker authentication through Supabase Vault, and a parent/owner AI Control Centre.

The worker is currently **paused by default**. Its health endpoint has been tested and correctly returns a paused status. It will not make AI calls until an adult parent/owner configures the required credentials and deliberately enables the controls.

## Required parent/owner setup

1. In Supabase Edge Function Secrets, add:
   - `OPENAI_API_KEY`
   - `CJ_API_KEY`
   - Optional `OPENAI_MODEL`
2. In Vercel Preview environment variables, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY` and server-only `SUPABASE_SECRET_KEY` for the owner/admin APIs.
3. Confirm the Supabase Vault entries `arvant_product_agent_url` and `arvant_product_agent_secret` exist. These are already created for the hosted worker; never copy the secret into GitHub or chat.
4. Open the Vercel Preview site and sign in to `/ai-control.html` with the approved parent/owner administrator.
5. Review the current daily AI-run cap (default 5) and increase it only after reviewing model cost and CJ API usage. The owner control allows a value from 1 to 100.
6. Enable, in order: AI model runs, scheduled runs, background agents, and Product Research draft imports. Keep customer payments, live order creation and supplier auto-pay OFF.
7. Confirm the heartbeat, scheduled jobs, queued tasks and agent runs are visible in AI Control Centre. Inspect Supabase Cron run history and Edge Function logs after activation.

## What runs in the background

Supabase Cron wakes the hosted Edge Function every minute. It enqueues due specialist tasks using the schedule table and processes at most one queued AI task per successful tick. Default cadence: Manager 5m, Product Research 60m, Customer Support 5m, Order Monitor 5m, Inventory/Pricing 30m, Social Media 6h, Website Updater 12h, Competitor and Trend Intelligence 12h, Business Analyst 12h, Security & Quality 6h, SEO 24h.

The user can close ChatGPT, the browser and the computer; the scheduler and database continue on hosted infrastructure. Successful work still depends on provider uptime, credentials, usage caps, database/network health and scheduler availability.

## Product Research

The agent searches CJ's Canada-filtered verified-warehouse catalogue, rejects incomplete or risky candidates, ranks relevance, deduplicates by supplier product ID, and adds qualifying products automatically as internal drafts. A draft is a real row in the product catalogue, but it is not visible to customers and has no retail price. Parent/owner verification is required for exact SKU/variant inventory, quality/sample, electrical/product compliance where applicable, destination shipping, complete landed cost and final retail price before publication.

## Other agent boundaries

Social Media creates drafts only. Website Updater proposes changes but does not deploy. Support and fulfilment agents do not modify tickets/orders or make delivery/refund promises. Competitor and Trend agents must clearly report when fresh evidence is unavailable. Inventory/Pricing never changes customer-facing prices. Business Analyst uses aggregate data. Security & Quality can report risks but cannot change the store's safety switches.

No agent may autonomously publish products or social posts, deploy public code, issue refunds, cancel/change orders, place supplier orders, pay suppliers, charge customers, or edit payment settings. Test orders and tracking must be visibly labelled as simulations. The checkout remains disabled until a parent/guardian finishes the adult-led payment, legal, tax, product and launch reviews.
