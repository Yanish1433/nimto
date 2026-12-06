# N7 report: the couple's editor (details with BS ↔ AD, events, story and info, autosave)

## STATUS: done

Branch `zr/N7`, on top of main `f8db507` (N6 was already on main, so `git merge --ff-only main` said "Already up to date"). Four commits:
- `9c4edb0 feat(dates): table-based BS <-> AD converter and Nepal-time helpers`
- `bdcbc25 feat(db): content limits and https-only map links, with RLS proof rows`
- `e81b19b feat(editor): couple's editor with details, BS/AD date, events, sections and autosave`
- `0e62776 fix(guest): show stored BS date in Nepali and render only https map links`

### 1. Where
- `/dashboard` lists each wedding with an **Edit** button that goes to `/dashboard/w/<subdomain>`.
- **On a wedding host** the page is a 404, because the middleware rewrites it to `/w/<slug>/dashboard/w/x`, which doesn't exist. Boot check row added.
- **Signed out** (or no Supabase env): redirects to `/login?next=<safeNext("/dashboard/w/<subdomain>")>`. Boot check rows added.
- **Loading the wedding:** one query through the signed-in server client:
  ```
  weddings.select(<editor columns>, wedding_members!inner()).eq(subdomain).eq(wedding_members.user_id, me)
  ```
  RLS on `wedding_members` shows a user only the members of their own weddings, so the inner join drops every wedding they don't belong to. This matters because a published wedding is readable by anyone. An invalid subdomain or a wedding that isn't yours gives a 404.

### 2. Details form (M2)
- **Fields:** both names in English and Nepali (`lang="ne"` on the Nepali inputs), city, venue, Google Maps link, contact number, and the default language (radio buttons: English or नेपाली).
- **Date:** an AD `<input type="date">` and three BS selects (year, month as `बैशाख · Baisakh`, day). Pick either one and the other fills in. Under them the date reads in full: `९ बैशाख २०८४ · 9 Baisakh 2084 BS · Thursday, 22 April 2027`.
- **What's stored:** the server receives only the AD date and works out `date_bs` itself (`YYYY-MM-DD`). It never trusts a BS value from the page.

**Converter: no dependency added.** I wrote `src/lib/bs-date.ts`, a table-based converter, as the brief allows when no package is good enough. Here is why I didn't use one:

| Package | Version | Last publish | Unpacked size | BS range |
|---|---|---|---|---|
| nepali-date-converter | 3.4.2 | 2026-10-29 | 542 KB | **2000–2090** (`dist/lib/date-config.js`) |
| @sbmdkl/nepali-date-converter | 2.0.5 | 2026-05-02 | 44 KB | 1978–**2099** (`MAX_YEAR_BS: 2099`) |
| bikram-sambat | 1.8.1 | 2026-09-25 | 10 KB (+ the `eurodigit` dependency) | 1970–**2090** |

None of them covers 2100.
- **Table source:** the month lengths are copied from @sbmdkl/nepali-date-converter 2.0.5 `src/config.ts` (MIT), as the file's comment says.
- **Cross-check:** for BS 2000–2090, all three tables match year by year. I read them as data only; I decoded bikram-sambat's bit-packed table with my own script.
- **2091–2099** come from that one source only. Those years are projections, as they are in every calendar.
- **BS 2100 is out of range**, with the error "Dates from 2000 to 2099 BS only".
- **No Node API**, so it runs the same on Workers.

**Converter tests** (`src/lib/bs-date.test.ts`, 12 tests):
- 1 Baisakh 2084 = 2027-04-14, a Wednesday
- 9 Baisakh 2084 = 2027-04-22, a Thursday
- Four dates checked against a second, independent source (dated public events):
  - 15 Jestha 2065 = 28 May 2008, Republic declared ([Wikipedia: Republic Day (Nepal)](https://en.wikipedia.org/wiki/Republic_Day_(Nepal)))
  - 3 Asoj 2072 = 20 Sep 2015, Constitution promulgated (Refworld records it as 2072.6.3; [Wikipedia](https://www.wikipedia.org/wiki/Constitution_of_Nepal))
  - 1 Baisakh 2081 = 13 Apr 2024 ([Republica](https://myrepublica.nagariknetwork.com/news/new-year-2081-bs-being-celebrated-across-nepal-today), [Spotlight Nepal](https://www.spotlightnepal.com/2024/04/13/bikram-sambat-or-vickram-sambat-2081-president-and-pm-extend-new-years-greeting/))
  - 1 Baisakh 2082 = 14 Apr 2025 ([eKantipur](https://ekantipur.com/news/2025/04/14/en/new-year-2082-starts-from-today-12-23.html), [Hamro Patro holidays 2082](https://www.hamropatro.com/nepali-public-holidays/2082))
- **Round trips:** every day from 1 Baisakh 2000 to the end of 2099, checked to be consecutive with no gaps. Days 1 and 15 of each month go back through `adToBs`, and a set of AD dates round-trip too.
- **Out of range:** 1999 BS, 2100 BS, before 1943-04-14 and after the end of 2099 all give a clear `BsDateError`. So do a 32 Baisakh, month 13, 31 February and a wrong format.

### 3. Events (M3)
- **Add:** quick-pick buttons (Haldi, Mehendi, Swayambar, Wedding / Bibaha, Janti, Reception), or type any name and press Add.
- **Edit:** the name, date and time (`datetime-local`, Nepal time), venue, map link and dress code. Each field saves by itself.
- **Reorder:** Up and Down buttons. The server swaps the event with its neighbour and renumbers the list 0, 1, 2…, so events with the same `sort` never stay stuck.
- **Delete:** two steps on the page ("Delete" → "Yes, delete …" / "Keep it"). No browser dialog.
- **Times:** `src/lib/nepal-time.ts` converts with a fixed +05:45 offset (Nepal has had no daylight saving since 1986). `2027-04-21T16:00` is stored as `2027-04-21T10:15:00Z`. A test confirms the guest page prints the same wall-clock time back.

### 4. Story and info (M4)
- **Types:** story, travel, hotel, faq, gifts and info, picked from a select, then Add.
- **Each section:** a title, English text and Nepali text (`lang="ne"`), in plain textareas.
- **Also:** Up, Down and two-step Delete, as for events.
- **Title:** the schema has one `title` column, so the title isn't bilingual. Only the body is.

### 5. Autosave
- **When it saves:** `useAutosave` saves 800 ms after the last keystroke and at once on blur.
- **Status under each field:** "Saving…", then "Saved" (green). On a failure it shows "Couldn't save, retrying" with a **Retry now** button, and retries by itself every 5 s.
- **Errors in the input** (too long, not https) show in red next to the field and wait for an edit.
- **Typed text is never replaced.** A failed save keeps it in the field, and a `beforeunload` warning fires while anything is unsaved.
- **Every action:**
  - calls `getUser()`
  - writes through the signed-in client (RLS)
  - writes only a column from the allow-lists in `src/lib/editor-fields.ts`
  - checks that the write touched exactly one row; no row means "This isn't in your wedding any more". This covers someone else's id, including the rows of a published wedding, which anyone can read.
  - refuses a malformed id before any query
- **No action** writes `is_paid`, `status`, `template`, `subdomain`, `id`, `wedding_id`, or a section's `type`. A move writes only `sort`.

### 6. Input limits
- **`0002_content_limits.sql`** adds CHECK constraints:
  - names ≤ 80; city, venue and dress code ≤ 120; contact ≤ 40; event name ≤ 80; section title ≤ 120; bodies ≤ 5000
  - `map_url ~ '^https://'` on weddings and events
  - `date_bs ~ '^\d{4}-\d{2}-\d{2}$'`
- **The Server Actions run the same checks first**, with plain errors such as "Use 80 characters or fewer (now 95)." and "Paste a link that starts with https://…". Lengths are counted in code points, the same way Postgres `char_length` counts them.
- **Templates:** both Sindoor and Dabu rendered `<a href={mapUrl}>` unchecked, so both failed. In each I changed that one line to `{mapUrl.startsWith("https://") && <a href={mapUrl}>Open in maps</a>}`. Nothing else in the templates changed.

**Local PGlite run** (0001 + 0002 + the extended proof, in my temp folder; not a project dependency):
```
== real migrations  (41 checks, 0 false, rows left: {"w":0,"m":0,"e":0,"s":0,"u":0}, current_user: postgres)
   #6 member can save an https map link and a 5000-character body: true
   #7 member cannot write a javascript: map link: true
   #8 member cannot add an event with a javascript: map link: true
   #9 member cannot write a 6000-character body: true
   #10 member cannot write an 81-character name: true
   #11 member cannot write a date_bs that is not YYYY-MM-DD: true
== 0002 twice: fails as expected: constraint "weddings_names_length" for relation "weddings" already exists
== negative control: 0002 not applied  (41 checks, 5 false)
   false: #7 #8 #9 #10 #11
== break: drop weddings_map_url_https      false: #7 member cannot write a javascript: map link
== break: drop events_map_url_https        false: #8 member cannot add an event with a javascript: map link
== break: drop sections_body_ne_length     false: #9 member cannot write a 6000-character body
== break: drop weddings_names_length       false: #10 member cannot write an 81-character name
== break: drop weddings_date_bs_format     false: #11 member cannot write a date_bs that is not YYYY-MM-DD
== break: body limit 4000 (too strict)     false: #6 member can save an https map link and a 5000-character body
```
- **All 35 old checks still pass**, and each break left 0 rows behind.
- **What #6 is for:** it is the positive control, so a limit that is too strict also turns a check false.

### 7. The guest page shows the data
- **Checked:** every field the editor writes and the templates use: names, AD date, city, venue, map link, events (name, time, venue, dress code), story (en/ne) and info (title, body).
- **One gap, now fixed:** `date_bs` is now stored as `2084-01-09`, but the templates print it as text. The mapper now formats a stored BS date as `९ बैशाख २०८४` (`formatDateBs`). Any other text, such as the old free-text form, passes through unchanged.
- **Tests:** a new test maps a row the way the editor writes it (BS ISO date, an event time typed in Nepal time) and checks what the guest page receives.

### 8. Design
- **Look:** the Nimto app look from N6: `brandFontClasses` (Eczar/Anek), lokta background, patra cards, masi text, sindoor actions and errors, pati for "Saved".
- **Accessibility:** every input has a label; focus shows an outline; errors and status sit right under the field, linked with `aria-describedby` and announced with `aria-live`.
- **Layout:** one column at 360–390 px, with buttons at least 40 px tall.
- **Contrast:** sindoor #b3122e and pati #2f6b4f on white are about 6.5:1.

**Screenshots** at a real 390 px viewport: headless Edge won't go narrower than 496 px, so I shot the page inside a 390 px iframe. They come from a throwaway `/mock-editor` route, deleted before commit, and its top field uses a fake save that succeeds, to show "Saved":
- `%TEMP%/nimto-n7/1-saved-and-details-390.png`: "Saved", the couple, the day with BS ↔ AD
- `%TEMP%/nimto-n7/2-events-390.png`: the events list, Up/Down/Delete, quick picks
- `%TEMP%/nimto-n7/3-section-editor-390.png`: a story section editor
- `%TEMP%/nimto-n7/editor-390-full.png`: the whole page

### Gate (no Supabase env; no `.env*` besides `.env.example`; mock route deleted first)
```
== lint        > eslint                                   lint exit=0
== typecheck   ✓ Types generated successfully
== test        Test Files  13 passed (13)   Tests  170 passed (170)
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
== boot (PORT=4372)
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
boot exit=0     (ports 4371/4372 free afterwards; .next deleted)
```
**New tests:**

| File | Tests | What they cover |
|---|---|---|
| `bs-date.test.ts` | 12 | the converter (section 2) |
| `nepal-time.test.ts` | 4 | Nepal-time conversion and round trip |
| `editor-fields.test.ts` | 20 | validators and the allow-lists |
| `actions.test.ts` | 11 | the Server Actions, on a mocked client, with `fetch` stubbed to throw |

The `actions.test.ts` tests check four things:
- only the one allowed column is written
- `is_paid`, `status`, `template`, `subdomain` and `id` are never written
- `getUser` is checked before any write
- an RLS miss is reported

They also check that the server computes `date_bs` itself, and that a move writes only `sort`.

**Mutation checks** (each file restored afterwards):
- With the allow-list check removed, 2 tests went red.
- With the https check removed, 2 tests went red.

### Captain's steps
**1. SQL (once):** Supabase → SQL Editor → paste all of `supabase/migrations/0002_content_limits.sql` → Run.
- A pass is "Success. No rows returned".
- Run it after 0001 and only once. A second run fails with "constraint … already exists".
- Then open a new query, paste all of `supabase/tests/rls_check.sql`, and Run. A pass is **41 rows, all `pass = true`**.

**2. Manual test of the plan's Phase 1 "Done when" (two accounts):**
1. Sign in as **A** → `/dashboard` → claim `test-a-wedding` → press **Edit**.
2. Fill in both names in both scripts. In the date, pick BS 2084 / बैशाख · Baisakh / 9. AD should show 22-04-2027.
3. Clear the AD date and type 14-04-2027 instead. BS should show 2084 / Baisakh / 1.
4. Fill in city, venue, contact and language. In the map field, paste `javascript:alert(1)` → a red error, and the text stays. Replace it with a real `https://maps.app.goo.gl/…` link → "Saved".
5. Add **Mehendi**, **Janti**, and a typed "Puja". Give each a time. Move Puja up twice. Delete Janti with "Yes, delete".
6. Add a **Our story** section and a **Good to know** section with English and Nepali text. Paste more than 5000 characters into one → "Use 5000 characters or fewer (now …)", and the text stays.
7. Turn the network off (DevTools → Offline) and type in a field → "Couldn't save, retrying" with **Retry now**. Turn it back on and press Retry → "Saved".
8. Reload the page: everything is still there, in the same order. **Sign out**, sign in as A again, open **Edit**: everything is still there.
9. Sign out, then sign in as **B**. `test-a-wedding` is not listed.
10. As B, open `/dashboard/w/test-a-wedding` directly → 404.
11. Open `/dashboard/w/test-a-wedding` while signed out → `/login?next=/dashboard/w/test-a-wedding`.
12. Optional, after a manual publish in the Table Editor (set `status = published`): `test-a-wedding.<domain>` shows the names, `९ बैशाख २०८४`-style date, events in the new order and Nepal times, the story, and "Open in maps".

**Assumed**
- Covering BS 2000–2099 (2091–2099 from one projected table, 2100 refused) is closer to the brief's intent than adding a dependency that stops at 2090. No source I found has 2100.
- PostgREST on Supabase supports the empty embed `wedding_members!inner()` to filter without returning rows (PostgREST ≥ 11; Supabase runs 12+). Not tested against live Supabase.
- One section title, not bilingual, because the 0001 schema has a single `title` column.

**Changed**
- New: `src/app/dashboard/w/[subdomain]/*` (page, editor view, autosave, lists, actions + tests, types); `src/lib/bs-date.ts`, `src/lib/nepal-time.ts` and `src/lib/editor-fields.ts`, with tests; `supabase/migrations/0002_content_limits.sql`.
- `src/lib/wedding-row.ts` + its test (BS date formatting); `supabase/tests/rls_check.sql` (6 rows, 41 in all); `scripts/boot-check.mjs` (3 rows); `src/app/dashboard/dashboard-view.tsx` (the Edit link).
- `src/templates/{sindoor,dabu}/*.tsx`: only the map-link line, as item 6 required. `actions.ts` imports `src/lib` by relative path, because vitest has no `@/` alias and adding a config file would be a change outside the brief.

**Noticed, not touched**
- The templates don't render event map links, the contact number, the info section's Nepali text, or travel, hotel, faq and gifts sections. The editor saves them and the data is there, but showing them needs template changes (Phase 2).
- `map_url` has no length limit, because the brief listed none. A very long `https://` link is only bounded by Postgres.
- The sample wedding `sujan-anjali` shows `८ फागुन २०८३` for 20 Feb 2027. I didn't check that pair against the converter.

**Concerns**
- The RLS proof ran on PGlite with a stub `auth` schema. Running it on Supabase (step 1) is the real proof.
- The member-only page load relies on the `wedding_members` inner join. If Supabase rejects the empty embed `!inner()`, the page will error instead of loading. Step 2.1 of the manual test catches it at once.
- Server Actions run one at a time per client in Next, so fast typing across many fields queues the saves. They still all go through.
