# Check: task N1-CHECK, a fresh look at N1 (Next.js scaffold, subdomain middleware, tests, boot check)

## What the task asked for
## Captain's intent
"my mate build this project": build Nimto from `nimto-mvp-plan.md`, starting with Phase 0 ("the subdomain trick works"). The domain, Supabase and Cloudflare accounts do not exist yet, so this phase runs on localhost only. Do not widen it.

## Spec
1. Create a Next.js app (latest stable, App Router, TypeScript strict, Tailwind CSS, ESLint, `src/` folder, npm) at the repository root. Keep `nimto-mvp-plan.md` and `.zoro/` untouched.
2. Write `src/lib/host.ts` with a pure function `parseHost(host: string, rootDomain: string)` that returns `{ kind: "app" }` for the root domain and `www.`, `{ kind: "wedding", slug }` for a one-level subdomain, and `{ kind: "invalid" }` otherwise. Root domain comes from `NEXT_PUBLIC_ROOT_DOMAIN`, default `localhost:3000`. Handle ports, uppercase and trailing dots. Valid slug: lowercase letters, digits and single hyphens, 3–40 chars, no leading or trailing hyphen. Reserve `www`, `app`, `api`, `admin`, `dashboard`, `mail`, `static`, `assets`, which go to `invalid`.
3. Write `src/middleware.ts` that uses `parseHost` to rewrite wedding hosts to `/w/[slug]` internally. Block direct access to `/w/...` on the root domain (404). The root domain serves the normal app routes.
4. Pages, placeholders only (styling is task N2): `src/app/page.tsx` shows "Nimto" (the landing placeholder). `src/app/w/[slug]/page.tsx` shows "Wedding: <slug>". Add a not-found page.
5. Add Vitest. Write unit tests for `parseHost` (at least 12 cases: root, www, valid slug, with port, uppercase, reserved, too short, double hyphen, two-level subdomain, other domain, empty, trailing dot).
6. Add `scripts/boot-check.mjs`. It runs `next start` on `process.env.PORT` (already built), waits for it to answer, then checks:
   - `Host: localhost:<PORT>` returns 200 containing "Nimto".
   - `Host: ram-sita.localhost:<PORT>` returns 200 containing "Wedding: ram-sita".
   - `Host: localhost:<PORT>` on `/w/ram-sita` returns 404.

   It always kills the server it started, by process id, and exits 0 or 1. For this check, set the root domain to `localhost:<PORT>` with an env var it passes to the server, or read the host's port in `parseHost`. Pick one and say which in the report.
7. `package.json` scripts: `dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `test` (`vitest run`). Add `.env.example` with `NEXT_PUBLIC_ROOT_DOMAIN=localhost:3000`. Add a short section to the existing `.gitignore` if the scaffold needs more entries. Keep the existing lines.

## Finished when
- `npm run lint`, `npm run typecheck`, `npm run test` (12+ passing) and `npm run build` are all green.
- `PORT=4310 node scripts/boot-check.mjs` passes after the build (on Windows use the env setting of your shell).
- Opening `http://ram-sita.localhost:3000` in dev shows "Wedding: ram-sita", and `http://localhost:3000` shows "Nimto".

## Boundaries
- Files you are expected to change: the Next.js scaffold files, `src/lib/host.ts`, `src/lib/host.test.ts`, `src/middleware.ts`, `src/app/**`, `scripts/boot-check.mjs`, `package.json`, `package-lock.json`, `.env.example`, `.gitignore` (append only), config files the scaffold makes. If you change anything else, add a line to your report saying why.
- Always: commit `package-lock.json`. Never: add Supabase, auth, a database, Cloudflare/OpenNext, i18n or design work. Those are later tasks.
- Not part of this task: styling, fonts, colours, templates (task N2).
- Never edit a protected file (listed in `.zoro/protected.txt`) or anything in `.zoro/guard/`.
- `create-next-app` refuses a non-empty folder. Scaffold into a temp folder and copy the files in, or create the files by hand.


## What was changed
Read it yourself: `git diff main...zr/N1` in C:/wedding. Read the tests in the diff first (`src/lib/host.test.ts`).

## Your job
Find what is wrong with this change. Assume the author was overconfident. Do not praise and do not summarise.
Look for:
- a point under "Finished when" that the change does not meet
- a change outside "Files you are expected to change", or anything under "Never"
- cases the code does not handle: empty, missing, very large, repeated, out of order, failure of a call
- a test that would still pass if the new code were wrong
- something the change breaks for code that calls it
- anything that only works because of an assumption nobody wrote down

Before you report a fault, check it against the callers, guards and tests that reach the changed code, and drop it
if they rule it out. Say when a fault was already on main and is not new. No concrete failing case, no finding: every fault names the input or situation that leads to the wrong result (from ponytail-review, MIT). Finding nothing is a valid answer:
write that you found no fault and list what you checked. Do not invent one.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy.
- No lock slot: run nothing heavy (no install, build or server). Little free memory on this machine.
- Search only inside C:/wedding. Never write the home folder path.
- Limit: 15 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/N1-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one
line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.

