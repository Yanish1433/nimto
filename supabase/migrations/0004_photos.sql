-- Nimto Phase 3: wedding photos. Paste into Supabase > SQL Editor > Run, once, after 0003_publish.sql.
--
--   * public.photos holds one row per picture: a cover (at most one) or gallery photos. The picture
--     itself lives in Cloudflare R2 under r2_key; the app writes the file and the row together.
--   * Members read and write their wedding's rows. Anon (and everyone else) reads only the rows of
--     published weddings, the same rule as events and sections.
--   * Gallery cap, enforced here and not only in the app: 15 photos on a free wedding, 50 once
--     is_paid. The cover does not count. The trigger locks the wedding row first (for update, as in
--     0003), so two uploads at the same moment cannot both pass the count.
--   * r2_key must be 'w/<wedding id>/<uuid>.webp' (or .jpg), checked in the table itself, and a member
--     can update only `sort`: a row cannot be pointed at another wedding's file.
--   * Deleting a wedding deletes its rows (cascade) but not the files in R2: those become orphans.
--
-- Errors, which the app's upload route turns into plain words:
--   42501  not a member of this wedding (row-level security)
--   P0001  'photo limit reached'
--   23505  a second cover (index photos_one_cover)

begin;

-- ---------------------------------------------------------------- table

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  kind text not null check (kind in ('cover', 'gallery')),
  r2_key text not null unique,
  width integer not null check (width between 1 and 4000),
  height integer not null check (height between 1 and 4000),
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  -- Same shape the app builds in src/lib/photos.ts (photoKey). Keep the two in step.
  constraint photos_key_matches_wedding check (
    r2_key ~ ('^w/' || wedding_id::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg)$')
  )
);

create index photos_wedding_idx on public.photos (wedding_id, sort);
create unique index photos_one_cover on public.photos (wedding_id) where kind = 'cover';

-- ---------------------------------------------------------------- the cap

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
  -- Keep in step with galleryCap() in src/lib/photos.ts.
  if taken >= (case when coalesce(paid, false) then 50 else 15 end) then
    raise exception 'photo limit reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger photos_check_cap
  before insert on public.photos
  for each row execute function public.photos_check_cap();

revoke execute on function public.photos_check_cap() from public, anon, authenticated;

-- ---------------------------------------------------------------- grants and row-level security

revoke all on public.photos from anon, authenticated;
grant select on public.photos to anon, authenticated;
grant insert, delete on public.photos to authenticated;
grant update (sort) on public.photos to authenticated;

alter table public.photos enable row level security;

create policy "photos of published weddings are public"
  on public.photos for select to anon, authenticated
  using (exists (select 1 from public.weddings w where w.id = wedding_id and w.status = 'published'));

create policy "members read photos"
  on public.photos for select to authenticated
  using (public.is_wedding_member(wedding_id));

create policy "members add photos"
  on public.photos for insert to authenticated
  with check (public.is_wedding_member(wedding_id));

create policy "members reorder photos"
  on public.photos for update to authenticated
  using (public.is_wedding_member(wedding_id))
  with check (public.is_wedding_member(wedding_id));

create policy "members delete photos"
  on public.photos for delete to authenticated
  using (public.is_wedding_member(wedding_id));

commit;
