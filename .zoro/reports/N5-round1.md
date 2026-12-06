# N5 report: Supabase schema, RLS, data layer

## STATUS: done

Branch `zr/N5`, two commits on top of `8047be2`:
- `152581d feat(db): weddings schema with row-level security and RLS proof script`
- `fb6f7fd feat(data): Supabase clients and async getWeddingBySlug reading published weddings`

### What changed
- **Dependencies:** `@supabase/supabase-js` ^2.120.0 and `@supabase/ssr` ^0.12.7, nothing else (lockfile committed).
- **`supabase/migrations/0001_weddings.sql`** (one transaction, run once): `weddings`, `wedding_members`, `events`, `sections` as specified. There is a subdomain CHECK (length 3–40, the `isValidSlug` regex, the 9 reserved names), plus CHECKs on template, status, language and section type, an `updated_at` trigger, and cascading foreign keys. The unique constraint on `subdomain` is its index (`weddings_subdomain_key`). I did not add a second index on that column because it would only duplicate the first. There are also indexes on `wedding_members.user_id`, `events.wedding_id` and `sections.wedding_id`.
- **RLS:** enabled on all four tables, with explicit grants so the result doesn't depend on the project's default grants.
  - Members read and update their weddings, events and sections. Only owners delete weddings or change members.
  - There is no insert grant or policy on `weddings`. New weddings come only from `create_wedding(subdomain)`. That function is `security definer` with `search_path = ''`. It rejects callers who aren't signed in, and anon has no execute permission on it.
  - Anon (and anyone else) can read weddings, events and sections only when the wedding is published. Anon has no grant on `wedding_members`.
  - Every function sets `search_path`. No policy uses `user_metadata`.
  - **One addition beyond the spec:** members can't update `is_paid`, `id`, `created_at` or `updated_at`, because their update grant is column-level. Without this, any couple could mark their own wedding as paid. Two helper functions, `is_wedding_member` and `is_wedding_owner` (security definer), let the policies read `wedding_members` without hitting that table's own RLS in a loop.
- **`supabase/tests/rls_check.sql`:** creates two throwaway users and impersonates them with `set_config('role', …, true)` plus `request.jwt.claims`. It returns 14 rows `(ord, check_name, pass)`: the 6 checks from the brief plus 8 more (owner membership, owner can't set is_paid, events hidden from the other user, anon can't create a wedding, anon reads events once published, other user can't update once published, and so on). All the work runs in an inner block that ends by raising an exception, so Postgres rolls back everything. Only the results, kept in variables, survive. The function is created in `pg_temp` and disappears when the session ends.
- **Data layer:**
  - `src/lib/supabase/env.ts`: reads the two env values.
  - `src/lib/supabase/server.ts`: `createSupabaseServerClient()` (`@supabase/ssr` with `next/headers` cookies) and `createSupabasePublicClient()` (no cookies and no session, for guest pages).
  - `src/lib/supabase/client.ts`: `createSupabaseBrowserClient()`.
  - `src/lib/wedding-row.ts`: the row → `Wedding` mapper.
  - `getWeddingBySlug` is now async and wrapped in React `cache()`. It checks the samples first. If the env values are missing or the slug is invalid, it returns `null` without touching the network. Otherwise it queries a published wedding by subdomain. A Supabase error is thrown, not hidden as a 404. Its callers in `src/app/w/[slug]/page.tsx` now `await` it.
- **`scripts/deploy.mjs`:** stops with a clear message if either Supabase value is missing from the environment, or if the "publishable" key is actually a secret key (`sb_secret_…`). The values reach the build through `...process.env`, and no project value is hard-coded. `.env.example` has both keys, empty.

### How I verified
```
== lint            > eslint                                   lint exit=0
== typecheck       ✓ Types generated successfully             typecheck exit=0
== test            Test Files  4 passed (4)   Tests  39 passed (39)   test exit=0
== build (no Supabase env)   ✓ Compiled successfully ... ƒ /w/[slug]   build exit=0
== boot check (PORT=4351, no Supabase env)
PASS  root host serves Nimto (HTTP 200)
PASS  subdomain serves the wedding (HTTP 200)
PASS  premium wedding renders the Dabu template (HTTP 200)
PASS  unknown wedding slug is 404 (HTTP 404)
PASS  reserved subdomain is 404 (HTTP 404)
PASS  two-level subdomain is 404 (HTTP 404)
PASS  /w/... is blocked on the root host (HTTP 404)
boot exit=0   (server stopped, port free afterwards)
== opennextjs-cloudflare build (Workers bundle, no deploy)   "Worker saved in .open-next/worker.js", "OpenNext build complete."  exit=0
```
I deleted the build output afterwards (`.next`, `.open-next`, `next-env.d.ts`, `tsconfig.tsbuildinfo`).

**SQL:** I could not run anything against the real Supabase project, and I didn't touch it. Instead I ran both scripts locally on a real Postgres engine (PGlite, which is Postgres compiled to WASM). It was installed in `%TEMP%/…/scratchpad/pg` and is not a project dependency. A small stub stood in for Supabase's `auth.users`, `auth.uid()` and the `anon`/`authenticated` roles. Results:
```
migration: ran cleanly
14/14 checks pass = true
left behind: { weddings: 0, members: 0, events: 0, auth.users: 0 }
second run of the migration: fails as expected ("relation weddings already exists"), nothing half-applied
current_user after: postgres
```
- **Negative control:** with RLS switched off on `weddings`, the same script reports 5 checks as `false`, so the checks really do catch a broken setup.
- **A bug the local run caught:** `text[] || 'literal'` raised "malformed array literal". I fixed it with `array_append`.
- **Caveat:** real Supabase can differ from the stub in `auth.users` constraints and in how the SQL editor shows results.

### Captain's steps
1. Supabase dashboard → **SQL Editor** → New query → paste all of `supabase/migrations/0001_weddings.sql` → **Run**. A pass is "Success. No rows returned". Run it only once: a second run fails with "relation weddings already exists" and changes nothing.
2. New query → paste all of `supabase/tests/rls_check.sql` → **Run**. A pass is a table of **14 rows, all with `pass = true`**. Afterwards, **Table Editor** still shows `weddings` empty, and no `rls-owner@example.invalid` user appears under **Authentication**.
   - If any row is `false`, or the run stops with an error, send me the output.
   - If the editor rejects the insert into `auth.users` (permission denied), tell me. That would mean the project restricts the `postgres` role, and the check needs another way to create test users.
3. For the next deploy, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key, never the secret key) in the shell, then run `npm run deploy`. For local work against the real database, put them in `.env.local`.

### Left open
- Nothing in the app writes to the database yet: sign-in is N6 and the editor is N7.
- Session refresh for page renders needs the middleware that comes with N6. `createSupabaseServerClient()` writes cookies directly with no try/catch, so it is safe in Server Functions and Route Handlers but not yet in a page.

**Assumed**
- Event times are shown in Nepal time (Asia/Kathmandu) in the samples' style ("Wed 21 April, 4:00 PM"), and `date_ad` is shown as "22 April 2027".
- The template's `story` comes from the first `story` section (by `sort`) and `info` from the first `info` section (title and body_en). The other section types aren't rendered yet because the templates have no place for them.
- Guest pages read through a cookieless anon client, so even a signed-in owner sees only the published version there.

**Changed**
- `supabase/migrations/0001_weddings.sql`, `supabase/tests/rls_check.sql`: schema, RLS and proof (new).
- `src/lib/supabase/{env,server,client}.ts`, `src/lib/wedding-row.ts` (+ test), `src/lib/wedding.ts` (+ test), `src/app/w/[slug]/page.tsx`: data layer, mapper, async callers. `wedding-row.ts` is a new source file outside the brief's list, needed because the brief asked for the mapper's own test file.
- `scripts/deploy.mjs`, `.env.example`, `package.json`, `package-lock.json`: env values and the two dependencies.

**Noticed, not touched**
- A couple could claim the subdomain `ram-sita` or `sujan-anjali`, but the built-in samples would always shadow it. Adding those two names to the reserved list would fix it (decision for `host.ts` and the CHECK).
- `contact` and `language_default` are stored but not part of the `Wedding` type, and the templates don't show them yet.
- `next build` warns that the `middleware` file convention is deprecated in favour of `proxy`. This is from before N5.

**Concerns**
- Members can set `template = 'dabu'` (premium) and `status = 'published'` without paying. Payment gating belongs to Phase 6, but it will have to sit in the database (a trigger or a CHECK tied to `is_paid`), not only in the UI.
- An owner can demote or remove themselves and leave a wedding with no owner. This needs a guard before co-editors arrive (Phase 5).
- The RLS proof ran on PGlite with a stubbed `auth` schema, not on Supabase itself. Step 2 above is the real proof.
