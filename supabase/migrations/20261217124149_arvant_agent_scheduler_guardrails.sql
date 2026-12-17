-- ARVANT scheduler and database hardening.
-- Keep all commerce switches disabled; this migration only fixes agent reliability
-- and limits exposed helper-function access.

alter table public.product_agent_state
  drop constraint if exists product_agent_state_query_index_check;
alter table public.product_agent_state
  add constraint product_agent_state_query_index_check
  check (query_index >= 0 and query_index <= 11);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = pg_catalog
as $function$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$function$;
revoke all on function public.set_updated_at() from public, anon, authenticated;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''))
  on conflict (id) do nothing;
  return new;
end;
$function$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace function public.has_role(_user_id uuid, _role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select _user_id is not null
     and _user_id = (select auth.uid())
     and exists (
       select 1
       from public.profiles p
       where p.id = _user_id
         and p.role = _role
     );
$function$;
revoke all on function public.has_role(uuid, text) from public, anon;
grant execute on function public.has_role(uuid, text) to authenticated;
