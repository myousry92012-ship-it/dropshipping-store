# PLAYFORM backend setup (safe preview branch)

All code changes are on `playform-safe-backend`. The original `main` branch has not been changed. Keep this as a Vercel Preview deployment; do not promote it to Production yet.

## What is included

- Customer storefront, product pages and a browser-local preview cart.
- Customer sign-in/account and own-order history page.
- Support chat history and human-review ticket creation.
- Parent-only admin dashboard, product draft controls, alerts and emergency stop.
- Supabase schema with customer/admin roles and row-level security.
- Server-side Vercel API routes, order-safety checks and read-only CJ catalogue inspection.
- No live checkout, Stripe charges, customer order creation, CJ order submission or supplier payment.

## 1. Supabase — parent/owner setup

A parent/guardian should perform the database and owner-account steps.

1. Open the PLAYFORM Supabase project and go to **SQL Editor**.
2. Review and run these migrations in timestamp order:
   - `supabase/migrations/20261212000100_playform_initial_schema.sql`
   - `supabase/migrations/20261212000200_seed_sample_candidate.sql`
   - `supabase/migrations/20261214000100_agent_workforce_foundation.sql`
3. In **Authentication → URL Configuration**, set the Site URL to the Vercel Preview branch URL and add only the exact Preview redirect URLs needed, including the Preview URL plus `/support.html` and `/account.html`. Do not use a wildcard redirect. Update these URLs again when the final domain is approved.
4. In **Authentication → Providers**, enable email/password and email confirmation for customer accounts.
5. The parent creates and signs into their own account using the support or account page.
6. After the parent profile exists, the parent runs this SQL, replacing the placeholder with the parent's exact email:
   
   ```sql
   update public.profiles p
   set role = 'owner_admin'
   from auth.users u
   where p.id = u.id
     and lower(u.email) = lower('PARENT_EMAIL_HERE');
   ```

7. Verify that only the parent's profile has `owner_admin`. Do not promote the teen's account or expose owner access publicly.

The second migration creates a **draft-only** sample product candidate. The third creates the AI task/run/approval tables and a separate AI kill switch; AI model runs and scheduled runs start disabled. It does not publish products or enable sales.

The AI Control Centre is available at `/ai-control.html` after the third migration is applied. It currently supports owner-only task queueing and read-only task/run/approval status. It does not execute agents yet.

## 2. Vercel Preview environment

The Vercel project is `playform-prelaunch`, linked to this GitHub repository. The Preview branch is `playform-safe-backend`; the Production branch remains `main`.

The Preview environment currently has `SUPABASE_URL` and `SUPABASE_ANON_KEY`. A parent/owner must add the following directly in Vercel → Project Settings → Environment Variables, targeting **Preview** and the `playform-safe-backend` branch:

- `SUPABASE_SECRET_KEY` — the Supabase server-only secret key (`sb_secret_...`).

The code also accepts the legacy `SUPABASE_SERVICE_ROLE_KEY` if the project uses the old service-role key. Prefer the current secret key. This key bypasses row-level security and must remain server-only. Never put it in HTML/JS, GitHub, screenshots, or ChatGPT.

Optional integrations, also Preview-only until separately reviewed:

- `CJ_API_KEY` — parent-owned CJ API credential for read-only product search/detail/inventory. The ChatGPT CJ connector is not the website's runtime credential.
- `OPENAI_API_KEY` — enables AI-generated support replies. Without it, the support endpoint saves the customer's message and returns a clear human-review fallback.
- `OPENAI_MODEL` — optional model override; defaults in code.

Do not add Stripe keys in this phase. No Stripe checkout or webhook code is included.

## 3. Preview smoke tests

After the parent has applied all three migrations and added the server-only Supabase key:

1. Open `/api/health`; confirm configuration status is reported without revealing secrets.
2. Open `/api/system-status`; expected defaults are emergency stop on, new orders off, payments off, supplier auto-pay off and chatbot read-only.
3. Open `/admin.html` and sign in using the parent's owner account.
4. Confirm the admin dashboard loads, the product candidate remains a draft, and the emergency stop is active.
5. Create a separate dummy customer account at `/support.html` and `/account.html`; confirm it cannot access admin data or another customer's records.
6. Test support messaging. Without an OpenAI key, it should save the message and explain that a human support review is needed.
7. If the parent adds a CJ API key, test only read-only product search/detail/inventory. Do not create a CJ order or spend supplier funds.
8. Open `/ai-control.html`; confirm the owner-only sign-in and AI controls load. Create one non-sensitive test task and confirm it appears as queued. Confirm no model run or external action occurs.
9. Confirm GitHub Actions checks pass. Do not test with real customer data, live funds or real orders.

## 4. Product and legal review

The product catalogue is not ready for sale. The cable organiser is only a sample candidate. Before any product is published, the parent must verify the exact variant/SKU, request and inspect a sample, check stock, confirm shipping to the actual destination, calculate the complete CAD landed cost, and approve the final price and margin.

The privacy, terms and returns pages are drafts, not final legal policies. The parent must confirm business identity, privacy practices, consumer-protection obligations, taxes, product safety, shipping, returns/refunds and required disclosures before launch.

## 5. Safety and Stripe stop line

The database starts with emergency stop on, new orders off, payments off, supplier auto-pay off, manual review on and parent approval unconfirmed. Do not change these defaults merely to make a test pass.

This phase deliberately does not implement:
- Stripe checkout, payment forms, payment capture or signed webhooks.
- Customer order creation or payment collection.
- CJ supplier order creation, fulfilment submission or supplier payments.
- Automated refunds, cancellations, address changes or live fulfilment workers.

Customer support can explain verified information and create human-review tickets. It cannot take payment, issue refunds, edit orders, change addresses or submit supplier orders. See `OPERATIONS_AND_SAFETY.md`.

## 6. Production handoff

There is no need to rebuild the site. After the parent reviews the code and completes Preview tests, the same Draft PR #2 can be reviewed and merged into `main). Production still needs its own environment variables, approved Supabase Site URL/redirect URLs, domain configuration, and a separate adult-led launch review. Keep the Preview branch and Production environment separate.

Stripe is a separate future phase. It should begin with test-mode checkout and verified webhooks only after the parent approves the business, products, policies and account setup. Live payments and supplier fulfilment require separate explicit parent approval.
