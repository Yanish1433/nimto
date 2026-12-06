# N7 report, bounce 1: autosave edge cases, stable order, a safe 0002 paste

## STATUS: done

Branch `zr/N7`, on top of main `f8db507`. Three new commits on top of round 1:
- `dcb418b fix(editor): bounded autosave retries, sign-in prompt, newer text always saved, empty date never autosaved`
- `b634ab5 fix(editor): one order for events and sections, sort then id, in editor, move and guest page`
- `b7d0b3f feat(db): limit map links to 2000 characters, with a proof row`

Round 1 commits are unchanged: `9c4edb0` (dates), `bdcbc25` (0002 + proof), `e81b19b` (editor), `0e62776` (guest page).

## Bounce fixes

### 1. Retries now stop
The save rules moved out of the React hook into `src/lib/autosaver.ts` (`Autosaver`), so they can be tested with fake timers. The hook in `autosave.tsx` is now a thin wrapper around it.
- **Signed out** is `retry: false, signedOut: true`. The status reads "You've been signed out. Sign in again; your text is still here." It has a **Sign in** link to `/login?next=<this editor>` (passed through `safeNext`, opens in a new tab so the typed text stays) and a **Retry now** button. It is never retried on its own.
- **Real failures** (network, server, a thrown action) back off: 5 s, 10 s, 20 s, 40 s, then 60 s each time. After **10 automatic retries** they stop with "Couldn't save. Check your connection, then press Retry now." **Retry now** still works and starts a fresh round.
- **Errors in the input** (`retry: false`, such as 23514 or a too-long value) were never retried and still aren't.
- **Tests:**
  - the backoff schedule
  - exactly 1 + 10 tries in an hour, then "stopped"
  - Retry now after "stopped"
  - signed out: one try in 10 minutes, and the text is still dirty
  - the action's SIGNED_OUT result (`actions.test.ts`)
- **Mutation:** with the stop removed, the backoff test goes red.

### 2. Newer text is never stranded
- **After any answer** (saved, refused or failed), if the text changed while the save was in flight, the newest text is saved next, at once. This is your repro: 81 characters in flight, then trimmed to 79 → the 79 is saved and the stale error is replaced by "Saved".
- **Nit:** in `flush`, when the text equals what is stored, an old "retrying", "stopped" or invalid status becomes "Saved".
- **Tests:** three: newer text after a refused save, newer text after a failed save (it doesn't wait for the 5 s retry), and going back to the stored text clears "retrying".
- **Mutation:** with the newer-text rule limited to the `ok` branch again (the round-1 behaviour), the first two tests go red.

### 3. One order everywhere: sort, then id
- `bySortThenId` is in `src/lib/wedding-row.ts`. It compares the lowercase uuid text, which is how Postgres orders a uuid.
- **Where it is used:**
  - `weddingFromRow`: events, and the first story and info section
  - `lists.tsx`: the editor's initial order
  - `page.tsx`: the embedded events and sections are ordered by `sort, id` (`referencedTable`)
  - `moveChild`, which already ordered by `sort, id`
- **Mapper change:** the mapper now also selects `sections.id` (`WEDDING_COLUMNS`, `SectionRow`).
- **Test:** events with equal sorts in two different input orders map to the same order. Upper-case ids still compare like Postgres. Equal-sort story sections pick the same one.

### 4. Pre-flight for 0002 on live data
This is now captain's step 1 below. I ran the whole sequence on PGlite: 0001, then a bad row (free-text `date_bs` `९ बैशाख २०८४`, `javascript:` wedding map link, `maps.google.com` event link), then 0002:
```
== preflight: 0002 on bad data fails as expected (nothing applied): check constraint "weddings_map_url_https" of relation "weddings" is violated by some row
== preflight select finds 3 rows:
   events | map_url | maps.google.com
   weddings | date_bs | ९ बैशाख २०८४
   weddings | map_url | javascript:alert(1)
== after the fix update, preflight select finds 0 rows
== 0002 then applies; weddings now: [{"subdomain":"old-free-text","date_bs":null,"map_url":null},{"subdomain":"old-good","date_bs":"2084-01-09","map_url":"https://maps.app.goo.gl/x"}]
```
Since 0002 is one `begin … commit`, a failed paste changes nothing; it can be pasted again after the fix.

### 5. An empty date is never autosaved
- The date uses `useAutosave(..., { holdEmpty: true })`. An empty value from the AD input (Chrome reports `""` while you retype a segment) is ignored, by the debounce and by blur alike.
- Clearing is now only the explicit **Clear the date** link under the AD input.
- **Test:** an empty change, then the debounce, then blur → no save and nothing pending. The Clear action → saves `""`.

### 6. `map_url` ≤ 2000
- **In 0002, edited in place:** `weddings_map_url_length` and `events_map_url_length`.
- **In the validators:** `editor-fields.ts` (`max: 2000`) on both. Its test checks that 2000 passes and 2001 gives "Use 2000 characters or fewer (now 2001)."
- **Proof row #9:** "member cannot write a 2001-character map link". It needs both the wedding and the event to refuse.

## Gate (no Supabase env; no `.env*` besides `.env.example`; mock route deleted first)
```
== lint        > eslint                                   lint exit=0
== typecheck   ✓ Types generated successfully             typecheck exit=0
== test        Test Files  14 passed (14)   Tests  180 passed (180)
== build
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /auth/confirm
├ ƒ /dashboard
├ ƒ /dashboard/w/[subdomain]
├ ƒ /login
└ ƒ /w/[slug]
ƒ Proxy (Middleware)                                      build exit=0
== boot (PORT=4374)
PASS  root host serves Nimto (HTTP 200)
PASS  subdomain serves the wedding (HTTP 200)
PASS  premium wedding renders the Dabu template (HTTP 200)
PASS  unknown wedding slug is 404 (HTTP 404)
PASS  reserved subdomain is 404 (HTTP 404)
PASS  two-level subdomain is 404 (HTTP 404)
PASS  /w/... is blocked on the root host (HTTP 404)
PASS  wedding pages set no cookies (HTTP 200)
PASS  /login serves the email form (HTTP 200)
PASS  /dashboard signed out redirects to /login (HTTP 307)
PASS  a bad sign-in link goes back to /login (HTTP 307)
PASS  a dot-segment next never leaves the site (HTTP 307)
PASS  /login is 404 on a wedding subdomain (HTTP 404)
PASS  /dashboard is 404 on a wedding subdomain (HTTP 404)
PASS  /auth/confirm is 404 on a wedding subdomain (HTTP 404)
PASS  /dashboard/w/x signed out redirects to /login (HTTP 307)
PASS  /dashboard/w/ram-sita signed out redirects to /login (HTTP 307)
PASS  /dashboard/w/x is 404 on a wedding subdomain (HTTP 404)
boot exit=0     (ports 4371/4374 free afterwards; .next deleted)
```
The first gate run this round failed lint on one error, `react-hooks/refs`: the hook read a ref inside a `useState` initializer. Now the `Autosaver` gets the latest save function through `replaceSave` in an effect. The second run is the one pasted.

**Test files with new or changed tests:**

| File | Tests | What they cover |
|---|---|---|
| `bs-date.test.ts` | 12 | the converter |
| `nepal-time.test.ts` | 4 | Nepal-time conversion |
| `editor-fields.test.ts` | 21 | validators and allow-lists, incl. map link ≤ 2000 |
| `autosaver.test.ts` | 8 | new: debounce, backoff and stop, offline, signed out, newer text ×2, stale status, holdEmpty |
| `actions.test.ts` | 11 | Server Actions on a mocked client, `fetch` stubbed to throw; now including the SIGNED_OUT shape |
| `wedding-row.test.ts` | 9 | incl. the equal-sort test |

**Local PGlite run** (0001 + 0002 + the proof, in my temp folder; not a project dependency):
```
== real migrations  (42 checks, 0 false, rows left: {"w":0,"m":0,"e":0,"s":0,"u":0}, current_user: postgres)
   #6 member can save an https map link and a 5000-character body: true
   #7 member cannot write a javascript: map link: true
   #8 member cannot add an event with a javascript: map link: true
   #9 member cannot write a 2001-character map link: true
   #10 member cannot write a 6000-character body: true
   #11 member cannot write an 81-character name: true
   #12 member cannot write a date_bs that is not YYYY-MM-DD: true
== 0002 twice: fails as expected: constraint "weddings_names_length" for relation "weddings" already exists
== negative control: 0002 not applied  (42 checks, 6 false)  false: #7 #8 #9 #10 #11 #12
== break: drop weddings_map_url_https      false: #7
== break: drop events_map_url_https        false: #8
== break: drop weddings_map_url_length     false: #9
== break: drop events_map_url_length       false: #9
== break: drop sections_body_ne_length     false: #10
== break: drop weddings_names_length       false: #11
== break: drop weddings_date_bs_format     false: #12
== break: body limit 4000 (too strict)     false: #6 (the positive control)
```
All 36 checks from 0001 and round 1 still pass, and every run left 0 rows behind.

## Still true from round 1 (summary)
- **Route:** `/dashboard/w/<subdomain>` comes from the dashboard's **Edit** button.
  - It is a 404 on wedding hosts.
  - Signed out, it redirects to `/login?next=…` through `safeNext`.
  - It loads the wedding only for a member: an inner join on `wedding_members` through the signed-in client, because published weddings are readable by everyone.
- **Details form:** names in English and Nepali (`lang="ne"`), city, venue, Google Maps link, contact, and default language.
- **Date:** AD ↔ BS (BS selects with `बैशाख · Baisakh` month names). The server works out `date_bs` (`YYYY-MM-DD`) from the AD date and never takes it from the page.
- **Converter:** `src/lib/bs-date.ts`, table-based, BS 2000–2099; no dependency added.
  - **Package check:**

    | Package | Version | Last publish | Unpacked size | BS range |
    |---|---|---|---|---|
    | nepali-date-converter | 3.4.2 | 2026-10-29 | 542 KB | 2000–2090 |
    | @sbmdkl/nepali-date-converter | 2.0.5 | 2026-05-02 | 44 KB | 1978–2099 |
    | bikram-sambat | 1.8.1 | 2026-09-25 | 10 KB | 1970–2090 |

  - **Table:** taken from @sbmdkl (MIT). The three tables agree for BS 2000–2090; 2091–2099 come from one source only and are projections. 2100 gives a clear error.
  - **Tests:** your pair (1 and 9 Baisakh 2084 = Wed 14 / Thu 22 April 2027). Four dates from a second source:
    - 15 Jestha 2065 = 28 May 2008 (Wikipedia, Republic Day)
    - 3 Asoj 2072 = 20 Sep 2015 (Refworld 2072.6.3, Wikipedia)
    - 1 Baisakh 2081 = 13 Apr 2024 (Republica, Spotlight Nepal)
    - 1 Baisakh 2082 = 14 Apr 2025 (eKantipur, Hamro Patro)

    Plus a gap-free round trip over every day of 2000–2099, and out-of-range errors.
- **Events:** quick picks (Haldi, Mehendi, Swayambar, Wedding / Bibaha, Janti, Reception) or free text. Each has a Nepal-time date and time (fixed +05:45, stored as `timestamptz`), venue, map link and dress code. Up/Down, and a two-step Delete.
- **Story and info:** story, travel, hotel, faq, gifts and info, each with a title (one column, as in 0001) and English and Nepali bodies in plain textareas. Up/Down, two-step Delete.
- **Every Server Action:**
  - calls `getUser()` and writes through RLS
  - writes only allow-listed columns (never `is_paid`, `status`, `template`, `subdomain`, `id`, `wedding_id` or a section's `type`; a move writes only `sort`)
  - checks that exactly one row changed
  - refuses a malformed id before any query
- **Templates:** Sindoor and Dabu render "Open in maps" only for `https://` links. That one line each; nothing else changed.
- **Guest-page mapper:** prints a stored `2084-01-09` as `९ बैशाख २०८४`.
- **Design:** the Nimto app look (Eczar/Anek, lokta, patra, masi, sindoor, pati), mobile-first, a label on every input, visible focus, and errors and status under each field (`aria-describedby`, `aria-live`).

**Screenshots, refreshed this round** at a real 390 px viewport. Headless Edge won't go narrower than 496 px, so the page is shot inside a 390 px iframe. They come from a throwaway `/mock-editor` route, deleted before commit; its top field uses a fake save that succeeds, to show "Saved":
- `%TEMP%/nimto-n7/1-saved-and-details-390.png`: "Saved", the couple, the day with BS ↔ AD and the new "Clear the date"
- `%TEMP%/nimto-n7/2-events-390.png`: the events list, Up/Down/Delete, quick picks
- `%TEMP%/nimto-n7/3-section-editor-390.png`: a story section editor
- `%TEMP%/nimto-n7/editor-390-full.png`: the whole page

## Captain's steps
**1. Pre-flight, before 0002.** Supabase → SQL Editor → new query → paste and Run:
```sql
select * from (
  select 'weddings' as tbl, id, 'name' as problem, concat_ws(' / ', couple_first_en, couple_first_ne, couple_second_en, couple_second_ne) as value from public.weddings
    where greatest(char_length(couple_first_en), char_length(couple_first_ne), char_length(couple_second_en), char_length(couple_second_ne)) > 80
  union all select 'weddings', id, 'city > 120', city from public.weddings where char_length(city) > 120
  union all select 'weddings', id, 'venue > 120', venue from public.weddings where char_length(venue) > 120
  union all select 'weddings', id, 'contact > 40', contact from public.weddings where char_length(contact) > 40
  union all select 'weddings', id, 'map_url', map_url from public.weddings where map_url !~ '^https://' or char_length(map_url) > 2000
  union all select 'weddings', id, 'date_bs', date_bs from public.weddings where date_bs !~ '^\d{4}-\d{2}-\d{2}$'
  union all select 'events', id, 'name > 80', name from public.events where char_length(name) > 80
  union all select 'events', id, 'venue > 120', venue from public.events where char_length(venue) > 120
  union all select 'events', id, 'dress_code > 120', dress_code from public.events where char_length(dress_code) > 120
  union all select 'events', id, 'map_url', map_url from public.events where map_url !~ '^https://' or char_length(map_url) > 2000
  union all select 'sections', id, 'title > 120', title from public.sections where char_length(title) > 120
  union all select 'sections', id, 'body_en > 5000', left(body_en, 60) from public.sections where char_length(body_en) > 5000
  union all select 'sections', id, 'body_ne > 5000', left(body_ne, 60) from public.sections where char_length(body_ne) > 5000
) bad order by tbl, problem;
```
- **No rows:** go to step 2.
- **Only `date_bs` or `map_url` rows:** run this one line. It clears those values; the couple re-enters them in the editor, and the BS date comes back on the next date save:
  ```sql
  update public.weddings set date_bs = null where date_bs !~ '^\d{4}-\d{2}-\d{2}$'; update public.weddings set map_url = null where map_url !~ '^https://' or char_length(map_url) > 2000; update public.events set map_url = null where map_url !~ '^https://' or char_length(map_url) > 2000;
  ```
- **Length rows:** shorten that text in the Table Editor, or send me the output.
- Then run the select again: it must return no rows.

**2. SQL (once):** paste all of `supabase/migrations/0002_content_limits.sql` → Run.
- A pass is "Success. No rows returned".
- If it fails, nothing was applied. Fix what step 1 finds and paste it again.

**3. Proof:** a new query → paste all of `supabase/tests/rls_check.sql` → Run. A pass is **42 rows, all `pass = true`**.

**4. Manual test of the plan's Phase 1 "Done when" (two accounts):**
1. Sign in as **A** → `/dashboard` → claim `test-a-wedding` → press **Edit**.
2. Fill in both names in both scripts. In the date, pick BS 2084 / बैशाख · Baisakh / 9. AD should show 22-04-2027.
3. Click into the AD date's day and retype it slowly: the stored date must not clear while you type. Type 14-04-2027: BS should show 2084 / Baisakh / 1. Press **Clear the date**: both are cleared. Set it again.
4. Fill in city, venue, contact and language. Paste `javascript:alert(1)` into the map field → a red error, and the text stays. Replace it with a real `https://maps.app.goo.gl/…` link → "Saved".
5. Add **Mehendi**, **Janti**, and a typed "Puja". Give each a time. Move Puja up twice. Delete Janti with "Yes, delete".
6. Add an **Our story** section and a **Good to know** section with English and Nepali text. Paste more than 5000 characters into one → "Use 5000 characters or fewer (now …)", and the text stays. Delete some of it while it shows → it saves, and "Saved" replaces the error.
7. Turn the network off (DevTools → Offline) and type in a field → "Couldn't save, retrying" with **Retry now**. The retries slow down (5 s, 10 s, 20 s…). Turn the network back on and press Retry now → "Saved".
8. In a second tab, sign out. Back in the editor, type in a field → "You've been signed out. Sign in again; your text is still here." with **Sign in** and **Retry now**. No retries repeat in the Network tab. Sign in through the link, come back, press **Retry now** → "Saved".
9. Reload the page: everything is still there, in the same order. **Sign out**, sign in as A again, open **Edit**: everything is still there.
10. Sign out, then sign in as **B**. `test-a-wedding` is not listed.
11. As B, open `/dashboard/w/test-a-wedding` directly → 404.
12. Signed out, open `/dashboard/w/test-a-wedding` → `/login?next=/dashboard/w/test-a-wedding`.
13. Optional, after a manual publish (Table Editor, `status = published`): `test-a-wedding.<domain>` shows the names, a `९ बैशाख २०८४`-style date, the events in the editor's order with Nepal times, the story, and "Open in maps".

## Assumed
- After 10 automatic retries a field stops until Retry now, blur or a new edit. A Retry now resets the count.
- PostgREST on Supabase accepts the empty embed `wedding_members!inner()` and `order(..., { referencedTable })`. Not tested against live Supabase.
- BS 2000–2099 with 2100 refused is closer to the brief than a dependency that stops at 2090. A section has one title (0001 has one column).

## Changed
- New `src/lib/autosaver.ts` + test; `autosave.tsx` now wraps it and shows the signed-out link; `editor-types.ts` re-exports `SaveResult` from it; `actions.ts`: SIGNED_OUT is `retry: false, signedOut: true`. `editor-view.tsx`: `holdEmpty` on the date, plus **Clear the date**.
- `wedding-row.ts` + test (`bySortThenId`, `sections.id`), `lists.tsx`, `page.tsx` (ordered embeds).
- `editor-fields.ts` + test, `0002_content_limits.sql` (map_url ≤ 2000) and `rls_check.sql` (row #9, 42 in all). No file outside the brief's list.

## Noticed, not touched
- The templates don't show event map links, the contact number, the info section's Nepali text, or travel, hotel, FAQ and gifts sections. The editor saves them; showing them is Phase 2.
- 0001 lets a couple update `template` and `status` directly. This is already logged for Phase 2/6, per the bounce brief; I didn't touch it.
- I didn't check the sample wedding's `८ फागुन २०८३` = 20 Feb 2027 against the converter.

## Concerns
- The proof and the pre-flight ran on PGlite with a stub `auth` schema. Steps 1–3 on Supabase are the real proof.
- If Supabase rejects the empty embed or the ordered embeds, the editor page errors on load. Step 4.1 shows it at once.
- A partly retyped date that is never completed is not saved, and on reload the page shows the stored date. That is the intended trade-off for item 5.
