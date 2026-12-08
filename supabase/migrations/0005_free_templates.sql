-- Nimto: free templates. Paste into Supabase > SQL Editor > Run, once, after 0004_photos.sql.
--
--   * The free tier is now Dabu, Chameli and Gulab Arch. No template needs payment right now, so the
--     premium list in set_wedding_template() is empty (the premium check stays, ready for the next one).
--   * The template list adds chameli and gulab. Sindoor stays on it so existing weddings keep rendering;
--     the app's design picker just no longer offers it.
--   * New weddings start on chameli (0001 defaulted to sindoor).
--   * set_wedding_template() is replaced with the same signature, grants and error codes as 0003:
--       42501 not a member, 22023 unknown template, P0001 premium template needs payment.
--
-- Keep the lists in step with src/templates/index.ts and TEMPLATE_IDS in src/lib/wedding-row.ts.

begin;

-- ---------------------------------------------------------------- template list and default

alter table public.weddings drop constraint weddings_template_check;
alter table public.weddings
  add constraint weddings_template_check
  check (template in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab'));

alter table public.weddings alter column template set default 'chameli';

-- ---------------------------------------------------------------- set_wedding_template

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
  if p_template is null or p_template not in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab') then
    raise exception 'unknown template' using errcode = '22023';
  end if;
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  -- Premium templates: none right now. Keep in step with `premium: true` in src/templates/index.ts.
  if p_template in ('') and not paid then
    raise exception 'premium template needs payment' using errcode = 'P0001';
  end if;
  update public.weddings set template = p_template where id = p_wedding;
end;
$$;

revoke execute on function public.set_wedding_template(uuid, text) from public, anon;
grant execute on function public.set_wedding_template(uuid, text) to authenticated;

commit;
