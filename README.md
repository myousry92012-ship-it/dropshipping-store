# PLAYFORM — dropshipping storefront

A responsive, pre-launch storefront concept for a gaming-setup accessories brand.

## Run locally
Open `index.html` in a browser, or use the VS Code Live Server extension.

## Current status
- Responsive landing page built with HTML, CSS and vanilla JavaScript.
- No checkout, payment collection, customer data collection or live product claims.
- Product concepts are placeholders while supplier costs, quality, compatibility, shipping and demand are validated.

## Before anything is listed for sale
1. Re-check supplier stock, exact variants, product photos and shipping to the target country.
2. Calculate the full delivered cost, payment fees, taxes, refunds and a realistic margin.
3. Verify product compatibility and quality; do not advertise unverified claims.
4. Validate demand with organic content before spending money.
5. Set up sales, payment processing and legal/tax requirements with a parent or guardian, since the project owner is under 18.

## Brand note
PLAYFORM is a temporary working name and can be changed after checking name and domain availability.


## Pre-Stripe implementation

The `playform-safe-backend` branch contains the customer shop/product/cart preview, customer accounts and own-order history, parent admin catalogue tools, support tickets/history, emergency-stop controls, Supabase schema and read-only CJ catalogue search. All product ideas remain research-only until a parent approves the exact variant and verifies stock, shipping, price and sample quality.

The checkout deliberately stops before Stripe. No customer orders, card payments, CJ supplier orders or supplier payments can be created by this version. See `BACKEND_SETUP.md` for the Preview setup and production handoff.
