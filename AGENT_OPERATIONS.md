# PLAYFORM AI operations — parent/owner setup

The AI workforce foundation, specialist instructions, manual queue runner and private dashboard are implemented on the marketplace preview branch. Live agent execution is intentionally disabled until an adult parent/owner configures and tests the integrations.

## Required parent/owner setup

1. Apply the existing Supabase migrations in order, including supabase/migrations/20261214000100_agent_workforce_foundation.sql.
2. In Vercel Preview environment variables, check that SUPABASE_URL, SUPABASE_ANON_KEY and the server-only SUPABASE_SECRET_KEY are configured.
3. Add OPENAI_API_KEY server-side to enable specialist reports. Set OPENAI_MODEL only if the default model should be changed.
4. Add CJ_API_KEY server-side to enable live CJ supplier-catalogue lookups for Product Research. Never place API keys in browser code, chat messages, GitHub files or task prompts.
5. Sign in to the Preview AI Control Centre using the parent/owner account. Confirm that task creation and the task queue work before enabling model execution.
6. A parent/owner should explicitly enable AI execution in Supabase only after reviewing the Preview configuration and cost limits. Keep scheduled_runs_enabled false for this milestone.
7. Run one low-risk research task, inspect the report and audit trail, then decide whether additional manual runs are appropriate.

## Initial Product Research task

Research practical gaming desk accessories and setup upgrades for Canadian customers. Search the CJ catalogue for candidate products, compare supplier evidence and likely usefulness, clearly mark unknown stock/shipping details, and recommend what requires a sample or further verification. Do not add products to the catalogue or change any prices.

## Important distinctions

- The site includes 100 browseable category pages/filters; this is a taxonomy, not 100 actual products.
- Only active, parent-approved products with a positive CAD price and stock/shipping checks no older than 24 hours appear in the public catalogue.
- CJ search results are candidate products. They are not proof of final variant stock, Canadian delivery to the destination postal code, quality, return handling or profitable landed cost.
- The Product Research launch threshold is a planning signal only, not permission to launch.
- Manual specialist execution is available after owner setup. Continuous or 24/7 scanning is not active. A schedule must be implemented and separately reviewed for hosting-plan limits, cost, reliability and adult approval.
- Existing store safeguards remain on: emergency stop ON, new orders OFF, payments OFF, supplier auto-pay OFF and manual review ON.
- No agent can place supplier orders, spend money, make payments, process refunds, publish products, publish social posts or deploy public website changes.
