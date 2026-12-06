-- RLS proof for 0001_weddings.sql. Paste into Supabase > SQL Editor > Run (after the migration).
-- Returns one row per check; every `pass` must be true.
--
-- How it leaves nothing behind: all the work runs inside one block whose last step raises an
-- exception, so Postgres rolls back the whole block (users, wedding, role switches). Only the
-- results, kept in plain variables, survive. The function itself lives in pg_temp and disappears
-- when the session ends.
--
-- Impersonation is `set local role` + `request.jwt.claims`, done with set_config(..., true).

create or replace function pg_temp.rls_check()
returns table (ord int, check_name text, pass boolean)
language plpgsql
as $$
declare
  owner_id constant uuid := '0000a11c-0000-4000-8000-000000000001';
  other_id constant uuid := '0000b0b0-0000-4000-8000-000000000002';
  owner_claims constant text := '{"sub":"0000a11c-0000-4000-8000-000000000001","role":"authenticated"}';
  other_claims constant text := '{"sub":"0000b0b0-0000-4000-8000-000000000002","role":"authenticated"}';
  names text[] := '{}';
  results boolean[] := '{}';
  wid uuid;
  n int;
  denied boolean;
begin
  begin
    -- As the SQL editor's own role: two throwaway users.
    insert into auth.users (id, email, aud, role)
    values (owner_id, 'rls-owner@example.invalid', 'authenticated', 'authenticated'),
           (other_id, 'rls-other@example.invalid', 'authenticated', 'authenticated');

    -- Owner creates a draft wedding with one event.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    wid := public.create_wedding('rls-check-wedding');
    insert into public.events (wedding_id, name) values (wid, 'Janti');

    select count(*) into n from public.weddings where id = wid and status = 'draft';
    names := array_append(names, 'owner reads own draft'); results := array_append(results, (n = 1));

    select count(*) into n from public.wedding_members where wedding_id = wid and user_id = owner_id and role = 'owner';
    names := array_append(names, 'create_wedding makes the caller owner'); results := array_append(results, (n = 1));

    -- Member cannot mark the wedding paid.
    denied := false;
    begin
      update public.weddings set is_paid = true where id = wid;
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'owner cannot set is_paid'); results := array_append(results, denied);

    -- The other user.
    perform set_config('request.jwt.claims', other_claims, true);

    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'other user cannot read the draft'); results := array_append(results, (n = 0));

    select count(*) into n from public.events where wedding_id = wid;
    names := array_append(names, 'other user cannot read the draft''s events'); results := array_append(results, (n = 0));

    update public.weddings set city = 'Hijacked' where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update the draft'); results := array_append(results, (n = 0));

    delete from public.weddings where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot delete the draft'); results := array_append(results, (n = 0));

    denied := false;
    begin
      insert into public.wedding_members (wedding_id, user_id, role) values (wid, other_id, 'editor');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'other user cannot add themselves as member'); results := array_append(results, denied);

    -- Anon.
    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);

    select count(*) into n from public.weddings where id = wid;
    names := array_append(names, 'anon cannot read the draft'); results := array_append(results, (n = 0));

    denied := false;
    begin
      perform public.create_wedding('rls-check-anon');
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'anon cannot create a wedding'); results := array_append(results, denied);

    -- Owner publishes.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', owner_claims, true);
    update public.weddings set status = 'published' where id = wid;

    perform set_config('role', 'anon', true);
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);

    select count(*) into n from public.weddings where id = wid and status = 'published';
    names := array_append(names, 'anon reads it once published'); results := array_append(results, (n = 1));

    select count(*) into n from public.events where wedding_id = wid;
    names := array_append(names, 'anon reads its events once published'); results := array_append(results, (n = 1));

    denied := false;
    begin
      select count(*) into n from public.wedding_members;
      denied := (n = 0);
    exception when insufficient_privilege then denied := true;
    end;
    names := array_append(names, 'anon cannot read members'); results := array_append(results, denied);

    -- The other user still cannot change the published wedding.
    perform set_config('role', 'authenticated', true);
    perform set_config('request.jwt.claims', other_claims, true);
    update public.weddings set city = 'Hijacked' where id = wid;
    get diagnostics n = row_count;
    names := array_append(names, 'other user cannot update it once published'); results := array_append(results, (n = 0));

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
