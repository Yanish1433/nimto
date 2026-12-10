-- Nimto: the third premium design, Mithila. Paste into Supabase > SQL Editor > Run, after 0009_premium_lokta.sql.
-- Safe to rerun.
--
--   * The template list gains 'mithila'.
--   * set_wedding_template() treats 'mithila' as premium, like 'mangal' and 'lokta': a wedding that is not paid
--     (is_paid) can not switch to it. Same signature, grants and error codes as 0009:
--       42501 not a member, 22023 unknown template, P0001 premium template needs payment.
--   * No data change: unlike 'lokta' in 0009, the old constraint made 'mithila' impossible, so no row holds it.
--   * No new columns: Mithila uses the card text added in 0008.
--
-- Keep the lists in step with src/templates/index.ts (`premium: true`) and TEMPLATE_IDS in src/lib/wedding-row.ts.

begin;

alter table public.weddings drop constraint if exists weddings_template_check;
alter table public.weddings
  add constraint weddings_template_check
  check (template in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab', 'mangal', 'mithila'));

create or replace function public.set_wedding_template(p_wedding uuid, p_template text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  paid boolean;
begin
  if p_wedding is null or not public.is_wedding_member(p_wedding) then
    raise exception 'not a member of this wedding' using errcode = '42501';
  end if;
  if p_template is null or p_template not in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab', 'mangal', 'mithila') then
    raise exception 'unknown template' using errcode = '22023';
  end if;
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  -- Premium templates. Keep in step with `premium: true` in src/templates/index.ts.
  if p_template in ('mangal', 'lokta', 'mithila') and not paid then
    raise exception 'premium template needs payment' using errcode = 'P0001';
  end if;
  update public.weddings set template = p_template where id = p_wedding;
end;
$$;

revoke execute on function public.set_wedding_template(uuid, text) from public, anon;
grant execute on function public.set_wedding_template(uuid, text) to authenticated;

commit;
