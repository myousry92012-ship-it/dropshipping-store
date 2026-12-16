# ARVANT hosted 24/7 agent workforce

## Architecture and current state

- Supabase Cron is configured to invoke the hosted Edge Function `arvant-product-agent` every minute.
- The worker authenticates against a random secret held in Supabase Vault, uses a database lock to avoid overlapping runs, and records a heartbeat.
- The worker can schedule and dispatch all 12 specialists below. The schedule table is in Supabase; it does not depend on a browser, ChatGPT session or the user's computer.
- Global switches remain OFF until the parent/owner configures integrations and enables them.
- One queued AI task is processed per successful worker tick, subject to the daily AI-run cap. The default cap is 5 AI runs per 24 hours. The owner may adjust the cap from 1 to 100 after reviewing cost and provider limits.

## Specialist schedule

| Specialist | Default interval |
|---|---:|
| Manager Agent | 5 minutes |
| Product Research | 60 minutes |
| Customer Support | 5 minutes |
| Order & Fulfilment Monitor | 5 minutes |
| Inventory & Pricing | 30 minutes |
| Social Media | 6 hours |
| Website Updater | 12 hours |
| Competitor Intelligence | 12 hours |
| Trend Intelligence | 12 hours |
| Business Analyst | 12 hours |
| Security & Quality | 6 hours |
| SEO | 24 hours |

The worker checks the schedule every minute. Each specialist only becomes due at its own interval. A task can remain queued when the AI daily cap has been reached or credentials are unavailable.

## Product Research behaviour

1. Rotates through 12 low-risk search terms covering desk, mobile, home organisation, travel and automotive accessories.
2. Queries CJ's Canada-filtered supplier catalogue for verified-warehouse candidates.
3. Rejects missing product IDs/SKUs, invalid image URLs, missing/implausible supplier prices, very low aggregate inventory, and categories with safety/compliance risk.
4. Uses the AI model to rank category relevance.
5. Automatically inserts qualifying new matches into ARVANT's Supabase product catalogue as **draft products**, with supplier ID, SKU, supplier cost and image reference.
6. Avoids duplicate supplier product IDs and records the task/run report.

**Automatic draft import is not automatic public listing.** Drafts do not appear in the customer catalogue. The agent does not set a customer price, verify exact variant inventory or destination-specific shipping, approve claims, publish products, create customer orders or pay suppliers. A parent/owner must verify the exact variant, sample quality, safety/compliance, shipping and full landed cost, set the retail price and explicitly approve publication.

Product Research is scheduled hourly by default. The worker wakes every minute, but it is not designed to call the supplier API 1,440 times per day.

## Other specialists

- Manager: summarises the queue and system health.
- Social Media: prepares original post ideas, scripts and calendars; drafts only.
- Website Updater: prepares UX, accessibility, search and merchandising change plans; it does not deploy changes.
- Customer Support: reviews aggregate ticket backlog and prepares safe response guidance; it does not change tickets or promise refunds.
- Competitor Intelligence and Trend Intelligence: scheduled reports must clearly state when fresh evidence is not connected; they must not invent live findings.
- Order & Fulfilment Monitor: read-only aggregate order-status review.
- Inventory & Pricing: reviews catalogue completeness and verified stock/cost freshness; no price changes.
- SEO: prepares metadata and category/product copy recommendations.
- Business Analyst: uses aggregate store metrics only.
- Security & Quality: reviews controls, run failures and operational risks.

All specialist results are stored for owner review. No agent may autonomously publish social posts, deploy public code, change customer prices, issue refunds, cancel orders, place supplier orders, make payments or change store safety controls.

## Parent/owner setup

A parent/guardian should complete the account and credential setup:

1. In the Supabase project, configure Edge Function Secrets:
   - `OPENAI_API_KEY`
   - `CJ_API_KEY`
   - Optional `OPENAI_MODEL` (defaults to `gpt-4.1-mini`)
2. The Supabase URL and service-role runtime key are supplied by the Supabase Edge Function runtime. Do not add server secrets to browser code or GitHub.
3. In Vercel Preview, configure `SUPABASE_URL`, `SUPABASE_ANON_KEY` and server-only `SUPABASE_SECRET_KEY` so the private AI Control Centre and admin APIs can authenticate to Supabase.
4. Sign in using the approved parent/owner admin at `/ai-control.html`.
5. Review the daily AI-run cap (currently 5), model costs, CJ API terms/limits and the actual agent schedule.
6. Enable AI model runs, scheduled runs, background workforce and Product Research draft imports only after these checks.

The scheduler's URL and private shared secret are already stored in Supabase Vault, and the minute Cron job is installed. Do not copy the secret into chat, source code or GitHub.

## Monitoring and pause controls

- The AI Control Centre shows the last worker heartbeat, the worker's status, specialist schedules, queued tasks and recent agent runs.
- Pause the workforce by turning off AI runs, scheduled runs or background agents.
- Pause product imports separately by turning off Product Research.
- The minute schedule is hosted, so closing the computer does not stop it. Provider outages, exhausted usage limits, missing credentials, database errors or Cron delays can still interrupt work.
- The customer catalogue remains restricted to products with owner approval, positive CAD pricing, and fresh exact stock/shipping checks.
