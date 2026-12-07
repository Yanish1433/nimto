# Check: task D1-CHECK, a fresh look at D1 (marketing site: landing, templates, about, contact, shared components)

## What the task asked for
Read the brief: `C:/wedding/.zoro/briefs/D1.md` (spec, "Finished when", boundaries, "Never"), plus its changes `D1-change1.md`, `D1-change2.md`, `D1-change3.md` in the same folder.

## What was changed
Read it yourself: `git diff main...zr/D1` in C:/wedding. Read the tests first. Plan §6.1 and §6.5 (`nimto-mvp-plan.md`). Pay attention to: claims on the page that the product does not do yet or invented facts (the brief forbids invented numbers, people, prices), wedding-host 404s for the new routes, the host/URL helpers in `src/lib/site.ts`, accessibility of the menu, RSVP preview and sample switcher, and anything that leaks onto wedding pages or the dashboard. Quality bar: `.zoro/crew.md`.

## Your job
Find what is wrong with this change. Assume the author was overconfident. The Server Actions and the DB CHECKs are the trust boundary. Do not praise and do not summarise.
Look hardest at:
- **Server Actions.** Every action calls `getUser()` and writes through the signed-in client. Can any action write a column outside the allow-list (`is_paid`, `status`, `template`, `subdomain`, `id`, `wedding_id`, section `type`), through a crafted field name, an object spread, or a move/reorder that touches another wedding's rows? A published wedding is readable by anyone: can a non-member read its ids and then update, delete or reorder its events or sections? Is the "exactly one row" check sound under RLS?
- **Editor page load.** The `wedding_members!inner()` empty-embed filter: does a non-member of a published wedding get a 404, or the data? What happens if PostgREST rejects the empty embed?
- **map_url / XSS.** `^https://` in 0002 and in the actions. Case tricks (`HTTPS://`, leading spaces, `https:javascript`), and the template change `mapUrl.startsWith("https://")`. Is any other user-written link rendered on a guest or editor page unchecked?
- **0002_content_limits.sql.** Will it apply cleanly to the live DB where 0001 already ran and the sample/seed data might violate a limit? Do lengths match the actions (code points vs `char_length`)? Is the RLS proof sound, with a positive control?
- **BS ↔ AD converter.** The two captain fixtures, off-by-one at year and month edges, range errors. The server computing `date_bs` from AD only.
- **Nepal time.** `datetime-local` to `timestamptz` and back with +05:45; any place it uses the server's local time zone instead.
- **Autosave.** Typed text lost on a failed save, a stale response overwriting newer text, retries that loop forever or hammer the server.
- **Mapper.** Fields the editor writes that the guest page drops or mangles (`formatDateBs`).
- **Boundaries.** Files changed outside the brief's list, and anything under "Never" (`host.ts`, `middleware.ts`, `0001`, template look, dependencies, `.env`).

Before you report a fault, check it against the callers, guards and tests that reach the changed code, and drop it if they rule it out. Say when a fault was already on main and is not new. No concrete failing case, no finding: every fault names the input or situation that leads to the wrong result (from ponytail-review, MIT). Finding nothing is a valid answer: write that you found no fault and list what you checked. Do not invent one.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy. Never touch the live Supabase project.
- No lock slot: run nothing heavy (no install, build or server). You may run a single unit test file with the branch's `node_modules` in `~/.herdr/worktrees/wedding/zr-d1` if one quick run settles a question.
- Search only inside C:/wedding and that worktree. Never write the home folder path in your report.
- Limit: 25 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/D1-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.
