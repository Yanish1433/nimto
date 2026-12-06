# Brief: zr-N1, task N1 (Phase 0a: Next.js scaffold, subdomain middleware, tests, boot check)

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

## Context
- You're in a git work folder off local main. Quality bar: `.zoro/crew.md`. Product plan: `nimto-mvp-plan.md` (read sections 5 and 7, Phase 0).
- Nothing else is running in parallel.
- This machine has 7.6 GB RAM and little free memory. Run one heavy command at a time (install, build), and never two dev servers. Stop every server you start, using fresh ports in 4300–4399.
- Kill only the process ids you started, never by name.
- Leave no build output in the work folder at the end (`.next/` is gitignored, which is fine). Search only inside your work folder. Scratch files go in your temp folder.
- Never write the home folder path in a report or commit: write `~/...` or `%TEMP%/...`.
- Use full native paths (`C:/…` on Windows), never `/c/…`. Write files with your file tool.

## Craft rules (from ponytail, MIT)
- Make the smallest complete change. Reuse what exists, prefer the standard library, and never add a dependency for a few lines.
- Add no abstraction, option or config nobody asked for. Name what you skipped in one line.
- Never cut validation at trust boundaries (the Host header is untrusted input), error handling, security or accessibility.

## Definition of done
- The change plus pasted green outputs of lint, typecheck, test, build and the boot check.
- Never make a check pass by weakening it: no skipped or deleted test, no "ignore" comment, no empty catch.
- Commit with Conventional Commit messages. **No AI credit lines of any kind** (no co-author line, no session link, no "generated with").
- **Report first.** Limit: 45 min / 1M tokens. At the limit, commit, write what you know and stop.

## Rules
- Work ONLY in your work folder. No merge, push, remotes or deploy.
- Don't ask the captain. If you're blocked on a real decision, write BLOCKED: <decision, options, recommendation>.
- Write your STATUS (done | blocked | failed, what changed, how you verified it, what is left open) to `C:/wedding/.zoro/reports/N1.md` and print it.
- After STATUS, write four short lists, at most three points each ("none" is allowed): **Assumed**, **Changed** (file: what), **Noticed, not touched**, **Concerns**.
