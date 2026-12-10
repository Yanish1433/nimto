-- Nimto: the second premium design, Lokta. Paste into Supabase > SQL Editor > Run, after 0008_premium_mangal.sql.
-- Safe to rerun.
--
--   * set_wedding_template() now treats 'lokta' as premium, like 'mangal': a wedding that is not paid (is_paid)
--     can not switch to it. Same signature, grants and error codes as 0008:
--       42501 not a member, 22023 unknown template, P0001 premium template needs payment.
--   * DATA CHANGE: 'lokta' has been an accepted value since 0003, with no design behind it (such a wedding showed
--     as Sindoor). An unpaid wedding holding it would get the premium card for free once the app knows the id,
--     so those rows move to the default free design, chameli. Paid weddings are left alone.
--   * No new columns: Lokta uses the card text added in 0008. The template list already allows 'lokta'.
--
-- Keep the premium list in step with src/templates/index.ts (`premium: true`).

begin;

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
  if p_template is null or p_template not in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab', 'mangal') then
    raise exception 'unknown template' using errcode = '22023';
  end if;
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  -- Premium templates. Keep in step with `premium: true` in src/templates/index.ts.
  if p_template in ('mangal', 'lokta') and not paid then
    raise exception 'premium template needs payment' using errcode = 'P0001';
  end if;
  update public.weddings set template = p_template where id = p_wedding;
end;
$$;

revoke execute on function public.set_wedding_template(uuid, text) from public, anon;
grant execute on function public.set_wedding_template(uuid, text) to authenticated;

update public.weddings set template = 'chameli' where template = 'lokta' and not is_paid;

commit;
