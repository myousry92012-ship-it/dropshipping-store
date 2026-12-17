# ARVANT backend setup — preview environment

This is the **preview-only** backend branch: `arvant-background-product-agent`. The production branch remains `main`; do not merge or promote this branch to production yet.

## Current implementation

- Multi-department ARVANT storefront with search, product/category pages, cart preview, account and support pages.
- Customer authentication and own-order history endpoints.
- Parent-only admin dashboard, draft-product controls, alerts and emergency stop.
- Supabase schema with customer/admin roles and row-level security.
- Server-side Vercel API routes, support assistant, order-safety checks and CJ read-only catalogue inspection.
- 12 specialist agent definitions, a Supabase Cron job that wakes every minute, a Supabase Edge Function worker, task/run/approval tables and the owner AI Control Centre.
- Product Research can create internal draft catalogue candidates only. It cannot publish or price them.

The worker is deployed and its Cron heartbeat is active, but AI and product discovery controls are intentionally OFF. A successful deployment does not mean model runs have started.

## Parent/guardian setup required

A parent/guardian must own the connected business/provider accounts, approve any paid API use, configure credentials directly in the provider dashboards, and complete the account/launch review. Do not share passwords or API keys in ChatGPT, GitHub, browser screenshots or client-side code.

### 1. Supabase project

Project URL: `https://tfbamcajwynoqejzehmu.supabase.co`

The schema and migrations are already applied to this project. The database currently has 21 public tables, with RLS enabled on all of them. The hosted Edge Function `arvant-product-agent` is active (version 6), the one-minute Cron job is active, and the two private worker settings are stored in Supabase Vault.

In **Supabase → Edge Functions → Secrets**, a parent/guardian must configure:
- `OPENAI_API_KEY` — enables AI specialist runs; this may incur usage charges.
- `CJ_API_KEY` — enables Product Research's read-only supplier catalogue search.
- `OPENAI_MODEL` — optional; the worker defaults to `gpt-4.1-mini`.

The worker obtains its Supabase URL and server-side runtime key from the Supabase Edge Function environment. Never put a service/secret key in browser JavaScript.

### 2. Vercel Preview environment

Vercel project: `playform-prelaunch`  
GitHub branch: `arvant-background-product-agent`

The Preview deployment currently builds successfully, but the Preview branch environment values are empty/not configured. A parent/guardian must set these in **Vercel → Project Settings → Environment Variables**, targeting Preview and this exact branch:

- `SUPABASE_URL` — the Supabase project URL above.
- `SUPABASE_ANON_KEY` — the project's public anon/publishable client key.
- `SUPABASE_SECRET_KEY` — the server-only Supabase secret key (`sb_secret_...`); keep it server-only.
- `OPENAI_API_KEY` — needed by the Vercel chatbot and manual AI Control Centre run endpoint; it is a paid integration.
- `OPENAI_MODEL` — optional model override.
- `CJ_API_KEY` — needed by the Vercel admin's read-only CJ catalogue integration and Product Research manual route.

The OpenAI and CJ credentials should also be configured as Supabase Edge Function Secrets as described above, because the hosted worker runs inside Supabase. These values must be entered directly in provider dashboards, never pasted into chat or committed.

Do not add Stripe keys. No Stripe checkout or webhook implementation is included.

### 3. Parent owner account

1. Confirm Supabase Authentication URL Configuration uses the exact Vercel Preview branch URL and explicit redirect URLs only; do not use a wildcard redirect.
2. Enable email/password authentication and email confirmation.
3. A parent/guardian creates and verifies their own account through the preview account/support pages.
4. Once that profile exists, the parent/guardian uses the Supabase SQL Editor to grant owner access to their own verified account:

```sql
update public.profiles p
set role = 'owner_admin'
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('PARENT_EMAIL_HERE');
```

5. Verify that only the parent/guardian account has `owner_admin`. Do not promote a minor's account or share the owner login.

### 4. Enable hosted agents only after setup

The live controls are deliberately set as follows:
- AI model runs: OFF
- Scheduled runs: OFF
- Background agents: OFF
- Product discovery: OFF
- Emergency stop: ON
- New orders, payments and supplier auto-pay: OFF
- Manual review: ON
- Supplier spend limits: zero
- Daily AI run cap: 5

After verifying the credentials and cost limits, the parent/guardian can use `/ai-control.html` to enable AI model runs, scheduled runs and background agents. Product Research is a separate switch. Keep payment, order creation and supplier auto-pay disabled.

The worker wakes every minute, schedules 12 specialists according to their individual intervals and processes at most one queued AI task per successful tick. It now avoids creating new scheduled tasks when OpenAI credentials are absent or the daily AI-run cap has been reached. Closing the computer does not stop this hosted schedule.

### 5. Safe preview tests

After the parent/guardian has completed configuration:
1. Check `/api/health` (it reports configuration status only, not proof of a successful provider call).
2. Check `/api/system-status`; expected defaults are emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and chatbot read-only.
3. Sign in to `/admin.html` using the parent/guardian owner account.
4. Confirm sample/product research candidates remain drafts.
5. Use a separate dummy customer account to test account and support access boundaries.
6. Test the support chatbot with a non-sensitive question.
7. Use the AI Control Centre to queue a harmless task; enable model runs only after the parent accepts the cost implications.
8. Verify task/run logs and Cron/Edge Function logs.
9. Confirm GitHub Actions tests pass.

The existing automated CI workflow has passed syntax checks and unit tests on the latest code commits. The latest preview deployment is READY.

## Not implemented — do not treat as live

- Live Stripe checkout, card collection, payment capture or signed payment webhooks.
- Customer order creation from checkout.
- CJ supplier order placement, supplier payment or automated fulfilment submission.
- Automated refunds, cancellations, address changes or live tracking ingestion.
- A buyer-facing order/tracking simulation flow; the current cart is a preview cart only.

The order schema and order-safety helper are groundwork, not a functioning checkout. Any future buyer simulation must write clearly labelled test-only data and must never call live payment or supplier APIs.

## Product and launch review

The customer catalogue only shows owner-approved listings with positive CAD retail pricing and fresh stock/shipping checks. A parent/guardian must verify exact SKU/variant, inspect samples, confirm destination shipping and product compliance, calculate the complete landed CAD cost, set the retail price and approve publication.

Privacy, terms and returns pages are drafts, not approved legal policies. A parent/guardian must review business identity, privacy practices, consumer protection, taxes, product safety, shipping and refund obligations before launch.

## Production handoff

Keep this preview branch separate from `main`. Do not promote to production until the parent/guardian has tested the preview, reviewed the security posture, approved the product catalogue and policies, and separately decided whether to create a payment integration. Production requires its own environment variables, auth URLs, domain and launch review.
