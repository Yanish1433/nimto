-- Nimto Phase 2a: template and publish go through the app. Paste into Supabase > SQL Editor > Run, once,
-- after 0002_content_limits.sql.
--
--   * A couple can no longer update weddings.template, .status or .subdomain directly (0001 granted it).
--     Every other editor column keeps its update grant, so the editor's autosave is unchanged.
--   * set_wedding_template() changes the template: members only, a known template, and the premium
--     one (dabu) only once is_paid is true.
--   * set_wedding_status() publishes or unpublishes: members only, and a wedding goes live only with
--     both English names and the AD date filled in. Going back to draft is always allowed.
--   * A published wedding whose English name or date is cleared goes back to draft by itself
--     (trigger weddings_unpublish_incomplete), so a blank invite never stays live.
--   * The template list now holds the designs still to come (lokta, janti), so they need no migration.
--     The app shows only the templates in src/templates/index.ts; keep the premium list in step with it.
--
-- Errors, which the editor's Server Actions turn into plain words:
--   42501  not a member of this wedding (or not signed in)
--   22023  a template or status that isn't on the list
--   P0001  'premium template needs payment' / 'wedding is incomplete'

begin;

-- ---------------------------------------------------------------- column grants

revoke update (template, status, subdomain) on public.weddings from authenticated;

-- ---------------------------------------------------------------- template list
-- 0001's inline check got Postgres's default name, weddings_template_check. Dropping it by that name
-- fails loudly (and changes nothing) if it is ever different.

alter table public.weddings drop constraint weddings_template_check;
alter table public.weddings
  add constraint weddings_template_check check (template in ('sindoor', 'lokta', 'janti', 'dabu'));

-- ---------------------------------------------------------------- set_wedding_template

create function public.set_wedding_template(p_wedding uuid, p_template text)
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
  if p_template is null or p_template not in ('sindoor', 'lokta', 'janti', 'dabu') then
    raise exception 'unknown template' using errcode = '22023';
  end if;
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  -- Premium templates. Keep in step with `premium: true` in src/templates/index.ts.
  if p_template in ('dabu') and not paid then
    raise exception 'premium template needs payment' using errcode = 'P0001';
  end if;
  update public.weddings set template = p_template where id = p_wedding;
end;
$$;

-- ---------------------------------------------------------------- set_wedding_status

create function public.set_wedding_status(p_wedding uuid, p_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  w record;
begin
  if p_wedding is null or not public.is_wedding_member(p_wedding) then
    raise exception 'not a member of this wedding' using errcode = '42501';
  end if;
  if p_status is null or p_status not in ('draft', 'published') then
    raise exception 'unknown status' using errcode = '22023';
  end if;
  select x.couple_first_en, x.couple_second_en, x.date_ad into w
    from public.weddings x where x.id = p_wedding for update;
  -- A blank invite never goes live. Same rule as missingForPublish() in src/lib/publish.ts.
  if p_status = 'published'
     and (btrim(w.couple_first_en) = '' or btrim(w.couple_second_en) = '' or w.date_ad is null) then
    raise exception 'wedding is incomplete' using errcode = 'P0001';
  end if;
  update public.weddings set status = p_status where id = p_wedding;
end;
$$;

-- ---------------------------------------------------------------- a live page never goes blank
-- set_wedding_status() checks once, when publishing. After that the editor still saves the names
-- and the date one by one, so a couple could clear one while the page is live. This trigger takes
-- such a row back to draft in the same update: the save goes through, the page goes offline.
-- The editor reads the status back from the save and says why.

create function public.weddings_unpublish_incomplete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published'
     and (btrim(new.couple_first_en) = '' or btrim(new.couple_second_en) = '' or new.date_ad is null) then
    new.status := 'draft';
  end if;
  return new;
end;
$$;

create trigger weddings_unpublish_incomplete
  before update on public.weddings
  for each row execute function public.weddings_unpublish_incomplete();

revoke execute on function public.weddings_unpublish_incomplete() from public, anon, authenticated;
revoke execute on function public.set_wedding_template(uuid, text) from public, anon;
revoke execute on function public.set_wedding_status(uuid, text) from public, anon;
grant execute on function public.set_wedding_template(uuid, text) to authenticated;
grant execute on function public.set_wedding_status(uuid, text) to authenticated;

commit;
