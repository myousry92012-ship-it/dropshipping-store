# PLAYFORM AI Workforce Plan

Status: architecture proposal; no agents are deployed by this document.

## 1. Leadership

- **ChatGPT — strategic boss/advisor:** works with the owner on priorities, reviews plans and helps make major decisions during ChatGPT sessions. ChatGPT is not a background service and must not be represented as continuously online.
- **Manager Agent — operations coordinator:** the application-side coordinator when scheduled or invoked. It creates work items, delegates to specialist agents, checks results, escalates blockers and prepares a daily report.
- **Specialist agents:** perform narrowly scoped research or draft work. They do not get unrestricted access to the store.

The owner remains the decision-maker. For business setup, financial commitments and legal/policy decisions, an adult parent/guardian must review and approve.

## 2. Specialist roster

| # | Agent | Initial responsibility | Default access |
|---|---|---|---|
| 1 | Product Research | Find candidate products, compare supplier variants, collect evidence and calculate draft landed-cost scenarios | Read-only supplier/catalogue data; drafts only |
| 2 | Social Media | Research content ideas and prepare scripts, captions, creative briefs and calendars | Draft only; no publishing |
| 3 | Website Updater | Propose product-page, merchandising, copy and UX changes | Preview/draft only; no production publish |
| 4 | Customer Support | Answer from verified policy/order data and classify support requests | Customer-scoped read; escalate refunds/returns/fulfilment |
| 5 | Competitor Intelligence | Compare public competitor assortment, positioning, pricing and offers | Public web research only |
| 6 | Trend Intelligence | Identify emerging product/content trends and provide evidence with confidence levels | Research only |
| 7 | Order & Fulfilment Monitor | Summarize order and tracking exceptions | Read-only order/shipment data; no supplier orders |
| 8 | Inventory & Pricing | Monitor verified stock, supplier-cost changes and draft margin calculations | Read-only inventory; pricing suggestions only |
| 9 | SEO | Audit page metadata, search intent, internal links and content opportunities | Recommendations/drafts only |
| 10 | Business Analyst | Summarize aggregate traffic, sales and support metrics when those data sources are connected | Aggregate/read-only analytics |
| 11 | Security & Quality | Review errors, permissions, risky changes and operational alerts | Read-only checks; may raise alerts, never alter security controls |

## 3. Priority build order

### Phase A — four core agents
1. Product Research
2. Social Media
3. Website Updater
4. Customer Support

Build the Manager Agent and the shared task/approval framework alongside these four. The four agents are the first specialist workflows to ship; they are not four independent apps.

### Phase B — intelligence and operations
5. Competitor Intelligence
6. Trend Intelligence
7. Order & Fulfilment Monitor
8. Inventory & Pricing
9. SEO
10. Business Analyst
11. Security & Quality

## 4. Shared operating loop

1. A scheduled trigger or an owner request creates a task for the Manager Agent.
2. The manager selects the appropriate specialist and supplies only the minimum scoped context.
3. The specialist returns a structured result: summary, evidence/source links, confidence, risks, proposed next step and whether approval is required.
4. The manager validates that the result follows the agent's scope, records it and routes it to the correct review queue.
5. The owner reviews recommendations in the AI Control Centre. Approved changes are executed by a separate, narrowly scoped action—not by arbitrary model-generated code.
6. Each run records its status, timestamps, model/provider, task, result summary and errors. Never store API keys, passwords, payment data or unnecessary customer personal information in agent logs.

## 5. Approval boundaries

Until the parent/owner has completed business, policy and integration review, every agent is advisory and draft-only.

The following always require explicit owner approval; financial, legal, payment and supplier-side setup also requires adult parent/guardian involvement:
- Publishing or materially changing public website content/products.
- Changing retail prices, discounts or customer-facing claims.
- Publishing or scheduling social posts.
- Sending non-routine customer messages or making commitments.
- Refunds, cancellations, address changes or order edits.
- Creating supplier orders, paying suppliers, capturing/refunding payments or changing payment settings.
- Changing credentials, access roles, security settings, emergency-stop state or production configuration.

The existing safe defaults remain authoritative: emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and manual review ON. No AI agent may change these controls.

## 6. Proposed technical foundation

Keep the current pre-Stripe backend stack and server-side API pattern. Do not rebuild the storefront or expose secrets in browser code.

Add these capabilities incrementally:
- agent_tasks: task type, assigned agent, priority, status, safe input reference, result summary, created/updated timestamps.
- agent_runs: task ID, run status, start/end time, model/provider metadata, token/cost metadata when available, error code and safe result reference.
- approval_requests: proposed action, rationale, evidence, risk level, requested reviewer, status and audit timestamps.
- A Manager Agent service that dispatches only to an allowlisted agent registry.
- An authenticated admin API and AI Control Centre view for task queue, agent health, run history and approvals.
- Scheduled triggers only after the owner configures and tests them. Every scheduled job must be idempotent, bounded, observable and safe to retry.

Use the existing Supabase authentication and owner_admin checks for control-room access. Use row-level security and server-side service credentials only in server routes. Never put privileged credentials in frontend code or agent prompts.

## 7. Reliability and cost controls

- Start with manual runs and small daily limits; add schedules only after successful tests.
- Set per-run token, time and retry limits.
- Deduplicate scheduled tasks and use idempotency keys for writes.
- Require source links/evidence for factual research claims.
- Mark missing or stale supplier/analytics data clearly; do not guess.
- Keep a kill switch for AI runs separate from the existing store emergency stop.
- Fail closed when auth, policy controls, data or model provider is unavailable.
- Monitor model usage and costs before enabling more frequent runs.

## 8. Acceptance criteria before an agent is called live

- The task is authenticated and authorized.
- The agent has only the data/tools required for its role.
- Its output is schema-validated and includes evidence/confidence where applicable.
- It cannot perform prohibited side effects.
- Failures and timeouts are visible in the admin dashboard.
- A human can inspect, reject or approve every proposed action.
- Automated tests cover authorization, data scoping, retries, duplicate tasks and approval gates.

## 9. First implementation milestone

Build the AI Control Centre shell and shared task/approval data model, then implement the Manager Agent in manual-run mode. Add the four priority agents one at a time, beginning with Product Research (read-only) and Social Media (draft-only). Do not add Stripe, checkout, supplier order placement or automated money movement as part of this milestone.
