-- RLS proof for 0001_weddings.sql, 0002_content_limits.sql, 0003_publish.sql, 0004_photos.sql, 0005_free_templates.sql, 0006_photo_bucket.sql, 0009_premium_lokta.sql, 0010_premium_mithila.sql, 0011_premium_paubha.sql, 0012_premium_accounts.sql, 0013_photo_framing.sql and 0014_payments.sql. Paste into
-- Supabase > SQL Editor > Run (after all the migrations).
-- Returns one row per check; every `pass` must be true.
--
-- How it leaves nothing behind: all the work runs inside one block whose last step raises an
-- exception, so Postgres rolls back the whole block (users, wedding, role switches). Only the
-- results, kept in plain variables, survive. The function itself lives in pg_temp and disappears
-- when the session ends.
--
-- Impersonation is `set local role` + `request.jwt.claims`, done with set_config(..., true).
-- Users: the owner, an editor the owner adds, another user with no access, and a stranger who is
-- only ever the target of an add (so a broken add cannot collide with a later check). A fifth user, the
-- premium account (0012), is added by the last group of checks.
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
  premium_id constant uuid := '00009e31-0000-4000-8000-000000000005';
  premium_claims constant text := '{"sub":"00009e31-0000-4000-8000-000000000005","role":"authenticated"}';
  names text[] := '{}';
  results boolean[] := '{}';
  wid uuid;
  event_id uuid;
  section_id uuid;
  admin_role constant text := current_user; -- the SQL editor's own role; it stands in for the server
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
    -- Through set_wedding_status (0003), which needs both English names and the AD date first.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set couple_first_en = 'Ram', couple_second_en = 'Sita', date_ad = '2027-04-22' where id = wid;
    perform public.set_wedding_status(wid, 'published');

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

    ------------------------------------------------------------------ 0003: template and publish only through the functions
    -- The wedding is published here, with names and a date (see "owner publishes").
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);

    n := 0;
    begin
      update public.weddings set template = 'dabu' where id = wid;
    exception when insufficient_privilege then n := n + 1;
    end;
    begin
      update public.weddings set status = 'draft' where id = wid;
    exception when insufficient_privilege then n := n + 1;
    end;
    begin
      update public.weddings set subdomain = 'rls-check-renamed' where id = wid;
    exception when insufficient_privilege then n := n + 1;
    end;
    names := array_append(names, 'member cannot update template, status or subdomain directly'); results := array_append(results, n = 3);

    -- Positive control: the editor's other columns still save, and a free template can be picked.
    n := 0;
    still := 0;
    begin
      update public.weddings set city = 'Janakpur' where id = wid;
      get diagnostics n = row_count;
      perform public.set_wedding_template(wid, 'janti');
      select count(*) into still from public.weddings where id = wid and template = 'janti';
      perform public.set_wedding_template(wid, 'sindoor');
    exception when others then null; -- recorded as false below
    end;
    names := array_append(names, 'member still saves other columns and picks a free template'); results := array_append(results, n = 1 and still = 1);

    denied := false;
    begin
      perform public.set_wedding_template(wid, 'royal');
    exception when invalid_parameter_value or check_violation then denied := true;
    end;
    names := array_append(names, 'member cannot pick a template that is not on the list'); results := array_append(results, denied);

    -- 0005: no template needs payment. A free (unpaid) account can pick gulab, chameli and dabu.
    n := 0;
    begin
      perform public.set_wedding_template(wid, 'gulab');
      select count(*) into still from public.weddings where id = wid and template = 'gulab' and not is_paid;
      n := n + still;
      perform public.set_wedding_template(wid, 'chameli');
      select count(*) into still from public.weddings where id = wid and template = 'chameli';
      n := n + still;
      perform public.set_wedding_template(wid, 'sindoor');
    exception when others then null; -- recorded as false below
    end;
    names := array_append(names, 'a free account can set gulab and chameli'); results := array_append(results, n = 2);

    -- 0009: lokta is premium. Unpaid: refused with P0001 and the template stays. Paid: allowed.
    denied := false;
    begin
      perform public.set_wedding_template(wid, 'lokta');
    exception when sqlstate 'P0001' then denied := true;
    end;
    select count(*) into n from public.weddings where id = wid and template = 'sindoor' and not is_paid;
    names := array_append(names, 'an unpaid wedding cannot set the premium lokta'); results := array_append(results, denied and n = 1);

    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = true where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    n := 0;
    begin
      perform public.set_wedding_template(wid, 'lokta');
      select count(*) into n from public.weddings where id = wid and template = 'lokta';
      perform public.set_wedding_template(wid, 'sindoor');
    exception when others then null; -- recorded as false below
    end;
    names := array_append(names, 'a paid wedding can set lokta'); results := array_append(results, n = 1);
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = false where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);

    -- 0010: mithila is premium. Unpaid: refused with P0001 and the template stays. Paid: allowed.
    denied := false;
    begin
      perform public.set_wedding_template(wid, 'mithila');
    exception when sqlstate 'P0001' then denied := true;
    end;
    select count(*) into n from public.weddings where id = wid and template = 'sindoor' and not is_paid;
    names := array_append(names, 'an unpaid wedding cannot set the premium mithila'); results := array_append(results, denied and n = 1);

    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = true where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    n := 0;
    begin
      perform public.set_wedding_template(wid, 'mithila');
      select count(*) into n from public.weddings where id = wid and template = 'mithila';
      perform public.set_wedding_template(wid, 'sindoor');
    exception when others then null; -- recorded as false below
    end;
    names := array_append(names, 'a paid wedding can set mithila'); results := array_append(results, n = 1);
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = false where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);

    -- 0011: paubha is premium. Unpaid: refused with P0001 and the template stays. Paid: allowed.
    denied := false;
    begin
      perform public.set_wedding_template(wid, 'paubha');
    exception when sqlstate 'P0001' then denied := true;
    end;
    select count(*) into n from public.weddings where id = wid and template = 'sindoor' and not is_paid;
    names := array_append(names, 'an unpaid wedding cannot set the premium paubha'); results := array_append(results, denied and n = 1);

    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = true where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    n := 0;
    begin
      perform public.set_wedding_template(wid, 'paubha');
      select count(*) into n from public.weddings where id = wid and template = 'paubha';
      perform public.set_wedding_template(wid, 'sindoor');
    exception when others then null; -- recorded as false below
    end;
    names := array_append(names, 'a paid wedding can set paubha'); results := array_append(results, n = 1);
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = false where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);

    -- Unpublish, then try to publish with a name missing.
    perform public.set_wedding_status(wid, 'draft');
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'unpublish hides it from anon'); results := array_append(results, n = 0);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set couple_second_en = '  ' where id = wid;
    denied := false;
    begin
      perform public.set_wedding_status(wid, 'published');
    exception when raise_exception then denied := true;
    end;
    update public.weddings set couple_second_en = 'Sita', date_ad = null where id = wid;
    n := 0;
    begin
      perform public.set_wedding_status(wid, 'published');
    exception when raise_exception then n := 1;
    end;
    select count(*) into still from public.weddings where id = wid and status = 'draft';
    names := array_append(names, 'publishing with a missing name or date is refused'); results := array_append(results, denied and n = 1 and still = 1);

    -- Other user: neither function works on someone else's wedding.
    perform set_config('request.jwt.claims', other_claims, true);
    n := 0;
    begin
      perform public.set_wedding_status(wid, 'published');
    exception when insufficient_privilege then n := n + 1;
      when others then null; -- any other refusal is not the member check: recorded as false
    end;
    begin
      perform public.set_wedding_template(wid, 'janti');
    exception when insufficient_privilege then n := n + 1;
      when others then null;
    end;
    perform set_config('request.jwt.claims', owner_claims, true);
    select count(*) into still from public.weddings where id = wid and status = 'draft' and template = 'sindoor';
    names := array_append(names, 'other user cannot call either function on this wedding'); results := array_append(results, n = 2 and still = 1);

    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    n := 0;
    begin
      perform public.set_wedding_status(wid, 'published');
    exception when insufficient_privilege then n := n + 1;
      when others then null;
    end;
    begin
      perform public.set_wedding_template(wid, 'janti');
    exception when insufficient_privilege then n := n + 1;
      when others then null;
    end;
    -- The functions refuse a caller with no user anyway, so also check the grant itself.
    if has_function_privilege('anon', 'public.set_wedding_status(uuid, text)', 'execute')
       or has_function_privilege('anon', 'public.set_wedding_template(uuid, text)', 'execute') then
      n := 0;
    end if;
    names := array_append(names, 'anon cannot call either function'); results := array_append(results, n = 2);

    -- A complete wedding publishes, and anon can read it.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set date_ad = '2027-04-22' where id = wid;
    denied := false;
    begin
      perform public.set_wedding_status(wid, 'published');
    exception when others then denied := true;
    end;
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid and status = 'published';
    names := array_append(names, 'a complete wedding publishes and anon reads it'); results := array_append(results, not denied and n = 1);

    -- Payment is the server's job: the SQL editor's role sets is_paid, then dabu is still allowed (it is free since 0005).
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = true where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    denied := false;
    begin
      perform public.set_wedding_template(wid, 'dabu');
    exception when others then denied := true;
    end;
    select count(*) into n from public.weddings where id = wid and template = 'dabu';
    names := array_append(names, 'member can pick dabu once paid'); results := array_append(results, not denied and n = 1);

    perform public.set_wedding_status(wid, 'draft');
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid;
    select count(*) into still from public.events where wedding_id = wid;
    names := array_append(names, 'unpublish hides it and its events from anon again'); results := array_append(results, n = 0 and still = 0);

    -- A live page never goes blank (trigger weddings_unpublish_incomplete).
    -- Positive control first: an ordinary save on a published wedding keeps it published.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    perform public.set_wedding_status(wid, 'published');
    update public.weddings set city = 'Birgunj' where id = wid;
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid and status = 'published' and city = 'Birgunj';
    names := array_append(names, 'saving the city on a published wedding keeps it published'); results := array_append(results, n = 1);

    -- Clearing an English name: the save goes through, the wedding goes back to draft, anon loses it.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set couple_first_en = '' where id = wid;
    select count(*) into still from public.weddings where id = wid and status = 'draft' and couple_first_en = '';
    update public.weddings set couple_first_en = 'Ram' where id = wid;
    perform public.set_wedding_status(wid, 'published');
    update public.weddings set couple_second_en = '   ' where id = wid;
    select count(*) into n from public.weddings where id = wid and status = 'draft';
    still := still + n;
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'clearing a name on a published wedding takes it back to draft'); results := array_append(results, still = 2 and n = 0);

    -- Clearing the date: the same.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set couple_second_en = 'Sita' where id = wid;
    perform public.set_wedding_status(wid, 'published');
    update public.weddings set date_ad = null, date_bs = null where id = wid;
    select count(*) into still from public.weddings where id = wid and status = 'draft' and date_ad is null;
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.weddings where id = wid;
    select count(*) + n into n from public.events where wedding_id = wid;
    names := array_append(names, 'clearing the date on a published wedding takes it back to draft'); results := array_append(results, still = 1 and n = 0);

    -- ------------------------------------------------------------ photos (0004_photos.sql)
    -- The wedding is a draft here (its date was just cleared): complete it, then check the draft rules.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set date_ad = '2027-04-22', date_bs = '2084-01-09' where id = wid;
    -- Free wedding (0007): the cover and one gallery photo work, the 2nd gallery photo is refused.
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = false where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    insert into public.photos (wedding_id, kind, r2_key, width, height)
    values (wid, 'cover', 'w/' || wid || '/00000000-0000-4000-8000-0000000000c0.webp', 1600, 1000);
    select count(*) into still from public.photos where wedding_id = wid and kind = 'cover';
    insert into public.photos (wedding_id, kind, r2_key, width, height, sort)
    values (wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-0000000000f1.webp', 1600, 1000, 1);
    denied := false;
    begin
      insert into public.photos (wedding_id, kind, r2_key, width, height, sort)
      values (wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-0000000000f2.webp', 1600, 1000, 2);
    exception when sqlstate 'P0001' then denied := true;
    end;
    select count(*) into n from public.photos where wedding_id = wid and kind = 'gallery';
    names := array_append(names, 'a free wedding takes a cover and 1 gallery photo but refuses the 2nd'); results := array_append(results, still = 1 and denied and n = 1);
    -- Clean up the free gallery photo so the paid checks below start from the cover alone.
    delete from public.photos where wedding_id = wid and kind = 'gallery';

    -- Paid from here on: one gallery photo, so the draft/published checks below see two rows.
    perform set_config('role', admin_role, true);
    update public.weddings set is_paid = true where id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    insert into public.photos (wedding_id, kind, r2_key, width, height, sort)
    values (wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-000000000001.webp', 1600, 1000, 1);

    select count(*) into n from public.photos where wedding_id = wid;
    names := array_append(names, 'owner reads own photos on a draft'); results := array_append(results, n = 2);

    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.photos where wedding_id = wid;
    names := array_append(names, 'anon sees no photos of a draft'); results := array_append(results, n = 0);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    perform public.set_wedding_status(wid, 'published');
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from public.photos where wedding_id = wid;
    names := array_append(names, 'anon sees the photos of a published wedding'); results := array_append(results, n = 2);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', other_claims, true);
    select count(*) into n from public.photos where wedding_id = wid;
    still := n; -- published, so readable by everyone: only the write rules apply to a non-member
    denied := false;
    begin
      insert into public.photos (wedding_id, kind, r2_key, width, height)
      values (wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-000000000002.webp', 100, 100);
    exception when others then denied := true;
    end;
    update public.photos set sort = 9 where wedding_id = wid;
    delete from public.photos where wedding_id = wid;
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    select count(*) into n from public.photos where wedding_id = wid and sort <> 9;
    names := array_append(names, 'a non-member cannot add, reorder or delete photos'); results := array_append(results, denied and n = 2 and still = 2);

    -- Unpublished again: a non-member sees nothing at all.
    perform public.set_wedding_status(wid, 'draft');
    perform set_config('request.jwt.claims', other_claims, true);
    select count(*) into n from public.photos where wedding_id = wid;
    names := array_append(names, 'a non-member sees no photos of a draft'); results := array_append(results, n = 0);

    -- A member can reorder but not re-point a row, and a key must belong to the wedding.
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.photos set sort = 5 where wedding_id = wid and kind = 'gallery';
    select count(*) into n from public.photos where wedding_id = wid and kind = 'gallery' and sort = 5;
    still := n;
    denied := false;
    begin
      update public.photos set r2_key = 'w/' || wid || '/00000000-0000-4000-8000-000000000009.webp' where wedding_id = wid and kind = 'gallery';
    exception when others then denied := true;
    end;
    names := array_append(names, 'a member can change sort but not r2_key'); results := array_append(results, still = 1 and denied);

    denied := false;
    begin
      insert into public.photos (wedding_id, kind, r2_key, width, height)
      values (wid, 'gallery', 'w/' || other_id || '/00000000-0000-4000-8000-000000000003.webp', 100, 100);
    exception when others then denied := true;
    end;
    names := array_append(names, 'a key under another wedding is refused'); results := array_append(results, denied);

    -- One cover per wedding.
    denied := false;
    begin
      insert into public.photos (wedding_id, kind, r2_key, width, height)
      values (wid, 'cover', 'w/' || wid || '/00000000-0000-4000-8000-0000000000c1.webp', 1600, 1000);
    exception when others then denied := true;
    end;
    names := array_append(names, 'a second cover fails'); results := array_append(results, denied);

    -- The cap (paid): 10 gallery photos (one already there), the 11th fails.
    insert into public.photos (wedding_id, kind, r2_key, width, height, sort)
    select wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-' || lpad(i::text, 12, '0') || '.webp', 100, 100, i
    from generate_series(100, 108) as i;
    select count(*) into n from public.photos where wedding_id = wid and kind = 'gallery';
    still := n;
    denied := false;
    begin
      insert into public.photos (wedding_id, kind, r2_key, width, height)
      values (wid, 'gallery', 'w/' || wid || '/00000000-0000-4000-8000-000000000200.webp', 100, 100);
    exception when sqlstate 'P0001' then denied := true;
    end;
    names := array_append(names, 'a paid wedding holds 10 gallery photos and the 11th is refused'); results := array_append(results, still = 10 and denied);

    -- Storage (0006): the bucket exists, is public, and only members write into their own wedding's folder.
    select count(*) into n from storage.buckets where id = 'wedding-photos' and public and file_size_limit = 1500000;
    names := array_append(names, 'bucket wedding-photos exists, public, 1.5 MB limit'); results := array_append(results, n = 1);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', other_claims, true);
    denied := false;
    begin
      insert into storage.objects (bucket_id, name) values ('wedding-photos', 'w/' || wid || '/00000000-0000-4000-8000-0000000000a1.webp');
    exception when others then denied := true;
    end;
    names := array_append(names, 'a non-member cannot upload into another wedding folder'); results := array_append(results, denied);

    perform set_config('request.jwt.claims', owner_claims, true);
    denied := false;
    begin
      insert into storage.objects (bucket_id, name) values ('wedding-photos', 'w/' || wid || '/00000000-0000-4000-8000-0000000000a2.webp');
    exception when others then denied := true;
    end;
    names := array_append(names, 'a member can upload into their own wedding folder'); results := array_append(results, not denied);

    denied := false;
    begin
      insert into storage.objects (bucket_id, name) values ('wedding-photos', 'w/not-a-uuid/x.webp');
    exception when others then denied := true;
    end;
    names := array_append(names, 'a malformed path is denied'); results := array_append(results, denied);

    perform set_config('request.jwt.claims', other_claims, true);
    -- Supabase's storage.protect_delete() trigger now refuses any direct delete; that refusal counts too.
    begin
      delete from storage.objects where bucket_id = 'wedding-photos' and name = 'w/' || wid || '/00000000-0000-4000-8000-0000000000a2.webp';
    exception when others then null;
    end;
    perform set_config('role', admin_role, true);
    select count(*) into n from storage.objects where bucket_id = 'wedding-photos' and name = 'w/' || wid || '/00000000-0000-4000-8000-0000000000a2.webp';
    names := array_append(names, 'a non-member cannot delete another wedding photo file'); results := array_append(results, n = 1);

    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    select count(*) into n from storage.objects where bucket_id = 'wedding-photos';
    names := array_append(names, 'anon cannot list files (public URLs still serve them)'); results := array_append(results, n = 0);
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);

    -- Deleting a wedding takes its photo rows with it.
    perform public.set_wedding_status(wid, 'draft');
    delete from public.weddings where id = wid;
    perform set_config('role', admin_role, true);
    select count(*) into n from public.photos where wedding_id = wid;
    names := array_append(names, 'deleting a wedding deletes its photo rows'); results := array_append(results, n = 0);

    -- ------------------------------------------------------------ premium accounts (0012_premium_accounts.sql)
    -- Still the SQL editor's role: a confirmed user whose address is on the list.
    insert into auth.users (id, email, aud, role, email_confirmed_at)
    values (premium_id, 'premium-test@example.invalid', 'authenticated', 'authenticated', now());
    insert into public.premium_accounts (email) values ('premium-test@example.invalid');

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', premium_claims, true);
    wid := public.create_wedding('rls-check-premium');
    select count(*) into n from public.weddings where id = wid and is_paid;
    names := array_append(names, 'a premium account''s new wedding is paid'); results := array_append(results, n = 1);

    -- A normal owner adds the premium account: neither role may make their wedding paid.
    perform set_config('request.jwt.claims', owner_claims, true);
    wid := public.create_wedding('rls-check-premium-add');
    insert into public.wedding_members (wedding_id, user_id, role) values (wid, premium_id, 'editor');
    select count(*) into n from public.weddings where id = wid and not is_paid;
    names := array_append(names, 'adding a premium account as editor leaves the wedding unpaid'); results := array_append(results, n = 1);

    delete from public.wedding_members where wedding_id = wid and user_id = premium_id;
    insert into public.wedding_members (wedding_id, user_id, role) values (wid, premium_id, 'owner');
    select count(*) into n from public.weddings where id = wid and not is_paid;
    names := array_append(names, 'adding a premium account as owner leaves the wedding unpaid'); results := array_append(results, n = 1);

    denied := false;
    begin
      select count(*) into n from public.premium_accounts;
      denied := (n = 0);
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'a signed-in user cannot read premium_accounts'); results := array_append(results, denied);

    denied := false;
    begin
      insert into public.premium_accounts (email) values ('rls-owner@example.invalid');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'a signed-in user cannot add a premium account'); results := array_append(results, denied);

    -- ------------------------------------------------------------ photo framing (0013_photo_framing.sql)
    -- The owner's own wedding from the group above, still a draft.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    insert into public.photos (wedding_id, kind, r2_key, width, height)
    values (wid, 'cover', 'w/' || wid || '/00000000-0000-4000-8000-0000000000d3.webp', 1600, 1000);

    update public.photos set focus_x = 0.25, focus_y = 1, zoom = 2.5 where wedding_id = wid;
    select count(*) into n from public.photos where wedding_id = wid and focus_x = 0.25 and focus_y = 1 and zoom = 2.5;
    names := array_append(names, 'owner can frame a photo'); results := array_append(results, n = 1);

    -- A non-member, on the draft: the update matches nothing.
    perform set_config('request.jwt.claims', other_claims, true);
    update public.photos set focus_x = 0.9, zoom = 3 where wedding_id = wid;
    perform set_config('role', admin_role, true);
    select count(*) into n from public.photos where wedding_id = wid and focus_x = 0.25 and zoom = 2.5;
    names := array_append(names, 'a non-member cannot frame a photo of a draft'); results := array_append(results, n = 1);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set couple_first_en = 'Ram', couple_second_en = 'Sita', date_ad = '2027-04-22' where id = wid;
    perform public.set_wedding_status(wid, 'published');
    perform set_config('request.jwt.claims', other_claims, true);
    update public.photos set focus_x = 0.9, zoom = 3 where wedding_id = wid;
    perform set_config('role', admin_role, true);
    select count(*) into n from public.photos where wedding_id = wid and focus_x = 0.25 and zoom = 2.5;
    names := array_append(names, 'a non-member cannot frame a photo of a published wedding'); results := array_append(results, n = 1);

    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', anon_claims, true);
    denied := false;
    begin
      update public.photos set zoom = 3 where wedding_id = wid;
    exception when insufficient_privilege then denied := true;
    end;
    select count(*) into n from public.photos where wedding_id = wid and zoom = 2.5;
    names := array_append(names, 'anon cannot frame a photo but reads the framing'); results := array_append(results, denied and n = 1);

    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    denied := false;
    begin
      update public.photos set focus_x = 2 where wedding_id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'focus_x = 2 is refused'); results := array_append(results, denied);

    denied := false;
    begin
      update public.photos set focus_y = -0.1 where wedding_id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'focus_y below 0 is refused'); results := array_append(results, denied);

    denied := false;
    begin
      update public.photos set zoom = 0.5 where wedding_id = wid;
    exception when check_violation then denied := true;
    end;
    names := array_append(names, 'zoom = 0.5 is refused'); results := array_append(results, denied);

    update public.photos set focus_x = null, focus_y = null, zoom = null where wedding_id = wid;
    select count(*) into n from public.photos where wedding_id = wid and focus_x is null and focus_y is null and zoom is null;
    names := array_append(names, 'owner can reset the framing'); results := array_append(results, n = 1);

    denied := false;
    begin
      update public.photos set r2_key = 'w/' || wid || '/00000000-0000-4000-8000-0000000000d4.webp' where wedding_id = wid;
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'owner still cannot change r2_key'); results := array_append(results, denied);

    denied := false;
    begin
      update public.photos set wedding_id = wid where wedding_id = wid;
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'owner still cannot change wedding_id'); results := array_append(results, denied);

    -- ------------------------------------------------------------ payments (0014_payments.sql)
    -- The secret used here is a throwaway: the block's rollback also puts the real hash back.
    declare
      secret constant text := 'rls-check-secret-not-the-real-one';
      pay jsonb;
      pay_b jsonb;
      wid_b uuid;
      pay_c jsonb;
      again jsonb;
      wid_c uuid;
      bad int := 0;
      attempt text;
    begin
      perform set_config('role', admin_role, true);
      insert into public.payment_config (id, secret_sha256) values (1, sha256(convert_to(secret, 'UTF8')))
        on conflict (id) do update set secret_sha256 = excluded.secret_sha256;

      perform set_config('role', 'authenticated', true);
      perform set_config('request.jwt.claims', owner_claims, true);
      wid := public.create_wedding('rls-check-pay-a');
      wid_b := public.create_wedding('rls-check-pay-b');
      pay := public.start_payment(wid, 'esewa', false);
      pay_b := public.start_payment(wid_b, 'khalti', false);
      names := array_append(names, 'start_payment sets the price itself and unlocks nothing');
      results := array_append(results, (pay ->> 'amount')::int = 149900
        and exists (select 1 from public.weddings where id = wid and not is_paid));

      denied := false;
      begin
        update public.weddings set is_paid = true where id = wid;
      exception when insufficient_privilege then denied := true;
      end;
      names := array_append(names, 'a couple cannot mark their own wedding paid'); results := array_append(results, denied);

      -- A wrong, empty or missing secret, for each secret-protected function.
      foreach attempt in array array['wrong', '', null] loop
        begin
          perform public.confirm_payment(pay ->> 'ref', 'esewa', 149900, attempt, null);
        exception when insufficient_privilege then bad := bad + 1;
        end;
        begin
          perform public.get_payment(pay ->> 'ref', attempt);
        exception when insufficient_privilege then bad := bad + 1;
        end;
        begin
          perform public.set_payment_provider_ref(pay ->> 'ref', 'x', attempt);
        exception when insufficient_privilege then bad := bad + 1;
        end;
      end loop;
      names := array_append(names, 'a wrong, empty or null secret is refused and nothing is paid');
      results := array_append(results, bad = 9 and exists (select 1 from public.weddings where id = wid and not is_paid));

      bad := 0;
      foreach attempt in array array[
        'select 1 from public.payments',
        'select 1 from public.payment_config',
        'insert into public.payment_config (id, secret_sha256) values (1, sha256(''x''::bytea))',
        'update public.payment_config set secret_sha256 = sha256(''x''::bytea)',
        'insert into public.payments (provider, ref, amount, status) values (''esewa'', ''forged'', 1, ''paid'')',
        'update public.payments set status = ''paid''',
        'select public.check_payment_secret(''x'')'
      ] loop
        begin
          execute attempt;
        exception when insufficient_privilege then bad := bad + 1;
        end;
      end loop;
      names := array_append(names, 'a couple cannot touch payments, payment_config or the secret check'); results := array_append(results, bad = 7);

      perform set_config('request.jwt.claims', other_claims, true);
      denied := false;
      begin
        perform public.start_payment(wid, 'esewa', false);
      exception when insufficient_privilege then denied := true;
      end;
      names := array_append(names, 'nobody can start a payment for someone else''s wedding'); results := array_append(results, denied);

      -- The server, with no session.
      perform set_config('role', 'anon', true);
      perform set_config('request.jwt.claims', anon_claims, true);
      denied := false;
      begin
        perform public.start_payment(wid, 'esewa', false);
      exception when insufficient_privilege then denied := true;
      end;
      names := array_append(names, 'anon cannot start a payment'); results := array_append(results, denied);

      bad := 0;
      begin
        perform public.confirm_payment(pay ->> 'ref', 'esewa', 100, secret, null);
      exception when raise_exception then bad := bad + 1;
      end;
      begin
        perform public.confirm_payment(pay ->> 'ref', 'khalti', 149900, secret, null);
      exception when raise_exception then bad := bad + 1;
      end;
      begin
        perform public.confirm_payment('no-such-ref', 'esewa', 149900, secret, null);
      exception when raise_exception then bad := bad + 1;
      end;
      names := array_append(names, 'a wrong amount, provider or reference is refused'); results := array_append(results, bad = 3);

      perform public.set_payment_provider_ref(pay_b ->> 'ref', 'rls-check-pidx', secret);
      names := array_append(names, 'the server finds a payment by the provider''s reference');
      results := array_append(results, public.get_payment('rls-check-pidx', secret) ->> 'subdomain' = 'rls-check-pay-b');

      perform public.confirm_payment(pay ->> 'ref', 'esewa', 149900, secret, '{"status":"COMPLETE"}');
      perform public.confirm_payment(pay ->> 'ref', 'esewa', 149900, secret, '{"status":"AGAIN"}');
      perform set_config('role', admin_role, true);
      names := array_append(names, 'confirming pays that wedding only, once');
      results := array_append(results,
        exists (select 1 from public.weddings where id = wid and is_paid)
        and exists (select 1 from public.weddings where id = wid_b and not is_paid)
        and exists (select 1 from public.payments where ref = pay ->> 'ref' and status = 'paid' and raw ->> 'status' = 'COMPLETE'));

      -- One open payment per wedding, and 10 a day.
      perform set_config('role', 'authenticated', true);
      perform set_config('request.jwt.claims', owner_claims, true);
      wid_c := public.create_wedding('rls-check-pay-c');
      pay_c := public.start_payment(wid_c, 'esewa', false);
      again := public.start_payment(wid_c, 'khalti', false);
      names := array_append(names, 'a second start within 15 minutes returns the open payment');
      results := array_append(results, coalesce((again ->> 'in_progress')::boolean, false) and again ->> 'ref' = pay_c ->> 'ref');

      bad := 0;
      foreach attempt in array array['wrong', '', null] loop
        begin
          perform public.mark_payment_failed(pay_c ->> 'ref', attempt, null);
        exception when insufficient_privilege then bad := bad + 1;
        end;
      end loop;
      names := array_append(names, 'a couple cannot mark a payment failed without the secret'); results := array_append(results, bad = 3);

      perform set_config('role', admin_role, true);
      update public.payments set created_at = now() - interval '16 minutes' where ref = pay_c ->> 'ref';
      perform set_config('role', 'authenticated', true);
      again := public.start_payment(wid_c, 'esewa', false);
      names := array_append(names, 'a pending payment older than 15 minutes does not block');
      results := array_append(results, again ->> 'in_progress' is null and again ->> 'ref' <> pay_c ->> 'ref');

      perform public.mark_payment_failed(again ->> 'ref', secret, '{"status":"CANCELED"}');
      again := public.start_payment(wid_c, 'esewa', false);
      names := array_append(names, 'a payment the provider refused does not block');
      results := array_append(results, again ->> 'in_progress' is null);

      -- 3 rows so far; make it 10.
      for i in 4..10 loop
        perform public.mark_payment_failed(again ->> 'ref', secret, null);
        again := public.start_payment(wid_c, 'esewa', false);
      end loop;
      perform public.mark_payment_failed(again ->> 'ref', secret, null);
      denied := false;
      begin
        perform public.start_payment(wid_c, 'esewa', false);
      exception when sqlstate 'NMT10' then denied := true;
      end;
      perform set_config('role', admin_role, true);
      names := array_append(names, 'the 11th payment of a day is refused');
      results := array_append(results, denied and (select count(*) from public.payments where wedding_id = wid_c) = 10);

      perform public.confirm_payment(again ->> 'ref', 'esewa', 149900, secret, null);
      perform public.mark_payment_failed(again ->> 'ref', secret, null);
      names := array_append(names, 'a failed payment can still be confirmed, and a paid one cannot be failed');
      results := array_append(results,
        exists (select 1 from public.weddings where id = wid_c and is_paid)
        and exists (select 1 from public.payments where ref = again ->> 'ref' and status = 'paid'));

      names := array_append(names, 'start_payment has one signature, with the mode');
      results := array_append(results,
        (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = 'start_payment') = 1
        and to_regprocedure('public.start_payment(uuid, text, boolean)') is not null);

      delete from public.payment_config;
      perform set_config('role', 'anon', true);
      denied := false;
      begin
        perform public.confirm_payment(pay_b ->> 'ref', 'khalti', 149900, secret, null);
      exception when insufficient_privilege then denied := true;
      end;
      names := array_append(names, 'with no secret configured, nothing can be confirmed'); results := array_append(results, denied);
      perform set_config('role', admin_role, true);
    end;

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
