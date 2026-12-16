-- Grant the Edge Function's service role the minimum table access it requires.
-- RLS remains enabled; only the server-side service_role bypasses customer policies.
grant usage on schema public to service_role;
grant select,insert,update,delete on table
  public.agent_controls,
  public.agent_tasks,
  public.agent_runs,
  public.approval_requests,
  public.agent_schedules,
  public.agent_worker_state,
  public.product_agent_state,
  public.products,
  public.orders,
  public.support_tickets
to service_role;
