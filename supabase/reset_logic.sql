-- =============================================================================
-- Recur: timezone-aware reset function + hourly pg_cron job
-- Run this SECOND (after schema.sql) in Supabase Dashboard -> SQL Editor.
-- Safe to re-run.
-- =============================================================================

-- check_and_reset_tasks(p_user_id)
--   * Called by the app (authenticated): always scoped to the caller; passing
--     another user's id is rejected.
--   * Called by pg_cron / SQL editor (no JWT): p_user_id = null resets every
--     user, or pass an id to reset just one.
--   Daily boundary  = most recent local midnight in the user's timezone.
--   Weekly boundary = most recent local Monday 00:00 (= Sunday 24:00).
--   Every task older than its boundary is unchecked AND has last_reset_at
--   advanced, so an item completed later in the same period is not re-reset.
--   Returns the number of tasks reset.
create or replace function public.check_and_reset_tasks(p_user_id uuid default null)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller uuid := auth.uid();
  v_target uuid := p_user_id;
  v_daily  integer := 0;
  v_weekly integer := 0;
begin
  if v_caller is not null then
    if p_user_id is not null and p_user_id <> v_caller then
      raise exception 'Not allowed to reset tasks for another user' using errcode = '42501';
    end if;
    v_target := v_caller;
  end if;

  with zones as (
    select t.id,
           coalesce(s.timezone, 'Europe/Paris') as tz
    from public.tasks t
    left join public.user_settings s on s.user_id = t.user_id
    where t.frequency = 'daily'
      and (v_target is null or t.user_id = v_target)
  )
  update public.tasks t
     set is_completed = false,
         occurrence_count = 0,
         last_reset_at = now()
    from zones z
   where t.id = z.id
     and t.last_reset_at < (date_trunc('day', now() at time zone z.tz) at time zone z.tz);
  get diagnostics v_daily = row_count;

  with zones as (
    select t.id,
           coalesce(s.timezone, 'Europe/Paris') as tz
    from public.tasks t
    left join public.user_settings s on s.user_id = t.user_id
    where t.frequency = 'weekly'
      and (v_target is null or t.user_id = v_target)
  )
  update public.tasks t
     set is_completed = false,
         occurrence_count = 0,
         last_reset_at = now()
    from zones z
   where t.id = z.id
     -- ISO weeks start on Monday, so this is local Sunday 24:00 / Monday 00:00.
     and t.last_reset_at < (date_trunc('week', now() at time zone z.tz) at time zone z.tz);
  get diagnostics v_weekly = row_count;

  return v_daily + v_weekly;
end;
$$;

-- Only signed-in users (scoped to themselves) and privileged roles may call it.
revoke all on function public.check_and_reset_tasks(uuid) from public;
revoke all on function public.check_and_reset_tasks(uuid) from anon;
grant execute on function public.check_and_reset_tasks(uuid) to authenticated;
grant execute on function public.check_and_reset_tasks(uuid) to service_role;

-- -----------------------------------------------------------------------------
-- Hourly background job (free tier: no external cron needed)
-- If the "create extension" line errors, enable pg_cron in
-- Dashboard -> Database -> Extensions, then re-run this file.
-- -----------------------------------------------------------------------------
create extension if not exists pg_cron with schema pg_catalog;

-- cron.schedule upserts by job name, so re-running does not duplicate the job.
-- Tip: users in :30/:45 offset zones (e.g. Asia/Kolkata) are reset by the app on
-- load/focus; change to '*/15 * * * *' if you want the background job to match.
select cron.schedule(
  'recur-reset-tasks-hourly',
  '0 * * * *',
  $$select public.check_and_reset_tasks();$$
);

-- Inspect: select * from cron.job;  select * from cron.job_run_details order by start_time desc limit 20;
-- Remove:  select cron.unschedule('recur-reset-tasks-hourly');
