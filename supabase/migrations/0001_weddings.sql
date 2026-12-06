-- Nimto Phase 1: weddings, members, events, sections, with row-level security.
-- Paste into Supabase > SQL Editor > Run, once, on an empty project.
--
-- Access rules:
--   * A signed-in member reads and changes their own weddings, events and sections.
--   * Only an owner deletes a wedding or changes its members.
--   * New weddings come only from create_wedding(), which also makes the caller the owner.
--   * Anyone (anon too) reads a wedding, its events and its sections once it is published.
--   * Anon never reads wedding_members or drafts.
--   * is_paid is set by the server (payments, Phase 6), never by a couple: members cannot update it.

begin;

-- ---------------------------------------------------------------- tables

create table public.weddings (
  id uuid primary key default gen_random_uuid(),
  -- Same rule as isValidSlug() and the reserved list in src/lib/host.ts. Keep the three in step.
  subdomain text not null unique
    constraint weddings_subdomain_format check (
      char_length(subdomain) between 3 and 40
      and subdomain ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
      and subdomain not in ('www', 'app', 'api', 'admin', 'dashboard', 'mail', 'static', 'assets', 'nimto')
    ),
  template text not null default 'sindoor' check (template in ('sindoor', 'dabu')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  is_paid boolean not null default false,
  couple_first_en text not null default '',
  couple_first_ne text not null default '',
  couple_second_en text not null default '',
  couple_second_ne text not null default '',
  date_ad date,
  date_bs text,
  city text,
  venue text,
  map_url text,
  contact text,
  language_default text not null default 'en' check (language_default in ('en', 'ne')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- The unique constraint on subdomain is the index for the guest-page lookup (weddings_subdomain_key).

create table public.wedding_members (
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'editor')),
  primary key (wedding_id, user_id)
);
create index wedding_members_user_id_idx on public.wedding_members (user_id);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  name text not null,
  starts_at timestamptz,
  venue text,
  map_url text,
  dress_code text,
  sort int not null default 0
);
create index events_wedding_id_idx on public.events (wedding_id);

create table public.sections (
  id uuid primary key default gen_random_uuid(),
  wedding_id uuid not null references public.weddings (id) on delete cascade,
  type text not null check (type in ('story', 'travel', 'hotel', 'faq', 'gifts', 'info')),
  title text,
  body_en text,
  body_ne text,
  sort int not null default 0
);
create index sections_wedding_id_idx on public.sections (wedding_id);

-- ---------------------------------------------------------------- updated_at

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger weddings_set_updated_at
before update on public.weddings
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- helpers for policies
-- security definer so a policy can look at wedding_members without hitting its own RLS (no recursion).
-- They only ever answer about the caller (auth.uid()).

create function public.is_wedding_member(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.wedding_members m
    where m.wedding_id = wid and m.user_id = (select auth.uid())
  );
$$;

create function public.is_wedding_owner(wid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.wedding_members m
    where m.wedding_id = wid and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

-- ---------------------------------------------------------------- create_wedding

create function public.create_wedding(subdomain text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  wid uuid;
begin
  if uid is null then
    raise exception 'sign in to create a wedding' using errcode = '42501';
  end if;
  -- The app serves its built-in sample weddings at these subdomains (src/lib/sample-wedding.ts),
  -- so a couple's wedding there would never be seen.
  if create_wedding.subdomain in ('ram-sita', 'sujan-anjali') then
    raise exception 'the subdomain "%" is taken by a sample wedding', create_wedding.subdomain
      using errcode = '23505';
  end if;
  insert into public.weddings (subdomain) values (create_wedding.subdomain) returning id into wid;
  insert into public.wedding_members (wedding_id, user_id, role) values (wid, uid, 'owner');
  return wid;
end;
$$;

-- Functions are executable by PUBLIC by default: narrow that to signed-in users.
revoke execute on function public.is_wedding_member(uuid) from public, anon;
revoke execute on function public.is_wedding_owner(uuid) from public, anon;
revoke execute on function public.create_wedding(text) from public, anon;
grant execute on function public.is_wedding_member(uuid) to authenticated;
grant execute on function public.is_wedding_owner(uuid) to authenticated;
grant execute on function public.create_wedding(text) to authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------- table privileges
-- Explicit, so the result does not depend on the project's default grants. RLS narrows these to rows.

revoke all on public.weddings, public.wedding_members, public.events, public.sections from anon, authenticated;

grant select on public.weddings, public.events, public.sections to anon, authenticated;
grant delete on public.weddings to authenticated;
-- No insert (create_wedding does it). No update of id, is_paid, created_at or updated_at.
grant update (
  subdomain, template, status,
  couple_first_en, couple_first_ne, couple_second_en, couple_second_ne,
  date_ad, date_bs, city, venue, map_url, contact, language_default
) on public.weddings to authenticated;
grant select, insert, update, delete on public.wedding_members to authenticated;
grant insert, update, delete on public.events, public.sections to authenticated;

-- ---------------------------------------------------------------- row-level security

alter table public.weddings enable row level security;
alter table public.wedding_members enable row level security;
alter table public.events enable row level security;
alter table public.sections enable row level security;

-- weddings
create policy "published weddings are public"
  on public.weddings for select to anon, authenticated
  using (status = 'published');

create policy "members read their weddings"
  on public.weddings for select to authenticated
  using (public.is_wedding_member(id));

create policy "members update their weddings"
  on public.weddings for update to authenticated
  using (public.is_wedding_member(id))
  with check (public.is_wedding_member(id));

create policy "owners delete their weddings"
  on public.weddings for delete to authenticated
  using (public.is_wedding_owner(id));

-- wedding_members (no anon policy, and anon has no grant)
create policy "members see who shares their weddings"
  on public.wedding_members for select to authenticated
  using (public.is_wedding_member(wedding_id));

create policy "owners add members"
  on public.wedding_members for insert to authenticated
  with check (public.is_wedding_owner(wedding_id));

create policy "owners change members"
  on public.wedding_members for update to authenticated
  using (public.is_wedding_owner(wedding_id))
  with check (public.is_wedding_owner(wedding_id));

create policy "owners remove members"
  on public.wedding_members for delete to authenticated
  using (public.is_wedding_owner(wedding_id));

-- events
create policy "events of published weddings are public"
  on public.events for select to anon, authenticated
  using (exists (select 1 from public.weddings w where w.id = wedding_id and w.status = 'published'));

create policy "members read events"
  on public.events for select to authenticated
  using (public.is_wedding_member(wedding_id));

create policy "members add events"
  on public.events for insert to authenticated
  with check (public.is_wedding_member(wedding_id));

create policy "members update events"
  on public.events for update to authenticated
  using (public.is_wedding_member(wedding_id))
  with check (public.is_wedding_member(wedding_id));

create policy "members delete events"
  on public.events for delete to authenticated
  using (public.is_wedding_member(wedding_id));

-- sections
create policy "sections of published weddings are public"
  on public.sections for select to anon, authenticated
  using (exists (select 1 from public.weddings w where w.id = wedding_id and w.status = 'published'));

create policy "members read sections"
  on public.sections for select to authenticated
  using (public.is_wedding_member(wedding_id));

create policy "members add sections"
  on public.sections for insert to authenticated
  with check (public.is_wedding_member(wedding_id));

create policy "members update sections"
  on public.sections for update to authenticated
  using (public.is_wedding_member(wedding_id))
  with check (public.is_wedding_member(wedding_id));

create policy "members delete sections"
  on public.sections for delete to authenticated
  using (public.is_wedding_member(wedding_id));

commit;
