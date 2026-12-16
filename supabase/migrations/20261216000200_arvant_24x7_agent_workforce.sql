-- ARVANT 24/7 hosted agent workforce.
-- Cron wakes the Edge Function every minute. Global switches remain OFF by default.
-- Agents may research and create internal drafts/reports only; high-impact actions remain human-approved.

alter table public.agent_controls
  add column if not exists background_agents_enabled boolean not null default false;

create table if not exists public.agent_schedules (
  agent_name text primary key check (agent_name in (
    'manager','product_research','social_media','website_updater','customer_support',
    'competitor_intelligence','trend_intelligence','order_fulfilment_monitor',
    'inventory_pricing','seo','business_analyst','security_quality'
  )),
  task_type text not null check (task_type in (
    'product_research','social_media','website_update','customer_support',
    'competitor_research','trend_research','order_monitor','inventory_pricing',
    'seo_audit','business_analysis','security_review','manager_report'
  )),
  interval_minutes integer not null check (interval_minutes between 1 and 10080),
  enabled boolean not null default true,
  next_run_at timestamptz not null default now(),
  last_enqueued_at timestamptz,
  last_run_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.agent_schedules (agent_name,task_type,interval_minutes) values
 ('manager','manager_report',5),
 ('product_research','product_research',60),
 ('social_media','social_media',360),
 ('website_updater','website_update',720),
 ('customer_support','customer_support',5),
 ('competitor_intelligence','competitor_research',720),
 ('trend_intelligence','trend_research',720),
 ('order_fulfilment_monitor','order_monitor',5),
 ('inventory_pricing','inventory_pricing',30),
 ('seo','seo_audit',1440),
 ('business_analyst','business_analysis',720),
 ('security_quality','security_review',360)
on conflict (agent_name) do nothing;

create table if not exists public.agent_worker_state (
  id smallint primary key default 1 check (id=1),
  lock_until timestamptz not null default 'epoch'::timestamptz,
  last_tick_at timestamptz,
  last_status text,
  updated_at timestamptz not null default now()
);
insert into public.agent_worker_state (id) values (1) on conflict (id) do nothing;

alter table public.agent_schedules enable row level security;
alter table public.agent_worker_state enable row level security;

drop policy if exists agent_schedules_owner_only on public.agent_schedules;
create policy agent_schedules_owner_only on public.agent_schedules
for all to authenticated
using (public.has_role(auth.uid(),'owner_admin'))
with check (public.has_role(auth.uid(),'owner_admin'));

drop policy if exists agent_worker_state_owner_only on public.agent_worker_state;
create policy agent_worker_state_owner_only on public.agent_worker_state
for select to authenticated
using (public.has_role(auth.uid(),'owner_admin'));

grant select,insert,update,delete on public.agent_schedules to authenticated;
grant select on public.agent_worker_state to authenticated;

create or replace function public.arvant_cron_is_authorized(candidate text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select candidate is not null
     and length(candidate) >= 32
     and candidate = (
       select decrypted_secret
       from vault.decrypted_secrets
       where name='arvant_product_agent_secret'
       limit 1
     );
$$;

revoke all on function public.arvant_cron_is_authorized(text) from public, anon, authenticated;
grant execute on function public.arvant_cron_is_authorized(text) to service_role;

create or replace function public.claim_due_arvant_agent_schedules(p_limit integer default 5)
returns table(agent_name text, task_type text, interval_minutes integer, next_run_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with due as (
    select s.agent_name
    from public.agent_schedules s
    where s.enabled=true and s.next_run_at <= now()
    order by s.next_run_at asc
    for update skip locked
    limit greatest(1,least(coalesce(p_limit,5),12))
  ), updated as (
    update public.agent_schedules s
    set next_run_at=now() + make_interval(mins => s.interval_minutes),
        last_enqueued_at=now(),
        updated_at=now()
    from due
    where s.agent_name=due.agent_name
    returning s.agent_name,s.task_type,s.interval_minutes,s.next_run_at
  )
  select * from updated;
end;
$$;

revoke all on function public.claim_due_arvant_agent_schedules(integer) from public, anon, authenticated;
grant execute on function public.claim_due_arvant_agent_schedules(integer) to service_role;

-- Reuse the existing hosted minute scheduler; the worker dispatches all due agents.
select cron.schedule(
  'arvant-product-discovery-minute',
  '* * * * *',
  $job$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name='arvant_product_agent_url' limit 1),
      headers := jsonb_build_object(
        'Content-Type','application/json',
        'x-arvant-cron-secret',
        (select decrypted_secret from vault.decrypted_secrets where name='arvant_product_agent_secret' limit 1)
      ),
      body := jsonb_build_object('scheduled',true),
      timeout_milliseconds := 55000
    )
    where exists (select 1 from vault.decrypted_secrets where name='arvant_product_agent_url')
      and exists (select 1 from vault.decrypted_secrets where name='arvant_product_agent_secret');
  $job$
);
