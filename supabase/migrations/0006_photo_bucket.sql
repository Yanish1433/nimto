-- Nimto Phase 3b: wedding photos move to Supabase Storage. Paste into Supabase > SQL Editor > Run, once, after 0005_free_templates.sql.
--
--   * A public-read bucket `wedding-photos` (1.5 MB per file, WebP or JPEG only). "Public" means the file URL
--     works without a policy, so there is NO anon SELECT policy on storage.objects: anyone can fetch a photo
--     whose exact URL they have, but nobody can LIST other weddings' photos (drafts included) through the API.
--   * Row-level security on storage.objects for that bucket only: a member of the wedding whose id is the 2nd path
--     segment (w/<wedding id>/<uuid>.webp|jpg) may SELECT, INSERT and DELETE. SELECT is there because the
--     storage API's remove() needs it. There is no UPDATE policy: the app uploads with upsert:false.
--     The path is checked against the exact key shape BEFORE the uuid cast, so a bad path is denied, not an error.
--     Membership uses public.is_wedding_member from 0001, the same check as 0004.
--   * This file does not alter storage.objects (the SQL editor does not own it); it only creates policies.
--   * The photo caps change: a FREE wedding holds only its cover (no gallery); a PAID wedding (is_paid) holds a
--     cover plus up to 10 gallery photos. public.photos_check_cap() is replaced; the row lock, the
--     'photo limit reached' error (P0001) and the one-cover index photos_one_cover stay. Keep in step with
--     galleryCap() in src/lib/photos.ts.
--   * public.photos.r2_key keeps its name but now means "storage key" (the path in the bucket, or in R2).
--   * Files whose row was never saved (a member who uploads straight to storage) are not counted by the cap: an
--     orphan sweep is a later job.
--
-- Errors: 42501 for storage RLS and photos RLS (not a member); P0001 'photo limit reached'.

begin;

-- ---------------------------------------------------------------- the bucket

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wedding-photos', 'wedding-photos', true, 1500000, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------- who may touch which path

-- True only for a path of the exact shape w/<uuid>/<uuid>.webp|jpg whose wedding the caller is a member of.
-- CASE guarantees the pattern is tested before the uuid cast.
create or replace function public.is_photo_path_member(path text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select case
    when path ~ '^w/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$'
      then public.is_wedding_member(((storage.foldername(path))[2])::uuid)
    else false
  end
$$;

revoke execute on function public.is_photo_path_member(text) from public, anon;
grant execute on function public.is_photo_path_member(text) to authenticated;

create policy "members list their wedding photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'wedding-photos' and public.is_photo_path_member(name));

create policy "members upload their wedding photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'wedding-photos' and public.is_photo_path_member(name));

create policy "members delete their wedding photos"
  on storage.objects for delete to authenticated
  using (bucket_id = 'wedding-photos' and public.is_photo_path_member(name));

-- ---------------------------------------------------------------- the new caps

create or replace function public.photos_check_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  paid boolean;
  taken integer;
begin
  if new.kind <> 'gallery' then
    return new;
  end if;
  -- Lock the wedding: a second upload waits here until this insert is committed, then counts again.
  select w.is_paid into paid from public.weddings w where w.id = new.wedding_id for update;
  select count(*) into taken from public.photos p where p.wedding_id = new.wedding_id and p.kind = 'gallery';
  -- Keep in step with galleryCap() in src/lib/photos.ts: free = no gallery, paid = 10.
  if taken >= (case when coalesce(paid, false) then 10 else 0 end) then
    raise exception 'photo limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

commit;
