-- ARVANT scheduled product discovery.
-- It can create draft candidates only. Publishing, pricing, checkout and supplier orders remain human-controlled.

alter table public.agent_controls
  add column if not exists product_discovery_enabled boolean not null default false;

create table if not exists public.product_agent_state (
  id smallint primary key default 1 check (id = 1),
  query_index integer not null default 0 check (query_index between 0 and 7),
  lock_until timestamptz not null default 'epoch'::timestamptz,
  last_run_at timestamptz,
  last_result text,
  updated_at timestamptz not null default now()
);
insert into public.product_agent_state (id) values (1) on conflict (id) do nothing;

alter table public.product_agent_state enable row level security;
drop policy if exists product_agent_state_owner_admin_only on public.product_agent_state;
create policy product_agent_state_owner_admin_only on public.product_agent_state
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));
grant select on public.product_agent_state to authenticated;

-- Supabase Cron invokes a private Vercel route every minute. The route itself
-- remains paused unless owner controls and server-side credentials are enabled.
create extension if not exists pg_cron;
create schema if not exists net;
create extension if not exists pg_net with schema net;

select cron.schedule(
  'arvant-product-discovery-minute',
  '* * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'arvant_product_agent_url' limit 1),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-arvant-cron-secret',
        (select decrypted_secret from vault.decrypted_secrets where name = 'arvant_product_agent_secret' limit 1)
      ),
      body := jsonb_build_object('scheduled', true),
      timeout_milliseconds := 12000
    )
    where exists (select 1 from vault.decrypted_secrets where name = 'arvant_product_agent_url')
      and exists (select 1 from vault.decrypted_secrets where name = 'arvant_product_agent_secret');
  $job$
);
