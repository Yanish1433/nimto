-- RLS proof for 0001_weddings.sql and 0002_content_limits.sql. Paste into Supabase > SQL Editor > Run
-- (after both migrations).
-- Returns one row per check; every `pass` must be true.
--
-- How it leaves nothing behind: all the work runs inside one block whose last step raises an
-- exception, so Postgres rolls back the whole block (users, wedding, role switches). Only the
-- results, kept in plain variables, survive. The function itself lives in pg_temp and disappears
-- when the session ends.
--
-- Impersonation is `set local role` + `request.jwt.claims`, done with set_config(..., true).
-- Users: the owner, an editor the owner adds, another user with no access, and a stranger who is
-- only ever the target of an add (so a broken add cannot collide with a later check).
-- Write checks run both while the wedding is a draft and once it is published: once published the
-- other user can SEE the rows, so only the write policies stand between them and a change.

create or replace function pg_temp.rls_check()
returns table (ord int, check_name text, pass boolean)
language plpgsql
as $$
declare
  owner_id constant uuid := '0000a11c-0000-4000-8000-000000000001';
  editor_id constant uuid := '0000ed17-0000-4000-8000-000000000003';
  other_id constant uuid := '0000b0b0-0000-4000-8000-000000000002';
  stranger_id constant uuid := '00005a1e-0000-4000-8000-000000000004'; -- only ever the target of an add
  owner_claims constant text := '{"sub":"0000a11c-0000-4000-8000-000000000001","role":"authenticated"}';
  editor_claims constant text := '{"sub":"0000ed17-0000-4000-8000-000000000003","role":"authenticated"}';
  other_claims constant text := '{"sub":"0000b0b0-0000-4000-8000-000000000002","role":"authenticated"}';
  anon_claims constant text := '{"role":"anon"}';
  names text[] := '{}';
  results boolean[] := '{}';
  wid uuid;
  event_id uuid;
  section_id uuid;
  n int;
  still int;
  denied boolean;
begin
  begin
    -- As the SQL editor's own role: four throwaway users.
    insert into auth.users (id, email, aud, role)
    values (owner_id, 'rls-owner@example.invalid', 'authenticated', 'authenticated'),
           (editor_id, 'rls-editor@example.invalid', 'authenticated', 'authenticated'),
           (other_id, 'rls-other@example.invalid', 'authenticated', 'authenticated'),
           (stranger_id, 'rls-stranger@example.invalid', 'authenticated', 'authenticated');

    ------------------------------------------------------------------ owner, draft
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    wid := public.create_wedding('rls-check-wedding');
    insert into public.events (wedding_id, name) values (wid, 'Janti') returning id into event_id;
    insert into public.sections (wedding_id, type, body_en) values (wid, 'story', 'We met.') returning id into section_id;

    select count(*) into n from public.weddings where id = wid and status = 'draft';
    names := array_append(names, 'owner reads own draft'); results := array_append(results, n = 1);

    select count(*) into n from public.wedding_members where wedding_id = wid and user_id = owner_id and role = 'owner';
    names := array_append(names, 'create_wedding makes the caller owner'); results := array_append(results, n = 1);

    denied := false;
    begin
      update public.weddings set is_paid = true where id = wid;
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'owner cannot set is_paid'); results := array_append(results, denied);

    n := 0;
    begin
      perform public.create_wedding('ram-sita');
    exception when unique_violation then n := n + 1;
    end;
    begin
      perform public.create_wedding('sujan-anjali');
    exception when unique_violation then n := n + 1;
    end;
    names := array_append(names, 'create_wedding refuses the sample slugs'); results := array_append(results, n = 2);

    n := 0;
    begin
      insert into public.wedding_members (wedding_id, user_id, role) values (wid, editor_id, 'editor');
      get diagnostics n = row_count;
    exception when insufficient_privilege then n := 0;
    end;
    names := array_append(names, 'owner adds an editor'); results := array_append(results, n = 1);

    ------------------------------------------------------------------ owner, content limits (0002)
    -- A member passes RLS, so only the CHECK constraints stand between them and these values.
    n := 0;
    still := 0;
    begin
      update public.weddings set map_url = 'https://maps.app.goo.gl/rls' where id = wid;
      get diagnostics n = row_count;
      update public.sections set body_en = repeat('x', 5000) where id = section_id;
      get diagnostics still = row_count;
    exception when check_violation then null; -- a limit that is too strict: recorded as false below
    end;
    names := array_append(names, 'member can save an https map link and a 5000-character body'); results := array_append(results, n = 1 and still = 1);

    denied := false;
    begin
      update public.weddings set map_url = 'javascript:alert(1)' where id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot write a javascript: map link'); results := array_append(results, denied);

    denied := false;
    begin
      insert into public.events (wedding_id, name, map_url) values (wid, 'Reception', 'javascript:alert(1)');
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot add an event with a javascript: map link'); results := array_append(results, denied);

    denied := false;
    begin
      update public.weddings set map_url = 'https://' || repeat('a', 1993) where id = wid; -- 2001 characters
    exception when check_violation then denied := true;
    end;
    begin
      insert into public.events (wedding_id, name, map_url) values (wid, 'Reception', 'https://' || repeat('a', 1993));
      denied := false; -- the event took a 2001-character link
    exception when check_violation then null;
    end;
    names := array_append(names, 'member cannot write a 2001-character map link'); results := array_append(results, denied);

    denied := false;
    begin
      update public.sections set body_ne = repeat('क', 6000) where id = section_id;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot write a 6000-character body'); results := array_append(results, denied);

    denied := false;
    begin
      update public.weddings set couple_first_en = repeat('a', 81) where id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot write an 81-character name'); results := array_append(results, denied);

    denied := false;
    begin
      update public.weddings set date_bs = '9 Baisakh 2084' where id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot write a date_bs that is not YYYY-MM-DD'); results := array_append(results, denied);

    ------------------------------------------------------------------ editor
    perform set_config('request.jwt.claims', editor_claims, true);

    update public.events set venue = 'Bagmati Garden' where id = event_id;
    get diagnostics n = row_count;
    names := array_append(names, 'editor can update an event'); results := array_append(results, n = 1);

    delete from public.weddings where id = wid;
    get diagnostics n = row_count;
    perform set_config('request.jwt.claims', owner_claims, true); -- the owner counts what is left
    select count(*) into still from public.weddings where id = wid;
    perform set_config('request.jwt.claims', editor_claims, true);
    names := array_append(names, 'editor cannot delete the wedding'); results := array_append(results, n = 0 and still = 1);

    denied := false;
    begin
      insert into public.wedding_members (wedding_id, user_id, role) values (wid, stranger_id, 'editor');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'editor cannot add a member'); results := array_append(results, denied);

    delete from public.wedding_members where wedding_id = wid and user_id = owner_id;
    get diagnostics n = row_count;
    names := array_append(names, 'editor cannot remove a member'); results := array_append(results, n = 0);

    ------------------------------------------------------------------ other user, draft
    perform set_config('request.jwt.claims', other_claims, true);

    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'other user cannot read the draft'); results := array_append(results, n = 0);

    select count(*) into n from public.events where wedding_id = wid;
    names := array_append(names, 'other user cannot read the draft''s events'); results := array_append(results, n = 0);

    update public.weddings set city = 'Hijacked' where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update the draft'); results := array_append(results, n = 0);

    delete from public.weddings where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete the draft'); results := array_append(results, n = 0);

    denied := false;
    begin
      insert into public.wedding_members (wedding_id, user_id, role) values (wid, other_id, 'editor');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add themselves as member'); results := array_append(results, denied);

    denied := false;
    begin
      insert into public.events (wedding_id, name) values (wid, 'Fake event');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add an event to the draft'); results := array_append(results, denied);

    update public.events set name = 'Hijacked' where id = event_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update the draft''s event'); results := array_append(results, n = 0);

    delete from public.events where id = event_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete the draft''s event'); results := array_append(results, n = 0);

    denied := false;
    begin
      insert into public.sections (wedding_id, type, body_en) values (wid, 'info', 'Fake');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add a section to the draft'); results := array_append(results, denied);

    update public.sections set body_en = 'Hijacked' where id = section_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update the draft''s section'); results := array_append(results, n = 0);

    delete from public.sections where id = section_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete the draft''s section'); results := array_append(results, n = 0);

    ------------------------------------------------------------------ anon, draft
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);

    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'anon cannot read the draft'); results := array_append(results, n = 0);

    select count(*) into n from public.sections where wedding_id = wid;
    names := array_append(names, 'anon cannot read the draft''s sections'); results := array_append(results, n = 0);

    denied := false;
    begin
      perform public.create_wedding('rls-check-anon');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'anon cannot create a wedding'); results := array_append(results, denied);

    ------------------------------------------------------------------ owner publishes
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set status = 'published' where id = wid;

    ------------------------------------------------------------------ anon, published
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);

    select count(*) into n from public.weddings where id = wid and status = 'published';
    names := array_append(names, 'anon reads it once published'); results := array_append(results, n = 1);

    select count(*) into n from public.events where id = event_id;
    names := array_append(names, 'anon reads its events once published'); results := array_append(results, n = 1);

    select count(*) into n from public.sections where id = section_id;
    names := array_append(names, 'anon reads its sections once published'); results := array_append(results, n = 1);

    denied := false;
    begin
      select count(*) into n from public.wedding_members;
      denied := (n = 0);
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'anon cannot read members'); results := array_append(results, denied);

    ------------------------------------------------------------------ other user, published
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', other_claims, true);

    update public.weddings set city = 'Hijacked' where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update it once published'); results := array_append(results, n = 0);

    delete from public.weddings where id = wid;
    get diagnostics n = row_count;
    select count(*) into still from public.weddings where id = wid;
    names := array_append(names, 'other user cannot delete it once published'); results := array_append(results, n = 0 and still = 1);

    denied := false;
    begin
      insert into public.events (wedding_id, name) values (wid, 'Fake event');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add an event once published'); results := array_append(results, denied);

    update public.events set name = 'Hijacked' where id = event_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update an event once published'); results := array_append(results, n = 0);

    delete from public.events where id = event_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete an event once published'); results := array_append(results, n = 0);

    denied := false;
    begin
      insert into public.sections (wedding_id, type, body_en) values (wid, 'info', 'Fake');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add a section once published'); results := array_append(results, denied);

    update public.sections set body_en = 'Hijacked' where id = section_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update a section once published'); results := array_append(results, n = 0);

    delete from public.sections where id = section_id;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete a section once published'); results := array_append(results, n = 0);

    raise exception using errcode = 'RLSCK', message = 'rls_check: rolling back';
  exception when sqlstate 'RLSCK' then
    null; -- expected: everything above is rolled back
  end;

  return query
    select i::int, names[i], results[i]
    from generate_subscripts(names, 1) as i
    order by i;
end;
$$;

select * from pg_temp.rls_check();
