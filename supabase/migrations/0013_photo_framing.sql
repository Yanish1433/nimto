-- Nimto: photo framing. The couple chooses which part of each photo its slot shows. Safe to rerun.
-- It needs 0004_photos.sql and nothing later.
--
-- Steps, in Supabase > SQL Editor:
--   (a) Run this whole file, once (running it again changes nothing).
--   (b) Then run supabase/tests/rls_check.sql (after all the migrations): every `pass` must be true.
--
--   * focus_x, focus_y (0..1) are a focal point on the picture, zoom (1..4) magnifies around it. All null: not
--     framed, the template's default. The file itself is never changed. Same limits as src/lib/framing.ts.
--   * A member may update these three columns (and sort, from 0004) on their own wedding's photos. The
--     "members reorder photos" policy from 0004 already limits updates to members; anon gets nothing.
--   * Before this is run the app works as before; only saving a framing is refused with a plain message.

begin;

alter table public.photos add column if not exists focus_x real;
alter table public.photos add column if not exists focus_y real;
alter table public.photos add column if not exists zoom real;

alter table public.photos drop constraint if exists photos_focus_x_range;
alter table public.photos add constraint photos_focus_x_range check (focus_x between 0 and 1);
alter table public.photos drop constraint if exists photos_focus_y_range;
alter table public.photos add constraint photos_focus_y_range check (focus_y between 0 and 1);
alter table public.photos drop constraint if exists photos_zoom_range;
alter table public.photos add constraint photos_zoom_range check (zoom between 1 and 4);

grant update (focus_x, focus_y, zoom) on public.photos to authenticated;

commit;

-- PostgREST reads the new columns at once.
notify pgrst, 'reload schema';
