-- Nimto: the first premium design, Mangal. Paste into Supabase > SQL Editor > Run, once, after 0007_free_moment_photo.sql.
-- It can be run again safely.
--
--   * New optional card text on weddings, used by Mangal only: the groom's and bride's parents and the
--     families' line (each in English and Nepali), and a short list of contacts (name + phone).
--     Contacts are shown on the public guest page, so the editor says so.
--   * Limits, in step with src/lib/editor-fields.ts (the editor runs the same checks first):
--       parents <= 160 characters, families <= 120, contacts: an array of at most 6 {name, phone},
--       name <= 60 characters, phone digits and spaces with an optional leading + (7 to 16 characters).
--   * Column grants: 0001 granted UPDATE on weddings column by column, so a new column is not writable by
--     the editor until it is granted here. Without this every save of these fields fails "permission denied".
--   * The template list gains 'mangal', and set_wedding_template() treats 'mangal' as premium: a wedding
--     that is not paid (is_paid) can not switch to it. Same signature, grants and error codes as 0005:
--       42501 not a member, 22023 unknown template, P0001 premium template needs payment.
--
-- Keep the lists in step with src/templates/index.ts (`premium: true`) and TEMPLATE_IDS in src/lib/wedding-row.ts.

begin;

-- ---------------------------------------------------------------- columns

alter table public.weddings
  add column if not exists groom_parents_en text,
  add column if not exists groom_parents_ne text,
  add column if not exists bride_parents_en text,
  add column if not exists bride_parents_ne text,
  add column if not exists families_en text,
  add column if not exists families_ne text,
  add column if not exists contacts jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------- limits
-- A CHECK can not hold a subquery, so the list check is a function. It never raises: anything that is
-- not the right shape is simply "not valid".

create or replace function public.contacts_valid(c jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when c is null or jsonb_typeof(c) <> 'array' then false
    when jsonb_array_length(c) > 6 then false
    else not exists (
      select 1
      from jsonb_array_elements(c) as e
      where jsonb_typeof(e) is distinct from 'object'
         or jsonb_typeof(e -> 'name') is distinct from 'string'
         or jsonb_typeof(e -> 'phone') is distinct from 'string'
         or char_length(e ->> 'name') > 60
         or (e ->> 'phone') !~ '^\+?[0-9 ]{7,16}$'
    )
  end
$$;

alter table public.weddings drop constraint if exists weddings_mangal_text_length;
alter table public.weddings
  add constraint weddings_mangal_text_length check (
    char_length(groom_parents_en) <= 160 and char_length(groom_parents_ne) <= 160
    and char_length(bride_parents_en) <= 160 and char_length(bride_parents_ne) <= 160
    and char_length(families_en) <= 120 and char_length(families_ne) <= 120
  );

alter table public.weddings drop constraint if exists weddings_contacts_check;
alter table public.weddings
  add constraint weddings_contacts_check check (public.contacts_valid(contacts));

-- ---------------------------------------------------------------- column grants
-- The editor writes these through the signed-in client. RLS still limits it to the member's own wedding.

grant update (groom_parents_en, groom_parents_ne, bride_parents_en, bride_parents_ne, families_en, families_ne, contacts)
  on public.weddings to authenticated;

-- ---------------------------------------------------------------- template list

alter table public.weddings drop constraint if exists weddings_template_check;
alter table public.weddings
  add constraint weddings_template_check
  check (template in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab', 'mangal'));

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
  if p_template is null or p_template not in ('sindoor', 'lokta', 'janti', 'dabu', 'chameli', 'gulab', 'mangal') then
    raise exception 'unknown template' using errcode = '22023';
  end if;
  select w.is_paid into paid from public.weddings w where w.id = p_wedding for update;
  -- Premium templates. Keep in step with `premium: true` in src/templates/index.ts.
  if p_template in ('mangal') and not paid then
    raise exception 'premium template needs payment' using errcode = 'P0001';
  end if;
  update public.weddings set template = p_template where id = p_wedding;
end;
$$;

revoke execute on function public.set_wedding_template(uuid, text) from public, anon;
grant execute on function public.set_wedding_template(uuid, text) to authenticated;

commit;
