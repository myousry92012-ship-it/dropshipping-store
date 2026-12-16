# ARVANT marketplace and AI workforce

Status: the hosted 12-agent workforce, Supabase minute scheduler, product draft-import worker, owner controls and operational schedule are implemented on the isolated preview branch. Supabase worker health has been verified in paused mode. Live AI execution remains OFF until a parent/owner configures credentials and chooses a usage limit.

## Leadership and hosting

- ChatGPT is the strategic advisor during active sessions; it is not itself an always-on background process.
- Supabase Cron wakes the Edge Function every minute. The scheduler, worker lock, tasks and reports are hosted, so the user's computer can be shut down.
- The Manager Agent reviews the work queue and operations snapshot. Specialists run as scheduled tasks and return reviewable reports.
- One queued AI task is dispatched per worker tick, subject to the owner-configured daily cap (currently 5 AI runs per 24 hours).
- All results are saved to Supabase and are visible from the parent/owner AI Control Centre.

## Marketplace

- Ten departments and 100 browseable categories are defined in `categories.js`.
- Homepage, shop page, search, category filters and product details use the marketplace layout.
- The public catalogue only uses approved products returned by the verified catalogue API.
- Product Research automatically adds qualifying discoveries to the internal catalogue as draft records. Drafts are not visible to customers until the parent/owner verifies exact variant, quality, compliance, stock, destination shipping, price and landed cost, then explicitly publishes.
- The top-right shopping assistant supports approved catalogue discovery; it does not access private accounts or fulfilment data.

## Specialist team

1. Product Research — scheduled CJ catalogue discovery and automatic draft imports.
2. Social Media — original post ideas, scripts, captions and calendars; draft only.
3. Website Updater — UX, navigation, merchandising and accessibility change plans.
4. Customer Support — aggregate ticket review and safe response guidance; no order actions.
5. Competitor Intelligence — evidence-only analysis; no invented live findings.
6. Trend Intelligence — evidence-only analysis; no unsupported trend claims.
7. Order & Fulfilment Monitor — read-only status and exception review.
8. Inventory & Pricing — stock/cost freshness and catalogue completeness; no price changes.
9. SEO — metadata, category and product copy drafts.
10. Business Analyst — aggregate metrics analysis.
11. Security & Quality — permissions, privacy, reliability and release checks.
12. Manager Agent — prioritisation and queue coordination.

## Default cadence

Manager 5m; Product Research 60m; Customer Support 5m; Order Monitor 5m; Inventory/Pricing 30m; Social Media 6h; Website Updater 12h; Competitor and Trend Intelligence 12h; Business Analyst 12h; Security & Quality 6h; SEO 24h. These schedules create tasks; they do not guarantee an AI call at every due time because the global daily cap and integrations are enforced.

## Approval boundaries

No agent autonomously publishes products or social posts, deploys public website changes, changes customer prices, sends non-routine customer commitments, refunds payments, cancels or edits orders, places supplier orders, pays suppliers, or changes payment/checkout settings. Finance, legal, payment, supplier and production-release setup requires adult parent/guardian review.

Existing store safeguards remain authoritative: emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and manual review ON. AI model runs, scheduled runs and the background workforce default OFF.

## Reliability

- Agent names and task types are allowlisted.
- Input/output sizes are bounded; reports distinguish facts from assumptions and unknowns.
- Worker authentication uses a secret held in Supabase Vault.
- Database locks and conditional task claims reduce duplicate processing.
- Product supplier IDs are deduplicated before draft insertion.
- Fail closed when controls, model credentials or CJ credentials are unavailable.
- General research agents use aggregate operational data only; avoid unnecessary customer personal data.
- Competitor and trend agents must not claim real-time research without connected, fresh evidence.
