# PLAYFORM backend setup (safe preview branch)

This work is on \`playform-safe-backend\`. It does not change \`main\`, and the GitHub Pages workflow only deploys \`main\`.

## What this branch contains

- Supabase initial schema with customer/admin role separation and row-level security.
- Server-side Vercel API routes for health, public Supabase config, safe system status, parent-admin overview and emergency stop.
- A signed-in support chat endpoint that can read only the current customer's five most recent orders and open a human-review ticket.
- A minimal parent-admin dashboard at \`/admin.html\`.
- A customer support page at \`/support.html\`.
- Order-safety checks and unit tests.
- No live checkout, live Stripe charges, CJ order creation or supplier payment code.

## 1. Supabase

1. Open the PLAYFORM Supabase project.
2. Open **SQL Editor**.
3. Review and run \`supabase/migrations/20261212000100_playform_initial_schema.sql\`.
4. In **Authentication > URL Configuration**, set the Site URL to the Vercel preview URL once created, and allow that URL plus \`https://<your-domain>/support.html\` as redirects. Do not use a wildcard redirect.
5. In **Authentication > Providers**, use email/password and enable email confirmation for customer accounts.
6. Create the parent/owner account using the parent's email address. Do not make the teen's account an owner.
7. After the parent has signed in once and their profile exists, run this SQL after replacing the placeholder with the parent's exact email:
   
   \`\`\`sql
   update public.profiles p
   set role = 'owner_admin'
   from auth.users u
   where p.id = u.id
     and lower(u.email) = lower('PARENT_EMAIL_HERE');
   \`\`\`

8. Check the profile row shows \`owner_admin\`. The app intentionally does not provide public role promotion.

## 2. Vercel

A matching Vercel project was not visible to the connected Vercel account at the time this branch was prepared. In Vercel, import the GitHub repository \`myousry92012-ship-it/dropshipping-store\`.

- Root directory: \`./\`
- Production branch: \`main\`
- Do not change the current GitHub Pages workflow.
- Deploy \`playform-safe-backend\` as a Preview deployment first.
- Do not promote this branch to Production.

Preview environment variables already present on the `playform-safe-backend` branch: `SUPABASE_URL` and `SUPABASE_ANON_KEY`. A parent/owner must add the following server-only key directly in Vercel before database-backed server APIs can work:

- \`SUPABASE_URL\`
- \`SUPABASE_ANON_KEY\`
- \`SUPABASE_SERVICE_ROLE_KEY\`

The configured `SUPABASE_ANON_KEY` contains the public/publishable key and is suitable for browser clients with RLS. The parent should add `SUPABASE_SECRET_KEY` using Supabase's new secret key (`sb_secret_...`) to Vercel Preview. The code also accepts the legacy `SUPABASE_SERVICE_ROLE_KEY`. A secret key bypasses RLS and must exist only as a Vercel server environment variable; never commit it, put it in HTML/JS, or paste it into chat.

Leave these unset until the relevant integration is separately reviewed and built:

- \`OPENAI_API_KEY\`
- \`CJ_API_KEY\`
- \`STRIPE_SECRET_KEY\`
- \`STRIPE_WEBHOOK_SECRET\`

The current chatbot route returns a safe "not configured" response until the OpenAI key is added. CJ API access from a ChatGPT connector is not the same as a server API credential for the website.

## 3. Preview smoke test

On the Vercel Preview URL:

1. Open \`/api/health\`. It should show which services are configured, without revealing any key.
2. Open \`/api/system-status\`. Expected safe defaults are emergency stop on, new orders off, payments off, supplier auto-pay off and chatbot read-only.
3. Open \`/admin.html\` and sign in using the parent/owner account.
4. Confirm the dashboard loads and the emergency stop can be activated.
5. Open \`/support.html\` and test a customer account. Chat stays unavailable until the AI key is set.
6. Run \`npm test\` and \`npm run check\` locally or in CI.

## 4. Rules before any live store launch

- Dad/parent owns or supervises the payment processor, supplier, tax and business accounts.
- Do not enable new orders or payments until the parent has reviewed privacy, product compliance, consumer terms, taxes, refunds and bank/payout setup.
- Do not turn on automatic supplier payments. The current code does not submit or pay CJ orders.
- Do not put a CJ token, Stripe secret, Supabase service-role key or OpenAI key in frontend code or Git.
- Customer support can read only the signed-in customer's own recent orders. It cannot issue refunds, change addresses, cancel orders or place supplier orders.
- Refunds, returns, damaged items, wrong items and unusual cases must be reviewed by a human.
- Keep emergency stop active until an adult owner has completed preview testing and approved each required integration.
- If a secret is ever committed, revoke/rotate it immediately; deleting the text later does not make it safe.

## 5. What is not finished yet

This is a pre-Stripe implementation, not a production store. The customer storefront/cart, draft catalogue tools, secure parent dashboard, support tickets/history, account/order-history page, safe controls and read-only CJ catalogue inspection are implemented in code. Remaining parent-owned work includes the Supabase migration and owner account setup, Preview service-role key, optional CJ/OpenAI keys, final product sample/variant/pricing/shipping checks, legal/privacy/returns review, and live Stripe checkout plus verified webhook handling. No customer order creation, card payment or supplier order/payment is implemented in this phase.


## 6. Storefront preview cart added

The shop now has product detail pages, Add to Cart and Buy Now-to-cart actions, a browser-local cart with quantity controls, and a visible cart summary. This is deliberately a non-purchasing preview: it stores only product IDs and quantities in the visitor's browser. It does not collect names, addresses or payment details, create an order, contact CJ, or accept money. Product ideas remain unapproved until exact variants, quality, stock, landed cost and delivery are verified. Do not describe these items as available for sale.


## 7. Pre-Stripe implementation checkpoint

This branch now includes:
- A browser-local preview cart, product detail pages and a customer account / own-order history page.
- An approved product catalogue API. Public storefront products are shown only after owner approval, positive CAD retail price, verified stock, and stock/shipping checks no older than 24 hours.
- Parent-only product draft management and status controls. Publishing is blocked unless the exact CJ SKU, price, recent stock and shipping checks are supplied and the parent explicitly confirms review.
- Read-only CJ catalogue search, product detail and inventory inspection from the server. This requires the parent's CJ API key in Vercel Preview only. It does not place supplier orders, create supplier payment links or spend CJ balance.
- Customer support message history and ticket creation, including a human-review fallback if the AI key is not configured. Refunds, returns, address changes and order edits remain human-handled.
- Admin ticket status/reply controls, alert acknowledgement and emergency-stop controls.

## 8. Stripe stop line

The code intentionally stops before Stripe:
- No checkout session endpoint, Stripe SDK, webhook or card/payment form exists.
- No customer order creation or payment capture exists.
- No CJ fulfilment order submission, CJ cart confirmation, supplier payment or automatic refund exists.
- No secrets for Stripe or CJ are needed for the current local cart demo. The CJ search needs a separate server-side CJ API key from the parent before it can be tested.

After the parent has reviewed the product catalogue, privacy/consumer terms, taxes, refunds, shipping and legal requirements, the next separate phase is Stripe test-mode checkout and signed webhook verification. Live payments and live supplier fulfilment must remain off until the parent approves that phase.

## 9. Production handoff

All code work is on `playform-safe-backend` and remains in Draft PR #2; `main` is not changed. After parent review and Preview smoke tests, merge that same PR into `main` to carry the code to the real website—there is no need to re-create the code. Production deployment still needs its own reviewed environment-variable set, Supabase Site URL / redirect URLs and the domain checked. Do not paste secrets into GitHub or chat; the parent should enter them directly into the correct Vercel environment.
