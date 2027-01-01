-- =============================================================================
-- Recur: Daily & Weekly Tasks — complete database setup
-- Run this FIRST in Supabase Dashboard -> SQL Editor -> New query -> Run.
-- Safe to re-run.
-- =============================================================================

create extension if not exists pgcrypto;

-- -----------------------------------------------------------------------------
-- user_settings
-- -----------------------------------------------------------------------------
create table if not exists public.user_settings (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  timezone   text not null default 'Europe/Paris',
  updated_at timestamptz not null default now()
);

-- Reject unknown IANA zones (a bad value would break the reset function) and
-- keep updated_at fresh.
create or replace function public.validate_user_settings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = new.timezone) then
    raise exception 'Invalid timezone: %', new.timezone using errcode = '22023';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_settings_validate on public.user_settings;
create trigger user_settings_validate
  before insert or update on public.user_settings
  for each row execute function public.validate_user_settings();

-- -----------------------------------------------------------------------------
-- tasks
-- -----------------------------------------------------------------------------
create table if not exists public.tasks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 200),
  frequency     text not null check (frequency in ('daily', 'weekly')),
  is_completed  boolean not null default false,
  occurrence_count  integer not null default 0 check (occurrence_count >= 0),
  occurrence_target integer not null default 1 check (occurrence_target >= 1),
  last_reset_at timestamptz not null default now(),
  created_at    timestamptz not null default now()
);

create index if not exists tasks_user_frequency_idx on public.tasks (user_id, frequency);
create index if not exists tasks_frequency_reset_idx on public.tasks (frequency, last_reset_at);

-- -----------------------------------------------------------------------------
-- Auto-create default settings on signup
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.user_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill settings for users who signed up before this script ran.
insert into public.user_settings (user_id)
select id from auth.users
on conflict (user_id) do nothing;

-- -----------------------------------------------------------------------------
-- Row Level Security (strict: each user only touches their own rows)
-- -----------------------------------------------------------------------------
alter table public.user_settings enable row level security;
alter table public.tasks enable row level security;

revoke all on public.user_settings from anon;
revoke all on public.tasks from anon;
grant select, insert, update on public.user_settings to authenticated;
grant select, insert, update, delete on public.tasks to authenticated;

drop policy if exists "settings_select_own" on public.user_settings;
drop policy if exists "settings_insert_own" on public.user_settings;
drop policy if exists "settings_update_own" on public.user_settings;

create policy "settings_select_own" on public.user_settings
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "settings_insert_own" on public.user_settings
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "settings_update_own" on public.user_settings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "tasks_select_own" on public.tasks;
drop policy if exists "tasks_insert_own" on public.tasks;
drop policy if exists "tasks_update_own" on public.tasks;
drop policy if exists "tasks_delete_own" on public.tasks;

create policy "tasks_select_own" on public.tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "tasks_insert_own" on public.tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "tasks_update_own" on public.tasks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "tasks_delete_own" on public.tasks
  for delete to authenticated using ((select auth.uid()) = user_id);

alter table public.tasks add column if not exists occurrence_count integer not null default 0;
alter table public.tasks add column if not exists occurrence_target integer not null default 1;
