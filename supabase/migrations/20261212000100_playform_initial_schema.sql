-- PLAYFORM initial schema.
-- Safe defaults: the store is paused, payments are off, supplier auto-pay is off.
-- Apply only to the PLAYFORM Supabase project after reviewing this migration.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'customer' check (role in ('customer','owner_admin','support_agent')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.has_role(_user_id uuid, _role text)
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = _user_id and role = _role
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_playform on auth.users;
create trigger on_auth_user_created_playform
after insert on auth.users
for each row execute procedure public.handle_new_user();

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  category text not null default 'accessories',
  image_url text,
  status text not null default 'draft' check (status in ('draft','review','active','paused','retired')),
  supplier text not null default 'CJdropshipping',
  supplier_product_id text,
  supplier_sku text,
  supplier_cost_usd numeric(12,2),
  shipping_cost_usd numeric(12,2),
  retail_price_cad numeric(12,2),
  currency text not null default 'CAD',
  stock_checked_at timestamptz,
  stock_verified boolean not null default false,
  shipping_checked_at timestamptz,
  parent_approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  supplier_variant_id text,
  sku text not null unique,
  title text not null,
  option_values jsonb not null default '{}'::jsonb,
  supplier_cost_usd numeric(12,2),
  verified_stock integer not null default 0 check (verified_stock >= 0),
  stock_checked_at timestamptz,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid not null references auth.users(id),
  status text not null default 'awaiting_review' check (status in ('awaiting_review','payment_pending','paid','supplier_pending','supplier_accepted','processing','shipped','delivered','cancelled','refunded','needs_attention')),
  currency text not null default 'CAD',
  subtotal numeric(12,2) not null default 0,
  shipping_total numeric(12,2) not null default 0,
  tax_total numeric(12,2) not null default 0,
  grand_total numeric(12,2) not null default 0,
  shipping_address jsonb,
  customer_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id),
  variant_id uuid references public.product_variants(id),
  product_title text not null,
  variant_title text,
  sku text,
  quantity integer not null check (quantity > 0 and quantity <= 20),
  unit_price numeric(12,2) not null,
  supplier_cost_snapshot numeric(12,2),
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null default 'stripe',
  provider_payment_id text,
  status text not null default 'not_started' check (status in ('not_started','requires_action','authorized','captured','failed','cancelled','refunded','partially_refunded')),
  amount numeric(12,2) not null,
  currency text not null default 'CAD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.supplier_orders (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  supplier text not null default 'CJdropshipping',
  supplier_order_id text,
  status text not null default 'not_submitted' check (status in ('not_submitted','draft','submitted_unpaid','accepted','paid','processing','shipped','rejected','cancelled','needs_review')),
  supplier_cost_usd numeric(12,2),
  shipping_cost_usd numeric(12,2),
  payment_reference text,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (supplier, supplier_order_id)
);

create table if not exists public.shipments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  carrier text,
  tracking_number text,
  tracking_url text,
  status text not null default 'pending',
  shipped_at timestamptz,
  delivered_at timestamptz,
  last_checked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  order_id uuid references public.orders(id),
  category text not null default 'general' check (category in ('general','shipping','refund_request','return_request','damaged_item','wrong_item','payment','other')),
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','needs_review','in_progress','waiting_customer','resolved','closed')),
  assigned_to uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references auth.users(id),
  sender_role text not null check (sender_role in ('customer','assistant','system')),
  body text not null check (char_length(body) <= 4000),
  ticket_id uuid references public.support_tickets(id),
  created_at timestamptz not null default now()
);

create table if not exists public.automation_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  severity text not null default 'info' check (severity in ('info','warning','error','critical')),
  order_id uuid references public.orders(id),
  message text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.system_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_type text not null,
  severity text not null default 'warning' check (severity in ('info','warning','error','critical')),
  message text not null,
  acknowledged_at timestamptz,
  acknowledged_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id),
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.store_controls (
  id smallint primary key default 1 check (id = 1),
  emergency_stop boolean not null default true,
  new_orders_enabled boolean not null default false,
  payments_enabled boolean not null default false,
  auto_supplier_payment_enabled boolean not null default false,
  chatbot_mode text not null default 'read_only' check (chatbot_mode in ('off','read_only','support')),
  require_manual_review boolean not null default true,
  parent_approval_confirmed boolean not null default false,
  max_supplier_order_cad numeric(12,2) not null default 0 check (max_supplier_order_cad >= 0),
  max_daily_supplier_spend_cad numeric(12,2) not null default 0 check (max_daily_supplier_spend_cad >= 0),
  minimum_margin_percent numeric(5,2) not null default 35 check (minimum_margin_percent between 0 and 100),
  updated_by uuid references auth.users(id),
  updated_at timestamptz not null default now()
);

insert into public.store_controls (id) values (1) on conflict (id) do nothing;

create index if not exists idx_orders_customer_created on public.orders(customer_id, created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_supplier_orders_order on public.supplier_orders(order_id);
create index if not exists idx_shipments_order on public.shipments(order_id);
create index if not exists idx_tickets_customer_created on public.support_tickets(customer_id, created_at desc);
create index if not exists idx_chat_customer_created on public.chat_messages(customer_id, created_at desc);
create index if not exists idx_alerts_created on public.system_alerts(created_at desc);

do $$
declare t text;
begin
  foreach t in array array['profiles','products','product_variants','orders','payments','supplier_orders','support_tickets'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute procedure public.set_updated_at()', t);
  end loop;
end $$;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.supplier_orders enable row level security;
alter table public.shipments enable row level security;
alter table public.support_tickets enable row level security;
alter table public.chat_messages enable row level security;
alter table public.automation_logs enable row level security;
alter table public.system_alerts enable row level security;
alter table public.audit_logs enable row level security;
alter table public.store_controls enable row level security;

drop policy if exists profiles_read_self_or_admin on public.profiles;
create policy profiles_read_self_or_admin on public.profiles
for select to authenticated
using (id = auth.uid() or public.has_role(auth.uid(), 'owner_admin'));

grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
drop policy if exists profiles_update_own_name on public.profiles;
create policy profiles_update_own_name on public.profiles
for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists active_products_public_read on public.products;
create policy active_products_public_read on public.products
for select to anon, authenticated using (status = 'active');
drop policy if exists products_admin_all on public.products;
create policy products_admin_all on public.products
for all to authenticated
using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists active_variants_public_read on public.product_variants;
create policy active_variants_public_read on public.product_variants
for select to anon, authenticated
using (is_active and exists (select 1 from public.products p where p.id = product_id and p.status = 'active'));
drop policy if exists variants_admin_all on public.product_variants;
create policy variants_admin_all on public.product_variants
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists orders_customer_or_admin_read on public.orders;
create policy orders_customer_or_admin_read on public.orders
for select to authenticated using (customer_id = auth.uid() or public.has_role(auth.uid(), 'owner_admin'));
drop policy if exists orders_admin_all on public.orders;
create policy orders_admin_all on public.orders
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists order_items_customer_or_admin_read on public.order_items;
create policy order_items_customer_or_admin_read on public.order_items
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.has_role(auth.uid(), 'owner_admin')))
);
drop policy if exists order_items_admin_all on public.order_items;
create policy order_items_admin_all on public.order_items
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists payments_admin_only on public.payments;
create policy payments_admin_only on public.payments
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists supplier_orders_admin_only on public.supplier_orders;
create policy supplier_orders_admin_only on public.supplier_orders
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists shipments_customer_or_admin_read on public.shipments;
create policy shipments_customer_or_admin_read on public.shipments
for select to authenticated using (
  exists (select 1 from public.orders o where o.id = order_id and (o.customer_id = auth.uid() or public.has_role(auth.uid(), 'owner_admin')))
);
drop policy if exists shipments_admin_all on public.shipments;
create policy shipments_admin_all on public.shipments
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

drop policy if exists tickets_customer_read on public.support_tickets;
create policy tickets_customer_read on public.support_tickets
for select to authenticated using (customer_id = auth.uid() or public.has_role(auth.uid(), 'owner_admin') or public.has_role(auth.uid(), 'support_agent'));
drop policy if exists tickets_customer_create on public.support_tickets;
create policy tickets_customer_create on public.support_tickets
for insert to authenticated with check (customer_id = auth.uid());

drop policy if exists chat_customer_read on public.chat_messages;
create policy chat_customer_read on public.chat_messages
for select to authenticated using (customer_id = auth.uid() or public.has_role(auth.uid(), 'owner_admin') or public.has_role(auth.uid(), 'support_agent'));

drop policy if exists logs_admin_read on public.automation_logs;
create policy logs_admin_read on public.automation_logs
for select to authenticated using (public.has_role(auth.uid(), 'owner_admin'));
drop policy if exists alerts_admin_all on public.system_alerts;
create policy alerts_admin_all on public.system_alerts
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));
drop policy if exists audit_admin_read on public.audit_logs;
create policy audit_admin_read on public.audit_logs
for select to authenticated using (public.has_role(auth.uid(), 'owner_admin'));
drop policy if exists controls_admin_all on public.store_controls;
create policy controls_admin_all on public.store_controls
for all to authenticated using (public.has_role(auth.uid(), 'owner_admin'))
with check (public.has_role(auth.uid(), 'owner_admin'));

-- Do not create a default admin. A parent/owner must sign up first, then promote
-- that exact auth user manually in SQL Editor (instructions in BACKEND_SETUP.md).


-- Explicit SQL privileges complement RLS. RLS alone does not grant access.
grant select on public.products, public.product_variants to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants to authenticated;

grant select on public.orders, public.order_items, public.shipments, public.support_tickets, public.chat_messages to authenticated;
grant insert on public.support_tickets to authenticated;

revoke all on function public.has_role(uuid, text) from public;
grant execute on function public.has_role(uuid, text) to authenticated;
