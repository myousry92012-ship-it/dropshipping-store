# PLAYFORM AI Workforce Plan

Status: architecture proposal; no agents are deployed by this document.

## Leadership
- **ChatGPT — strategic boss/advisor:** works with the owner on priorities and major decisions during ChatGPT sessions. ChatGPT is not a background service and must not be represented as continuously online.
- **Manager Agent — operations coordinator:** the application-side coordinator when scheduled or invoked. It creates tasks, delegates to specialists, checks results, escalates blockers and prepares reports.
- **Specialist agents:** narrowly scoped research and draft workflows, with no unrestricted store access.

The owner remains the decision-maker. Business setup, financial commitments and legal/policy decisions require adult parent/guardian review.

## Specialist roster

| # | Agent | Responsibility | Default access |
|---|---|---|---|
| 1 | Product Research | Candidate products, supplier variants, evidence and draft landed-cost scenarios | Read-only catalogue; drafts only |
| 2 | Social Media | Content ideas, scripts, captions, creative briefs and calendars | Draft only; no publishing |
| 3 | Website Updater | Product-page, merchandising, copy and UX proposals | Preview/draft only |
| 4 | Customer Support | Verified policy/order answers and ticket classification | Customer-scoped read; escalate sensitive cases |
| 5 | Competitor Intelligence | Public competitor assortment, positioning, pricing and offers | Public research only |
| 6 | Trend Intelligence | Emerging product/content trends with evidence and confidence | Research only |
| 7 | Order & Fulfilment Monitor | Order and tracking exceptions | Read-only; no supplier orders |
| 8 | Inventory & Pricing | Verified stock, supplier-cost changes and draft margin calculations | Read-only; suggestions only |
| 9 | SEO | Metadata, search intent, internal links and content opportunities | Recommendations/drafts only |
| 10 | Business Analyst | Aggregate traffic, sales and support metrics when connected | Aggregate/read-only |
| 11 | Security & Quality | Errors, permissions, risky changes and operational alerts | Read-only; may raise alerts |

## Build order

**Phase A:** Manager Agent and shared task/approval framework, alongside Product Research, Social Media, Website Updater and Customer Support.

**Phase B:** Competitor Intelligence, Trend Intelligence, Order & Fulfilment Monitor, Inventory & Pricing, SEO, Business Analyst, Security & Quality.

## Shared operating loop

1. A scheduled trigger or owner request creates a Manager task.
2. The manager chooses an allowlisted specialist and provides only the minimum scoped context.
3. The specialist returns a structured result: summary, evidence/source links, confidence, risks, proposed next step and approval requirement.
4. The manager validates scope, records the result and routes it to review.
5. The owner reviews recommendations in the AI Control Centre. Approved changes are executed by separate, narrowly scoped actions—not arbitrary model-generated code.
6. Runs record status, timestamps, model/provider metadata, safe summaries and errors. Never store API keys, passwords, payment data or unnecessary customer personal information in agent logs.

## Approval boundaries

Every agent is advisory and draft-only until the parent/owner completes business, policy and integration review.

Explicit owner approval is always required for:
- Publishing or materially changing public website content/products.
- Changing retail prices, discounts or customer-facing claims.
- Publishing or scheduling social posts.
- Sending non-routine customer messages or making commitments.
- Refunds, cancellations, address changes or order edits.
- Supplier orders/payments, payment capture/refunds or payment settings.
- Credentials, access roles, security settings, emergency-stop state or production configuration.

Financial, legal, payment and supplier-side setup also requires adult parent/guardian involvement. Existing safe defaults remain authoritative: emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and manual review ON. No agent may change these controls.

## Technical foundation

Keep the current pre-Stripe backend and server-side API pattern. Do not rebuild the storefront or expose secrets in browser code.

Add incrementally:
- Agent task, run, approval and AI-control tables.
- A Manager service that dispatches only to an allowlisted registry.
- Authenticated admin APIs and a Control Centre for queue, health, history and approvals.
- Scheduled triggers only after owner configuration and testing. Jobs must be idempotent, bounded, observable and safe to retry.

Use existing Supabase authentication and owner_admin checks. Apply row-level security. Privileged credentials stay server-side.

## Reliability and cost controls

- Begin with manual runs and small daily limits; schedules come later.
- Per-run token, time and retry limits.
- Deduplicate scheduled tasks and use idempotency keys for writes.
- Require evidence for factual research; label missing/stale data.
- Keep an AI-run kill switch separate from the store emergency stop.
- Fail closed if auth, policy controls, data or model provider is unavailable.
- Monitor model usage and cost before increasing run frequency.

## First milestone

Build the Control Centre shell and shared task/approval data model, then the Manager Agent in manual-run mode. Add Product Research (read-only), Social Media (draft-only), Website Updater (preview-only) and Customer Support (verified, customer-scoped support) one at a time. No Stripe, checkout, supplier order placement or automated money movement in this milestone.
