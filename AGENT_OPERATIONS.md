# ARVANT AI operations — parent/owner setup

## Current state

The ARVANT preview branch contains a hosted 12-specialist agent worker, a Supabase Cron job that wakes every minute, agent schedule/task/run/approval tables, private worker authentication through Supabase Vault, and a parent/owner AI Control Centre.

The Supabase Edge Function `arvant-product-agent` is deployed (version 6) and the minute Cron job is active. The worker heartbeat is reaching Supabase. The global AI controls are currently **OFF**, and the store emergency stop is **ON**. No AI runs or supplier searches have been started by the scheduler. The worker remains paused until a parent/guardian completes the configuration and deliberately enables it.

## Required parent/guardian setup

A parent/guardian must own or supervise the provider accounts and approve any paid usage. Never paste API keys or passwords into ChatGPT, GitHub or source files.

1. In **Supabase → Edge Functions → Secrets**, add `OPENAI_API_KEY`, `CJ_API_KEY`, and optional `OPENAI_MODEL`. These are used by the hosted background worker.
2. In **Vercel Preview → Project Settings → Environment Variables**, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY`, server-only `SUPABASE_SECRET_KEY`, and also `OPENAI_API_KEY` and `CJ_API_KEY` for the Vercel chatbot/manual AI endpoints. Scope them to the `arvant-background-product-agent` Preview branch. Never expose the secret key in browser code.
3. Confirm Vault entries `arvant_product_agent_url` and `arvant_product_agent_secret` exist. They are already present; never read/copy the secret into source code or chat.
4. Create/verify the parent's own Supabase Auth profile and owner role. The minor account must not be granted owner privileges.
5. Open the Preview site and sign in to `/ai-control.html` with the approved parent/owner account.
6. Review model price, CJ API terms/limits, and the daily AI-run cap (default 5; configurable 1–100).
7. Enable AI model runs, scheduled runs, background agents and Product Research draft imports deliberately. Product Research requires both OpenAI and CJ credentials. Keep customer payments, live order creation and supplier auto-pay OFF.
8. Confirm heartbeat, schedules, queued tasks and agent runs in AI Control Centre. Inspect Supabase Cron run history and Edge Function logs after activation.

## What runs in the background

Supabase Cron wakes the hosted Edge Function every minute. It enqueues due specialist tasks using the schedule table and processes at most one queued AI task per successful tick. Default cadence: Manager 5m, Product Research 60m, Customer Support 5m, Order Monitor 5m, Inventory/Pricing 30m, Social Media 6h, Website Updater 12h, Competitor and Trend Intelligence 12h, Business Analyst 12h, Security & Quality 6h, SEO 24h.

The schedule does not depend on ChatGPT, the browser or the user's computer. Provider uptime, valid credentials, usage limits, database/network health and Cron availability still affect execution. If OpenAI credentials are missing or the daily AI-run cap is reached, the worker now stops before enqueuing more recurring tasks.

## Product Research

The agent searches CJ's Canada-filtered verified-warehouse catalogue, rejects incomplete or risky candidates, ranks relevance, deduplicates by supplier product ID, and adds qualifying products automatically as internal drafts. Drafts are real rows in the product catalogue but are not visible to customers and have no retail price.

A parent/guardian must verify exact SKU/variant inventory, sample quality, product safety/compliance, destination-specific shipping and complete landed cost; set the customer price; and explicitly approve publication. The agent cannot list products publicly, set customer prices or order supplier stock.

## Other agent boundaries

Social Media creates drafts only. Website Updater proposes changes but does not deploy. Support and fulfilment agents do not modify tickets/orders or make delivery/refund promises. Competitor and Trend agents must clearly report when fresh evidence is unavailable. Inventory/Pricing never changes customer-facing prices. Business Analyst uses aggregate data. Security & Quality reports risks but cannot change store safety switches.

No agent may publish products/social posts, deploy public code, issue refunds, cancel/change orders, place supplier orders, pay suppliers, charge customers or edit payment settings. Test orders and tracking must be visibly labelled as simulations. The checkout remains disabled.
