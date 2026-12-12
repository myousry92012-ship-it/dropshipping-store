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

Add the following environment variables to the **Preview** environment only to start:

- \`SUPABASE_URL\`
- \`SUPABASE_ANON_KEY\`
- \`SUPABASE_SERVICE_ROLE_KEY\`

The public anon key is designed to be used in a browser with RLS. The service-role key bypasses RLS and must exist only as a Vercel server environment variable. Never commit it, put it in HTML/JS, or paste it into chat.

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

This is a secure foundation, not a complete production store. The following still need parent-owned configuration and separate implementation/testing: product import and variant sync, real checkout, Stripe test-mode checkout and verified webhook handling, CJ order creation and payment workflow, tracking sync, customer email notifications, refunds, tax/shipping rules, and an audited release process. No customer orders or money movement are enabled by this branch.


## 6. Storefront preview cart added

The shop now has product detail pages, Add to Cart and Buy Now-to-cart actions, a browser-local cart with quantity controls, and a visible cart summary. This is deliberately a non-purchasing preview: it stores only product IDs and quantities in the visitor's browser. It does not collect names, addresses or payment details, create an order, contact CJ, or accept money. Product ideas remain unapproved until exact variants, quality, stock, landed cost and delivery are verified. Do not describe these items as available for sale.
