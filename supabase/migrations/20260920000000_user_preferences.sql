-- One row per user for account-wide preferences. Currently holds only custom
-- currency codes; the row is created lazily (via client upsert) the first
-- time a user adds or removes a custom currency, so no backfill is needed for
-- existing users.

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  custom_currencies text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keeps updated_at current at the database level, so a client can never omit
-- or forge it. Narrowly named and scoped to this table rather than a shared
-- utility, since no reusable updated_at trigger exists elsewhere yet.
create or replace function public.set_user_preferences_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_user_preferences_updated_at
  on public.user_preferences;
create trigger set_user_preferences_updated_at
  before update on public.user_preferences
  for each row
  execute function public.set_user_preferences_updated_at();

alter table public.user_preferences enable row level security;

-- Users may read only their own preferences row.
drop policy if exists "user_preferences_select_own"
  on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

-- Users may create only their own row; user_id cannot be spoofed to another
-- account's id.
drop policy if exists "user_preferences_insert_own"
  on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

-- Users may update only their own row, and cannot reassign it to another user.
drop policy if exists "user_preferences_update_own"
  on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- No delete policy: a user's row is only ever removed by the auth.users
-- cascade on account deletion, never directly by the client.
revoke delete on public.user_preferences from anon, authenticated;
