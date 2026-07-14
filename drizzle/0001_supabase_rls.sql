alter table "public"."td_users"
  add constraint "td_users_auth_user_fk"
  foreign key ("id") references "auth"."users"("id") on delete cascade;

create schema if not exists "private";
revoke all on schema "private" from public;
grant usage on schema "private" to authenticated;

create or replace function "private"."td_is_admin"()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.td_memberships
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function "private"."td_is_admin"() from public;
revoke all on function "private"."td_is_admin"() from anon;
grant execute on function "private"."td_is_admin"() to authenticated;

alter table "public"."td_users" enable row level security;
alter table "public"."td_memberships" enable row level security;
alter table "public"."td_spaces" enable row level security;
alter table "public"."td_projects" enable row level security;
alter table "public"."td_tasks" enable row level security;
alter table "public"."td_task_checklist_items" enable row level security;
alter table "public"."td_task_events" enable row level security;
alter table "public"."td_recurrence_rules" enable row level security;
alter table "public"."td_task_suggestions" enable row level security;
alter table "public"."td_job_runs" enable row level security;
alter table "public"."td_ai_runs" enable row level security;
alter table "public"."td_metric_snapshots" enable row level security;

create policy "td_users_select_self"
on "public"."td_users" for select to authenticated
using ((select auth.uid()) = id);

create policy "td_users_update_self"
on "public"."td_users" for update to authenticated
using ((select auth.uid()) = id)
with check ((select auth.uid()) = id);

create policy "td_memberships_select_own_or_admin"
on "public"."td_memberships" for select to authenticated
using (
  (select auth.uid()) = user_id
  or (select private.td_is_admin())
);

create policy "td_spaces_owner_all"
on "public"."td_spaces" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_projects_owner_all"
on "public"."td_projects" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_tasks_owner_all"
on "public"."td_tasks" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_task_checklist_items_owner_all"
on "public"."td_task_checklist_items" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_task_events_owner_all"
on "public"."td_task_events" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_recurrence_rules_owner_all"
on "public"."td_recurrence_rules" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_task_suggestions_owner_all"
on "public"."td_task_suggestions" for all to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

create policy "td_ai_runs_owner_or_admin_all"
on "public"."td_ai_runs" for all to authenticated
using (
  (select auth.uid()) = owner_id
  or (select private.td_is_admin())
)
with check (
  (select auth.uid()) = owner_id
  or (select private.td_is_admin())
);

create policy "td_job_runs_admin_all"
on "public"."td_job_runs" for all to authenticated
using ((select private.td_is_admin()))
with check ((select private.td_is_admin()));

create policy "td_metric_snapshots_organization_select"
on "public"."td_metric_snapshots" for select to authenticated
using (
  exists (
    select 1
    from public.td_memberships
    where user_id = (select auth.uid())
      and organization_key = td_metric_snapshots.organization_key
  )
);
