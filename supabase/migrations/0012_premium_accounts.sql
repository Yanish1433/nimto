-- Nimto: premium accounts. A listed account's own weddings are paid without paying. Safe to rerun.
-- It does not depend on 0010 or 0011. This file holds no real address: add yours in the SQL Editor.
--
-- Steps, in Supabase > SQL Editor:
--   (a) Run this whole file.
--   (b) Then add the account, in lower case (replace the placeholder):
--         -- insert into public.premium_accounts (email) values ('you@example.com') on conflict do nothing;
--   (c) Then run this whole file again (or only the backfill statement at the end), so the weddings the
--       account already owns become paid. Do the same whenever an account is added later:
--         -- update public.weddings w set is_paid = true where not w.is_paid and exists (select 1 from public.wedding_members m join auth.users u on u.id = m.user_id join public.premium_accounts p on p.email = lower(u.email) where m.wedding_id = w.id and m.role = 'owner' and u.email_confirmed_at is not null);
--
--   * is_paid unlocks every paid feature: all premium templates, the 10-photo gallery and any later one.
--   * premium_accounts: only the SQL Editor or the service role reads or changes it (no grants, no policies).
--   * Trigger wedding_members_premium: when a premium account makes itself the owner of a wedding (that is what
--     create_wedding() does), the wedding becomes paid. Someone else adding that account, as editor or owner,
--     changes nothing, so a stranger can not get a paid wedding that way. The email must be confirmed.
--   * The backfill covers weddings where a premium account is an owner. It can not tell a wedding the account
--     created from one where someone else made it an owner, so check the member list if that matters.
--   * Setting is_paid also runs the existing update triggers on weddings (0001 updated_at, 0003
--     weddings_unpublish_incomplete): a published wedding with a blank name or date goes back to draft.
--   * Removing a row from premium_accounts does not make its weddings unpaid again.

begin;

-- ---------------------------------------------------------------- table

create table if not exists public.premium_accounts (
  email text primary key constraint premium_accounts_email_lower check (email = lower(email)),
  note text,
  created_at timestamptz default now()
);

revoke all on public.premium_accounts from public, anon, authenticated;
alter table public.premium_accounts enable row level security;

-- ---------------------------------------------------------------- new weddings
-- security definer: a couple has no grant on premium_accounts, auth.users or weddings.is_paid.

create or replace function public.wedding_members_mark_premium()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Only the caller's own owner row: any owner may add anyone to their wedding (0001).
  if new.role = 'owner' and new.user_id = (select auth.uid()) and exists (
    select 1
    from auth.users u
    join public.premium_accounts p on p.email = lower(u.email)
    where u.id = new.user_id and u.email_confirmed_at is not null
  ) then
    update public.weddings set is_paid = true where id = new.wedding_id and not is_paid;
  end if;
  return null;
end;
$$;

revoke execute on function public.wedding_members_mark_premium() from public, anon, authenticated;

drop trigger if exists wedding_members_premium on public.wedding_members;
create trigger wedding_members_premium
  after insert on public.wedding_members
  for each row execute function public.wedding_members_mark_premium();

-- ---------------------------------------------------------------- backfill

update public.weddings w set is_paid = true
where not w.is_paid and exists (
  select 1
  from public.wedding_members m
  join auth.users u on u.id = m.user_id
  join public.premium_accounts p on p.email = lower(u.email)
  where m.wedding_id = w.id and m.role = 'owner' and u.email_confirmed_at is not null
);

commit;
