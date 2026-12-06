# N5 report, bounce 1: RLS proof catches wrong policies, secret keys kept out of the build

## STATUS: done

Branch `zr/N5`, four new commits on top of round 1 (`fb6f7fd`):
- `1183693 test(db): RLS proof covers editor, event and section writes; create_wedding refuses sample slugs`
- `3c97491 fix(deploy): refuse secret keys in .env files and non-publishable public keys`
- `dd4402f test(data): Supabase errors are thrown and invalid slugs never create a client`
- (the round 1 commits `152581d`, `fb6f7fd` are unchanged)

### 1–2. RLS proof (`supabase/tests/rls_check.sql`): 14 → 35 checks
- **Users:** four throwaway users.
  - owner
  - editor, whom the owner adds through `wedding_members`
  - other user, with no access
  - stranger: only ever the target of an "add member" attempt, so a broken add can't collide with a later check
- **Delete checks that can now fail:**
  - "other user cannot delete it once published" checks two things: `row_count = 0`, and the wedding is still there.
  - "editor cannot delete the wedding" checks the same two things. The owner does the "still there" count, so the result doesn't depend on what the editor can see.
- **Update:** "other user cannot update it once published" was already there (#28).
- **Editor:**
  - can update an event (#6)
  - cannot delete the wedding (#7)
  - cannot add a member (#8)
  - cannot remove a member (#9)
- **Other user, events and sections:**
  - cannot insert, update or delete an event (#15–17) or a section (#18–20) while the wedding is a draft
  - cannot insert, update or delete an event (#30–32) or a section (#33–35) once it is published
- **Anon and sections:** anon can't read the sections of a draft (#22) and can read them once published (#26).
- **Anon reads target specific rows:** the anon reads of events and sections now look up the exact event and section ids, so a stray extra row can't change their result.

### 3. Negative control: each break on a fresh PGlite database, which checks go `false`
Every break also left 0 rows behind.
```
== break: none (the real migration)  (35 checks, 0 false, rows left behind: 0)

== break: RLS off on weddings  (35 checks, 5 false)
   false: #7 editor cannot delete the wedding
   false: #24 anon reads it once published
   false: #25 anon reads its events once published
   false: #26 anon reads its sections once published
   false: #29 other user cannot delete it once published

== break: owners delete -> is_wedding_member  (35 checks, 5 false)        [asked for]
   false: #7 editor cannot delete the wedding
   false: #24 / #25 / #26 / #29  (knock-on effects: the editor's delete removed the wedding)

== break: events insert -> true  (35 checks, 2 false)                     [asked for]
   false: #15 other user cannot add an event to the draft
   false: #30 other user cannot add an event once published

== break: sections write policies -> true  (35 checks, 4 false)           [asked for]
   false: #18 other user cannot add a section to the draft
   false: #33 other user cannot add a section once published
   false: #34 other user cannot update a section once published
   false: #35 other user cannot delete a section once published

-- extra breaks, so that every new check goes false at least once --
== break: events update -> true                      false: #31 other user cannot update an event once published
== break: events delete -> true                      false: #32 other user cannot delete an event once published
== break: members update events -> is_wedding_owner  false: #6 editor can update an event
== break: owners add members -> is_wedding_member    false: #8 editor cannot add a member
== break: owners add members -> false                false: #5 owner adds an editor, #6 editor can update an event
== break: owners remove members -> is_wedding_member false: #9 editor cannot remove a member (+ #24/#25/#26/#29 knock-on)
== break: public sections policy -> true             false: #22 anon cannot read the draft's sections
== break: sample-slug guard removed                  false: #4 create_wedding refuses the sample slugs
== break: events + sections member read AND write policies -> true (combined)
   false: #11, #16 other user cannot update the draft's event, #17 ... delete the draft's event,
          #19 ... update the draft's section, #20 ... delete the draft's section, (+ #25/#26 knock-on)
```
Every new check goes false under at least one break.

**One limit to know about:** the draft-phase update and delete checks (#16, #17, #19, #20) can only fail when the read policy is broken too. While the wedding is a draft, the other user can't see those rows, so the update or delete finds nothing to change whatever the write policy says. A combined break shows them failing. The published-phase checks (#31, #32, #34, #35) are the ones that test the write policies on their own.

**Two flaws in my own check that the negative control caught:**
- I first counted "deleted + still there = 1". That sum also comes out as 1 when the delete succeeds and the wedding is gone. It is now two separate conditions.
- A broken "add member" made a later insert of the same user fail on the primary key and abort the whole script. The new "stranger" user fixes that.

**Local run of the real migration and proof** (PGlite with a stub of Supabase's `auth` schema and roles):
```
migration: ran cleanly
35 rows, all pass = true
left behind: { weddings: 0, members: 0, events: 0, auth.users: 0 }
second run: fails as expected: relation "weddings" already exists
current_user after: postgres
```

### 4. Is `.env.local` compiled into the Worker? **Yes.**
- **Test:** I wrote a throwaway `.env.local` with `SUPABASE_SECRET_KEY=sb_secret_DUMMYCANARY123` (a dummy) and the two public values, then ran `opennextjs-cloudflare build`:
  ```
  Worker saved in `.open-next\worker.js`
  == DUMMYCANARY in .open-next:
  .open-next/cloudflare/next-env.mjs
  ```
- **What the file holds** (canary masked):
  ```
  export const production = {"SUPABASE_SECRET_KEY":"<CANARY>","NEXT_PUBLIC_SUPABASE_URL":"https://example.supabase.co",...};
  export const development = {"SUPABASE_SECRET_KEY":"<CANARY>",...};
  ```
- **Why it reaches the Worker:** `.open-next/cloudflare/init.js` line 4 does `import * as nextEnvVars from "./next-env.mjs"`.
- **Where the copying happens:** `@opennextjs/cloudflare`'s `extract-project-env-vars.js`. It copies every value from `.env`, `.env.<mode>`, `.env.local` and `.env.<mode>.local`. It reads only those files, not the shell environment.
- **Cleanup:** I deleted the `.env.local` and all build output afterwards. A search for DUMMYCANARY across the worktree (excluding node_modules) found nothing.

### 5. Deploy guard
- **The check:** `scripts/deploy-guard.mjs` exports a pure function, `deployProblems({ envFiles, env })`. `deploy.mjs` reads every `.env*` file in the project root and stops before building if the function finds anything:
  - any assignment line that sets `SUPABASE_SECRET_KEY` (any value), or any value starting with `sb_secret_` (quoted or not, `export` or not, CRLF files included). Comment lines are ignored. The message says to move the key to a Wrangler secret (`npx wrangler secret put …`) or out of the `.env*` files.
  - either public value is missing
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` doesn't start with `sb_publishable_`. This rejects `sb_secret_…` and the legacy `eyJ…` JWT keys.
- **Messages never repeat a key's value.**
- **Tests:** `scripts/deploy-guard.test.mjs`, 6 tests, no files and no network.
- **Live smoke test** (both cases stop before building):
  ```
  --- secret in .env.local
  .env.local sets SUPABASE_SECRET_KEY to a Supabase secret key, and the build would compile it into the Worker. Move it to a Wrangler secret (npx wrangler secret put SUPABASE_SECRET_KEY) or out of the .env* files before deploying.
  Deploy stopped before building.   exit=1
  --- legacy JWT as publishable key
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be the publishable key (sb_publishable_...). It is inlined into the public bundle, so a secret or legacy service_role key must never go there.
  Deploy stopped before building.   exit=1
  ```

### 6. Sample slugs
- `create_wedding` raises `the subdomain "ram-sita" is taken by a sample wedding` (errcode 23505, unique_violation) for `ram-sita` and `sujan-anjali`.
- This is proof check #4, and it goes false when the guard is removed.
- `host.ts` is untouched.

### 7. `src/lib/wedding.test.ts`
- **Mock:** `createSupabasePublicClient` is mocked with `vi.mock`, and `fetch` is stubbed to throw if anything calls it.
- **New tests with the env values set:**
  - a Supabase error is thrown, not returned as `null`
  - 7 invalid slugs return null and never create a client
  - the samples never create a client
  - no match returns null
  - a row is mapped to a `Wedding`
- **Mutation check:** I changed the code to return null on error, and separately to skip the slug check. Each change made exactly the matching test fail. Then I restored the file (git shows no diff).

### Gate (no Supabase env, no `.env.local`)
```
== lint         > eslint                                  lint exit=0
== typecheck    ✓ Types generated successfully            typecheck exit=0
== test         Test Files  5 passed (5)   Tests  50 passed (50)   test exit=0
== build        ƒ /w/[slug] ...                           build exit=0
== boot check (PORT=4352)
PASS  root host serves Nimto (HTTP 200)
PASS  subdomain serves the wedding (HTTP 200)
PASS  premium wedding renders the Dabu template (HTTP 200)
PASS  unknown wedding slug is 404 (HTTP 404)
PASS  reserved subdomain is 404 (HTTP 404)
PASS  two-level subdomain is 404 (HTTP 404)
PASS  /w/... is blocked on the root host (HTTP 404)
boot exit=0   (port free afterwards; build output deleted)
```

### Captain's steps (updated)
1. Supabase → **SQL Editor** → paste all of `supabase/migrations/0001_weddings.sql` → **Run**. A pass is "Success. No rows returned". Run it only once.
   - **If you already ran the round-1 version:** the only change is inside `create_wedding`. Paste just its `create function public.create_wedding … $$;` block from the file, with `create function` changed to `create or replace function`, and run that.
2. New query → paste all of `supabase/tests/rls_check.sql` → **Run**. A pass is **35 rows, all `pass = true`**. Afterwards there's no `rls-*@example.invalid` user under Authentication, and `weddings` is empty.
   - If any row is `false`, or the run stops with an error (for example "permission denied" on `auth.users`), send me the output.
3. Never put the secret key in any `.env*` file. When a server feature needs it, store it with `npx wrangler secret put SUPABASE_SECRET_KEY`.
4. To deploy, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (`sb_publishable_…`) in the shell, then run `npm run deploy`.

### Left open
These are deferred as the brief says: premium template gating, the last-owner guard and invites, the per-user wedding cap, the policy performance rewrite, and the `setAll` guard.

**Assumed**
- Errcode 23505 (unique_violation) is the right signal for "taken by a sample". The editor and API can treat it the same as a duplicate subdomain.
- The guard scans only `.env*` files in the project root. That matches what OpenNext reads for this single-app repo.
- Extra breaks beyond the brief's three are fine, since without them the brief's own "doesn't count" rule would fail.

**Changed**
- `supabase/tests/rls_check.sql`: 35 checks, 4 users. `supabase/migrations/0001_weddings.sql`: the sample-slug guard in `create_wedding`.
- `scripts/deploy-guard.mjs` + `scripts/deploy-guard.test.mjs` (new): two files outside the brief's list, needed because the guard had to be unit-tested as a pure function. `scripts/deploy.mjs`: now runs the guard.
- `src/lib/wedding.test.ts`: mocked-client tests.

**Noticed, not touched**
- Any future non-secret but private value in `.env*` would also ship in the Worker bundle. That bundle isn't served to browsers, but it is uploaded to Cloudflare.
- Round-1 checks #1–3, #10, #12–14, #21, #23, #27 and #28 didn't go false under the requested breaks (no break targeted them). Round 1's earlier control ("RLS off") did catch #10 and #12.

**Concerns**
- The proof still runs on PGlite with a stub `auth` schema. Running step 2 on Supabase is the real proof.
- `.env*` scanning catches secret keys by name and prefix only. A secret stored under another name with a different prefix (for example a legacy `eyJ…` service_role JWT in `.env.local`) would not be caught.
