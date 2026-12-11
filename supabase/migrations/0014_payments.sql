-- Nimto: payments (eSewa, Khalti). One verified payment of Rs 1499 sets one wedding's is_paid. Safe to rerun.
-- It does not depend on 0013. This file holds no secret.
--
-- Steps, in Supabase > SQL Editor:
--   (a) Run this whole file.
--   (b) On your own machine (Git Bash), make the secret and its hash:
--         S=$(openssl rand -base64 32); echo "secret: $S"; printf %s "$S" | openssl dgst -sha256
--       The secret goes only into the app (`npx wrangler secret put PAYMENT_CONFIRM_SECRET`, or .dev.vars).
--   (c) Store only the hash (64 hex characters) here:
--         -- insert into public.payment_config (id, secret_sha256) values (1, decode('<64 hex characters>', 'hex'))
--         --   on conflict (id) do update set secret_sha256 = excluded.secret_sha256;
--
-- Threat model
--   * The app holds no service-role key, so the server talks to the database with the same publishable key a
--     browser has. Every function anon or authenticated may execute can therefore be called by anyone, straight
--     through PostgREST, with any arguments.
--   * So the functions that read or change a payment after it starts (get_payment, set_payment_provider_ref,
--     confirm_payment, mark_payment_failed) require PAYMENT_CONFIRM_SECRET, which only the Worker holds. The database keeps its
--     SHA-256 only. With no row in payment_config, all four refuse. The secret must be 32 random bytes or more.
--   * The app calls confirm_payment only after eSewa's status API or Khalti's lookup says the money arrived.
--   * start_payment needs no secret: it only writes a 'pending' row for a wedding the caller owns. The amount is
--     the constant below, never an argument, and a pending row unlocks nothing. While a pending row under 15
--     minutes old exists it returns that one instead, and it allows 10 rows per wedding in 24 hours.
--   * payments.live is the mode the app said it was in. It is only a label: the owner may pass anything. The app
--     decides from its own settings and uses the label only to refuse.
--   * mark_payment_failed records the provider's "no". It only touches a 'pending' row, and a 'failed' row can
--     still be confirmed if the provider later reports the money.
--   * confirm_payment takes the wedding from the payment row, never from an argument, so a payment started for
--     wedding W can only ever pay W. Confirming the same payment again changes nothing.
--   * payments and payment_config: only the SQL Editor or the service role reads or changes them (no grants, no
--     policies). Deleting a wedding or a user keeps the payment record.
--   * Setting is_paid also runs the existing update triggers on weddings (0001 updated_at, 0003
--     weddings_unpublish_incomplete): a published wedding with a blank name or date goes back to draft.

begin;

-- ---------------------------------------------------------------- tables

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid references public.weddings (id) on delete set null,
  user_id uuid references auth.users (id) on delete set null,
  provider text not null constraint payments_provider_check check (provider in ('esewa', 'khalti')),
  ref text not null unique,          -- ours: eSewa transaction_uuid, Khalti purchase_order_id
  provider_ref text unique,          -- Khalti pidx
  amount int not null constraint payments_amount_check check (amount > 0), -- paisa
  status text not null default 'pending' constraint payments_status_check check (status in ('pending', 'paid', 'failed')),
  live boolean not null,             -- started in live mode (false: test money)
  raw jsonb constraint payments_raw_size check (raw is null or pg_column_size(raw) < 8192), -- what the provider answered
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
-- For a table made by an earlier copy of this file, whose rows were all test payments.
alter table public.payments add column if not exists live boolean not null default false;
alter table public.payments alter column live drop default;
create index if not exists payments_wedding_created_idx on public.payments (wedding_id, created_at);

create table if not exists public.payment_config (
  id int primary key constraint payment_config_one_row check (id = 1),
  secret_sha256 bytea not null
);

revoke all on public.payments, public.payment_config from public, anon, authenticated;
alter table public.payments enable row level security;
alter table public.payment_config enable row level security;

-- ---------------------------------------------------------------- the secret check
-- The same error for a wrong secret and for none configured.

create or replace function public.check_payment_secret(p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.payment_config c
    where c.id = 1 and c.secret_sha256 = sha256(convert_to(p_secret, 'UTF8'))
  ) then
    raise exception 'payment not allowed' using errcode = '42501';
  end if;
end;
$$;

-- ---------------------------------------------------------------- start (the couple, signed in)

-- An earlier copy of this file had no p_live; leave no overload behind.
drop function if exists public.start_payment(uuid, text);

-- Returns {ref, amount} for a new payment, or {in_progress, ref} for the one already open.
-- Errors: 42501 not the owner, P0001 already paid, NMT10 too many payments today.
create or replace function public.start_payment(p_wedding uuid, p_provider text, p_live boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  price constant int := 149900; -- paisa, Rs 1499. Keep in step with PRICE_PAISA in src/lib/payments/price.ts.
  paid boolean;
  open_ref text;
  new_ref text := gen_random_uuid()::text;
begin
  if p_wedding is null or not public.is_wedding_owner(p_wedding) then
    raise exception 'not the owner of this wedding' using errcode = '42501';
  end if;
  if p_provider is null or p_provider not in ('esewa', 'khalti') then
    raise exception 'unknown provider' using errcode = '22023';
  end if;
  if p_live is null then
    raise exception 'unknown mode' using errcode = '22023';
  end if;
  -- The lock makes a second start for this wedding wait, so the checks below see the first one's row.
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  if paid then
    raise exception 'already paid' using errcode = 'P0001';
  end if;
  select p.ref into open_ref from public.payments p
  where p.wedding_id = p_wedding and p.status = 'pending' and p.created_at > now() - interval '15 minutes'
  order by p.created_at desc limit 1;
  if open_ref is not null then
    return jsonb_build_object('in_progress', true, 'ref', open_ref);
  end if;
  if (select count(*) from public.payments p
      where p.wedding_id = p_wedding and p.created_at > now() - interval '24 hours') >= 10 then
    raise exception 'too many payments today' using errcode = 'NMT10';
  end if;
  insert into public.payments (wedding_id, user_id, provider, ref, amount, live)
  values (p_wedding, (select auth.uid()), p_provider, new_ref, price, p_live);
  return jsonb_build_object('ref', new_ref, 'amount', price);
end;
$$;

-- ---------------------------------------------------------------- the server only (secret)
-- These work from the payment's own reference: the couple's session may have ended while they were paying.

create or replace function public.set_payment_provider_ref(p_ref text, p_provider_ref text, p_secret text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_payment_secret(p_secret);
  update public.payments set provider_ref = p_provider_ref
  where ref = p_ref and provider_ref is null and status = 'pending';
  if not found then
    raise exception 'no such pending payment' using errcode = 'P0001';
  end if;
end;
$$;

-- p_key is our ref or the provider's. Returns null when there is no such payment.
create or replace function public.get_payment(p_key text, p_secret text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_payment_secret(p_secret);
  return (
    select jsonb_build_object(
      'ref', p.ref, 'provider', p.provider, 'provider_ref', p.provider_ref,
      'amount', p.amount, 'status', p.status, 'live', p.live, 'subdomain', w.subdomain)
    from public.payments p
    left join public.weddings w on w.id = p.wedding_id
    where p.ref = p_key or p.provider_ref = p_key
    limit 1
  );
end;
$$;

create or replace function public.confirm_payment(p_ref text, p_provider text, p_amount int, p_secret text, p_raw jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  pay public.payments%rowtype;
begin
  perform public.check_payment_secret(p_secret);
  select * into pay from public.payments where ref = p_ref for update;
  if not found or pay.provider is distinct from p_provider or pay.amount is distinct from p_amount then
    raise exception 'payment does not match' using errcode = 'P0001';
  end if;
  if pay.status <> 'paid' then
    update public.payments set status = 'paid', paid_at = now(), raw = p_raw where id = pay.id;
    update public.weddings set is_paid = true where id = pay.wedding_id and not is_paid;
  end if;
  return true;
end;
$$;

-- Only for the provider's "cancelled" or "failed", never for no answer.
create or replace function public.mark_payment_failed(p_ref text, p_secret text, p_raw jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.check_payment_secret(p_secret);
  update public.payments set status = 'failed', raw = p_raw where ref = p_ref and status = 'pending';
end;
$$;

-- ---------------------------------------------------------------- privileges
-- Supabase grants execute on new functions to anon and authenticated by default, so revoke those by name too.

revoke execute on function public.check_payment_secret(text) from public, anon, authenticated;
revoke execute on function public.start_payment(uuid, text, boolean) from public, anon, authenticated;
revoke execute on function public.set_payment_provider_ref(text, text, text) from public, anon, authenticated;
revoke execute on function public.get_payment(text, text) from public, anon, authenticated;
revoke execute on function public.confirm_payment(text, text, int, text, jsonb) from public, anon, authenticated;
revoke execute on function public.mark_payment_failed(text, text, jsonb) from public, anon, authenticated;

grant execute on function public.start_payment(uuid, text, boolean) to authenticated;
-- anon too, because the provider's redirect back may arrive with no session. The secret is what protects these.
grant execute on function public.set_payment_provider_ref(text, text, text) to anon, authenticated;
grant execute on function public.get_payment(text, text) to anon, authenticated;
grant execute on function public.confirm_payment(text, text, int, text, jsonb) to anon, authenticated;
grant execute on function public.mark_payment_failed(text, text, jsonb) to anon, authenticated;

commit;
