-- PLAYFORM AI workforce foundation.
-- All agent execution is disabled by default. No agent may move money,
-- publish content, place supplier orders, or change store safety controls.

create table if not exists public.agent_controls (
  id smallint primary key default 1 check (id = 1),
  ai_runs_enabled boolean not null default false,
  manual_runs_enabled boolean not null default true,
  scheduled_runs_enabled boolean not null default false,
  max_runs_per_day integer not null default 5 check (max_runs_per_day between 1 and 100),
  max_output_tokens integer not null default 1200 check (max_output_tokens between 100 and 8000),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into public.agent_controls (id) values (1) on conflict (id) do nothing;

create table if not exists public.agent_tasks (
  id uuid primary key default gen_random_uuid(),
  task_type text not null check (task_type in (
    'product_research','social_media','website_update','customer_support',
    'competitor_research','trend_research','order_monitor','inventory_pricing',
    'seo_audit','business_analysis','security_review','manager_report'
  )),
  assigned_agent text not null check (assigned_agent in (
    'manager','product_research','social_media','website_updater','customer_support',
    'competitor_intelligence','trend_intelligence','order_fulfilment_monitor',
    'inventory_pricing','seo','business_analyst','security_quality'
  )),
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'queued' check (status in ('queued','running','needs_approval','completed','failed','cancelled')),
  task_input jsonb not null default '{}'::jsonb check (jsonb_typeof(task_input) = 'object'),
  result_summary text,
  result_data jsonb check (result_data is null or jsonb_typeof(result_data) = 'object'),
  requires_approval boolean not null default true,
  dedupe_key text unique,
  requested_by uuid references auth.users(id),
  scheduled_for timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.agent_tasks(id) on delete cascade,
  agent_name text not null check (agent_name in (
    'manager','product_research','social_media','website_updater','customer_support',
    'competitor_intelligence','trend_intelligence','order_fulfilment_monitor',
    'inventory_pricing','seo','business_analyst','security_quality'
  )),
  status text not null default 'queued' check (status in ('queued','running','succeeded','failed','timed_out','cancelled')),
  provider text,
  model text,
  input_summary text,
  output_summary text,
  usage jsonb not null default '{}'::jsonb check (jsonb_typeof(usage) = 'object'),
  error_code text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.approval_requests (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references public.agent_tasks(id) on delete cascade,
  action_type text not null,
  proposed_action jsonb not null check (jsonb_typeof(proposed_action) = 'object'),
  rationale text not null,
  evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
  risk_level text not null default 'medium' check (risk_level in ('low','medium','high','critical')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled','expired')),
  requested_by uuid references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_agent_tasks_status_created
  on public.agent_tasks(status, created_at desc);
create index if not exists idx_agent_tasks_agent_status
  on public.agent_tasks(assigned_agent, status, created_at desc);
create index if not exists idx_agent_runs_task_created
  on public.agent_runs(task_id, created_at desc);
create index if not exists idx_approval_requests_status_created
  on public.approval_requests(status, created_at desc);

drop trigger if exists agent_tasks_set_updated_at on public.agent_tasks;
create trigger agent_tasks_set_updated_at
before update on public.agent_tasks
for each row execute procedure public.set_updated_at();

drop trigger if exists approval_requests_set_updated_at on public.approval_requests;
create trigger approval_requests_set_updated_at
before update on public.approval_requests
for each row execute procedure public.set_updated_at();

alter table public.agent_controls enable row level security;
alter table public.agent_tasks enable row level security;
alter table public.agent_runs enable row level security;
alter table public.approval_requests enable row level security;

drop policy if exists agent_controls_owner_admin_only on public.agent_controls;
create policy agent_controls_owner_admin_only on public.agent_controls
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists agent_tasks_owner_admin_only on public.agent_tasks;
create policy agent_tasks_owner_admin_only on public.agent_tasks
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists agent_runs_owner_admin_only on public.agent_runs;
create policy agent_runs_owner_admin_only on public.agent_runs
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists approval_requests_owner_admin_only on public.approval_requests;
create policy approval_requests_owner_admin_only on public.approval_requests
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

grant select, insert, update, delete on public.agent_controls to authenticated;
grant select, insert, update, delete on public.agent_tasks to authenticated;
grant select, insert, update, delete on public.agent_runs to authenticated;
grant select, insert, update, delete on public.approval_requests to authenticated;
