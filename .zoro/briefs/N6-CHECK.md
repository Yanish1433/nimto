# Check: task N6-CHECK, a fresh look at N6 (email magic-link sign-in, dashboard, claim a subdomain)

## What the task asked for
Read the brief: `C:/wedding/.zoro/briefs/N6.md` (spec, "Finished when", boundaries, "Never").

## What was changed
Read it yourself: `git diff main...zr/N6` in C:/wedding. Read the tests first. Author report: `C:/wedding/.zoro/reports/N6.md`. Schema and RLS it relies on: `supabase/migrations/0001_weddings.sql` (on main). Plan §4 M1, §7 Phase 1. Quality bar: `.zoro/crew.md`.

## Your job
Find what is wrong with this change. Assume the author was overconfident. This is the sign-in trust boundary. Do not praise and do not summarise.
Look hardest at:
- **Open redirect.** `safeNext` and every place a redirect target comes from user input (`next` on `/login`, `/auth/confirm`, `emailRedirectTo`). Any input that ends off-origin, including encoded forms (`%2F%2F`, `%5C`), `/./`, a leading tab or newline, or a Unicode slash.
- **Host header trust.** `emailRedirectTo` is built from "this host's origin" / `x-forwarded-proto`. Can a forged `Host` or `X-Forwarded-Host` make Supabase email a link to another domain? (Supabase's redirect allow-list limits this. Say what still gets through, given the settings the report tells the captain to set, such as `http://localhost:*/**`.)
- **Auth checks.** `getUser()` on the server before every privileged read or write. The Server Actions (`create_wedding`, sign out) can't be called signed out, or for someone else. The dashboard list can't show another user's wedding.
- **Middleware.** Wedding and invalid hosts truly never touch Supabase or set cookies. No change in routing behaviour. The relative-import change. A refresh failure (Supabase down) must not take down the landing page.
- **The narrow `setAll` catch**, which matches on error text. What happens when the text changes?
- **Confirm route.** Accepted `type` values, a missing or garbage `token_hash`/`code`, a replayed link, and errors leaking raw text.
- **Error wording.** 23514 assumed to mean "reserved". Is that sound given the CHECK constraints in the migration?
- **Caching.** Can a signed-in page or `Set-Cookie` response be cached by Cloudflare or Next and served to another user?
- **Boundaries.** Files changed outside the brief's list, and anything under "Never".

Before you report a fault, check it against the callers, guards and tests that reach the changed code, and drop it if they rule it out. Say when a fault was already on main and is not new. No concrete failing case, no finding: every fault names the input or situation that leads to the wrong result (from ponytail-review, MIT). Finding nothing is a valid answer: write that you found no fault and list what you checked. Do not invent one.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy. Never touch the live Supabase project.
- No lock slot: run nothing heavy (no install, build or server). You may run a single unit test file with the branch's `node_modules` in `~/.herdr/worktrees/wedding/zr-n6` if one quick run settles a question.
- Search only inside C:/wedding and that worktree. Never write the home folder path in your report.
- Limit: 20 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/N6-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.
