# PLAYFORM Marketplace and AI Workforce

Status: marketplace redesign and a first manual agent-execution path are implemented on the preview branch. Model execution is OFF by default and requires parent/owner setup.

## Leadership
- ChatGPT is the strategic advisor during active sessions; it is not an always-on background process.
- The Manager Agent reviews the queue, prioritises tasks and dispatches the next queued task to its allowlisted specialist when a parent/owner manually runs it.
- Specialists return reports and draft work for review. None may independently change customer-facing or financial systems.

## Marketplace
- Ten departments and 100 browseable categories are defined in categories.js.
- Homepage, shop page, search, category filters and product details use the marketplace layout.
- The catalogue and shopping assistant only use products returned by the verified public catalogue API.
- A category is not a product listing. Empty categories stay empty until a real supplier product passes exact-variant, quality, inventory, shipping, pricing and parent/owner checks.
- The public shopping assistant is shown at the top-right of storefront pages. It can search approved catalogue products and answer discovery questions; it does not access private accounts or fulfilment data.

## Specialist team
1. Product Research — CJ product catalogue search (when the server-only CJ key exists), candidate evidence and catalogue readiness.
2. Social Media — original post ideas, scripts, captions and calendars; draft only.
3. Website Updater — navigation, UX, search, product copy and merchandising change plans; no direct deployment.
4. Customer Support — verified replies and escalation; no order changes.
5. Competitor Intelligence — analysis of supplied public evidence; no unsupported claim of live browsing.
6. Trend Intelligence — analysis of supplied trend evidence; no invented current trend claims.
7. Order & Fulfilment Monitor — read-only exception analysis.
8. Inventory & Pricing — verified inventory/cost analysis; suggestions only.
9. SEO — metadata, copy and internal-link drafts.
10. Business Analyst — aggregate metrics analysis.
11. Security & Quality — privacy, permission, reliability and release reviews.
12. Manager Agent — queue prioritisation and orchestration.

## Manual execution
- Owner-created tasks enter an allowlisted queue.
- The parent/owner signs in to AI Control Centre and manually runs one queued task.
- The selected specialist receives the prompt and minimum scoped data, then saves a result report.
- Product Research can query CJ for up to 20 Canada-filtered supplier candidates when CJ_API_KEY is configured.
- The Product Research report includes a readiness planning signal: at least 25 parent-approved products with fresh stock/shipping checks across at least 5 categories. This is not automatic launch permission.
- Daily model-run limits are enforced from agent_controls.
- Scheduled or always-on scanning is not enabled in this milestone. It requires a separately configured scheduler, plan/cost review and parent/owner approval.

## Approval boundaries
No agent can autonomously publish products, change prices, modify production website code, schedule or publish social posts, send non-routine customer messages, issue refunds, cancel/change orders, place supplier orders, pay suppliers, capture/refund payments, change Stripe settings, change access roles or change store safety controls.
Finance, legal, payment, supplier and public-release setup requires adult parent/guardian review.

Existing safety defaults remain authoritative: emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and manual review ON. AI runs and scheduled runs default OFF.

## Reliability
- All specialist names are allowlisted; inputs and outputs are bounded.
- Queue claiming uses a conditional status update to reduce duplicate concurrent runs.
- Product Research gets supplier candidate data only; candidates are not imported or published.
- Research must separate facts, estimates and unknowns.
- Fail closed if auth, database controls, model credentials or required supplier credentials are missing.
- No customer personal data belongs in general research tasks.
