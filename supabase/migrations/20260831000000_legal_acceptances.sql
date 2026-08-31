-- Durable, append-only record of the legal document versions a user accepted
-- when their account was created.
--
-- The record is written by a server-side trigger on auth.users, not by client
-- code, so the stored user_id can only ever be the id of the row being created.

create table if not exists public.legal_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  terms_version text not null,
  privacy_version text not null,
  accepted_at timestamptz not null,
  created_at timestamptz not null default now(),
  -- One row per user per exact pair of versions. Keeps history available for
  -- future versions while preventing accidental duplicates.
  constraint legal_acceptances_user_versions_key
    unique (user_id, terms_version, privacy_version)
);

create index if not exists legal_acceptances_user_id_idx
  on public.legal_acceptances (user_id);

alter table public.legal_acceptances enable row level security;

-- Users may read only their own acceptance records.
drop policy if exists "legal_acceptances_select_own"
  on public.legal_acceptances;
create policy "legal_acceptances_select_own"
  on public.legal_acceptances
  for select
  to authenticated
  using (auth.uid() = user_id);

-- No insert/update/delete policies are defined, so with RLS enabled the client
-- cannot write or alter acceptance history. Privileges are revoked as well, so
-- the restriction does not depend on policy configuration alone.
revoke insert, update, delete on public.legal_acceptances from anon, authenticated;

-- Copies the accepted versions from signup metadata into the durable table.
create or replace function public.record_legal_acceptance()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_terms text;
  v_privacy text;
begin
  v_terms := new.raw_user_meta_data ->> 'terms_version';
  v_privacy := new.raw_user_meta_data ->> 'privacy_version';

  -- Accounts created without acceptance metadata (for example via the Supabase
  -- dashboard) are left alone rather than failing signup.
  if v_terms is null or v_privacy is null then
    return new;
  end if;

  -- accepted_at is always the server clock. A client-supplied timestamp is
  -- never trusted, so it cannot be backdated or forged.
  insert into public.legal_acceptances (
    user_id, terms_version, privacy_version, accepted_at
  )
  values (new.id, v_terms, v_privacy, now())
  on conflict (user_id, terms_version, privacy_version) do nothing;

  return new;
end;
$$;

-- The function is only ever reached through the trigger below; nothing may call
-- it directly with elevated privileges.
revoke all on function public.record_legal_acceptance() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_record_legal on auth.users;
create trigger on_auth_user_created_record_legal
  after insert on auth.users
  for each row
  execute function public.record_legal_acceptance();
