-- Nimto Phase 1c: limits on what a couple can write. Paste into Supabase > SQL Editor > Run, once,
-- after 0001_weddings.sql.
--
-- This is the trust boundary: RLS decides whose rows a member may change, these decide what they may
-- put in them. The editor's Server Actions run the same checks first (src/lib/editor-fields.ts) to
-- show plain-word errors; keep the two in step.
--   * Lengths are char_length, so Nepali text counts letters, not bytes.
--   * A map link must start with https://. A javascript: link would run on the guest page.
--     It is at most 2000 characters.
--   * date_bs is the BS date as YYYY-MM-DD.

begin;

alter table public.weddings
  add constraint weddings_names_length check (
    char_length(couple_first_en) <= 80 and char_length(couple_first_ne) <= 80
    and char_length(couple_second_en) <= 80 and char_length(couple_second_ne) <= 80
  ),
  add constraint weddings_city_length check (char_length(city) <= 120),
  add constraint weddings_venue_length check (char_length(venue) <= 120),
  add constraint weddings_contact_length check (char_length(contact) <= 40),
  add constraint weddings_map_url_https check (map_url ~ '^https://'),
  add constraint weddings_map_url_length check (char_length(map_url) <= 2000),
  add constraint weddings_date_bs_format check (date_bs ~ '^\d{4}-\d{2}-\d{2}$');

alter table public.events
  add constraint events_name_length check (char_length(name) <= 80),
  add constraint events_venue_length check (char_length(venue) <= 120),
  add constraint events_dress_code_length check (char_length(dress_code) <= 120),
  add constraint events_map_url_https check (map_url ~ '^https://'),
  add constraint events_map_url_length check (char_length(map_url) <= 2000);

alter table public.sections
  add constraint sections_title_length check (char_length(title) <= 120),
  add constraint sections_body_en_length check (char_length(body_en) <= 5000),
  add constraint sections_body_ne_length check (char_length(body_ne) <= 5000);

-- A CHECK passes when its expression is null, so every nullable column above may still be left empty.

commit;
