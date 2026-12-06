# Check: task N5-CHECK, a fresh look at N5 (Supabase schema, row-level security, data layer)

## What the task asked for
Read the brief: `C:/wedding/.zoro/briefs/N5.md` (spec, "Finished when", boundaries, "Never").

## What was changed
Read it yourself: `git diff main...zr/N5` in C:/wedding (two commits). Read the SQL and the tests first. Author report: `C:/wedding/.zoro/reports/N5.md`. Plan: `nimto-mvp-plan.md` §5 and §7 Phase 1. Quality bar: `.zoro/crew.md`.

## Your job
Find what is wrong with this change. Assume the author was overconfident. This is the trust boundary of the product: one couple must never read or change another couple's data, and nobody may read a draft or the member list anonymously. Do not praise and do not summarise.
Look hardest at:
- `supabase/migrations/0001_weddings.sql`: every policy, grant and function. Any path for a signed-in non-member, or anon, to read, insert, update or delete a row they should not: through a policy gap, a missing `with check`, an insert into `events`/`sections`/`wedding_members` for a wedding they don't own, a `security definer` function callable with someone else's id, a missing `revoke ... from public`, a column grant gap (`is_paid`), the subdomain CHECK versus `isValidSlug` and the reserved list in `src/lib/host.ts`.
- Whether it runs on a real Supabase project as written: the default grants Supabase gives `anon`/`authenticated`, `auth.uid()`, functions in the `public` schema exposed through the API (PostgREST exposes every `public` function: is a helper like `is_wedding_member` callable by anyone and does it leak anything?).
- `supabase/tests/rls_check.sql`: does each check really test what its name says? Would it still pass if the policy were wrong? Does it truly leave nothing behind on Supabase (inserting into `auth.users` from the SQL editor)?
- Data layer: `getWeddingBySlug` makes no network call without env; errors handling; the mapper; that the secret key appears nowhere in the diff; the server client used only where cookies are writable.
- `scripts/deploy.mjs`: no hard-coded values, a clear failure when env is missing.

Before you report a fault, check it against the callers, guards and tests that reach the changed code, and drop it if they rule it out. Say when a fault was already on main and is not new. No concrete failing case, no finding: every fault names the input or situation that leads to the wrong result (from ponytail-review, MIT). Finding nothing is a valid answer: write that you found no fault and list what you checked. Do not invent one.

The author already named these concerns; judge whether each is a must-fix now or can wait: members can set template 'dabu' and status 'published' without paying; an owner can remove themselves and orphan a wedding; samples `ram-sita`/`sujan-anjali` can be claimed but are shadowed.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy. Never touch the live Supabase project.
- No lock slot: run nothing heavy (no install, build or server).
- Search only inside C:/wedding. Never write the home folder path.
- Limit: 20 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/N5-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.
