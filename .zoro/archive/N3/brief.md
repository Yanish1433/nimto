# Brief: zr-N3, task N3 (Phase 0c: get the app ready for Cloudflare Workers on yanish.com.np)

## Captain's intent
"we'll be using cloudflare for all the process … yanish.com.np use this as domain … use my domain for now" (2026-12-06). Finish Phase 0 of `nimto-mvp-plan.md`: the app must build and run on Cloudflare Workers with the OpenNext adapter (plan §5, Option A), serving `yanish.com.np` and every `<slug>.yanish.com.np`. **You prepare and prove it locally. You never deploy, log in to Cloudflare, or touch DNS**: the captain does that with me afterwards.

## Spec
1. Add `@opennextjs/cloudflare` and `wrangler` as dev dependencies (the brief allows these two; nothing else). Follow the adapter's current docs for this Next.js version; read `node_modules/next/dist/docs/` and the adapter's README in `node_modules` before writing code. If the adapter does not support this Next.js version, stop and write BLOCKED with the newest working version pair.
2. Add the adapter's config (`open-next.config.ts`) and `wrangler.jsonc`:
   - Worker name `nimto`, `compatibility_flags` the adapter requires, a recent `compatibility_date`.
   - `routes` for `yanish.com.np/*` and `*.yanish.com.np/*` (zone `yanish.com.np`), and `vars.NEXT_PUBLIC_ROOT_DOMAIN = "yanish.com.np"`. Note: `NEXT_PUBLIC_` values are inlined at build time, so also make sure the build reads the root domain (document how in `.env.example`).
   - No account id, no secrets in the file.
3. `package.json` scripts: `preview` (adapter build + local Workers runtime) and `deploy` (adapter build + deploy). Do not run `deploy`.
4. **Middleware.** Next.js now names it `proxy.ts`. Check whether the OpenNext Cloudflare adapter supports `proxy.ts` on this version. If yes, rename and keep the same logic; if not, keep `src/middleware.ts` and say so in the report with the source. Either way `src/lib/host.ts` logic is unchanged.
5. **Landing link.** `src/app/page.tsx` builds the sample link from the request `Host`, which makes `/` dynamic and breaks on IP hosts. Build it from `process.env.NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN` (same source as the middleware), using `http` for localhost roots and `https` otherwise. The build must show `/` as static again.
6. Add `.open-next/`, `.wrangler/` and `.dev.vars` handling: they are already in `.gitignore`; add `.dev.vars` there if missing. Add `.dev.vars.example` only if the adapter needs one.
7. **Local proof.** Run `preview` on a port in 4300–4399 and request, with Host headers: `localhost:<port>` → 200 with "Nimto"; `ram-sita.localhost:<port>` → 200 with "RSVP opens soon"; `admin.localhost:<port>` → 404. For this local run the root domain must be `localhost:<port>`; pick the simplest way and say which. Paste the results. If `workerd` cannot run on this machine, say so with the error and do the rest.

## Finished when
- lint, typecheck, test, `npm run build` and `node scripts/boot-check.mjs` (PORT 43xx) are green, with outputs pasted.
- The adapter build succeeds and the local Workers preview passes the three requests above, pasted.
- The report lists, in order, the exact steps the captain must do to go live (Cloudflare account, adding the zone `yanish.com.np` and changing nameservers at the `.np` registrar, the wildcard DNS record, `wrangler login`, `npm run deploy`), each one line, with the dashboard path where it applies. Mark anything you are unsure of.

## Boundaries
- Files you're expected to change: `package.json`, `package-lock.json`, `wrangler.jsonc`, `open-next.config.ts`, `.env.example`, `.gitignore` (append only), `src/middleware.ts` (rename only, per spec 4), `src/app/page.tsx`, `next.config.*` (only if the adapter requires it), `tsconfig.json` (only if required). A change anywhere else needs a line in your report saying why.
- Never: deploy, log in to Cloudflare or Supabase, add Supabase code, add any other dependency, change `src/lib/host.ts` logic or the templates.
- Never edit a protected file (listed in `.zoro/protected.txt`) or anything in `.zoro/guard/`.

## Context
- You're in a git work folder off local main, which has N1 (subdomain routing, boot check) and N2 (brand, landing, Sindoor template). Quality bar: `.zoro/crew.md`. Plan: `nimto-mvp-plan.md` §5 and §7 Phase 0.
- Nothing else is running in parallel.
- This machine has 7.6 GB RAM and little free memory. Run one heavy command at a time, never two servers. Use ports 4300–4399 and stop every server you start by its process id.
- Leave no build output in the work folder (`.next`, `.open-next`, `.wrangler`). Search only inside your work folder. Scratch files go in your temp folder.
- Never write the home folder path in a report or commit: write `~/...` or `%TEMP%/...`.
- Use full native paths (`C:/…`), never `/c/…`. Write files with your file tool.

## Craft rules (from ponytail, MIT)
- Make the smallest complete change. Reuse what exists, and never add a dependency beyond the two named.
- Add no abstraction, option or config nobody asked for. Name what you skipped in one line.
- Never cut validation at trust boundaries (the Host header), error handling or security.

## Definition of done
- The change, plus pasted green outputs and the local preview results, plus the captain's go-live steps.
- Never make a check pass by weakening it: no skipped or deleted test, no "ignore" comment, no empty catch.
- Commit with Conventional Commit messages, including `package-lock.json`. **No AI credit lines of any kind.**
- **Report first.** Limit: 45 min / 1M tokens. At the limit, commit, write what you know and stop.

## Rules
- Work ONLY in your work folder. No merge, push, remotes or deploy.
- Don't ask the captain. If you're blocked on a real decision, write BLOCKED: <decision, options, recommendation>.
- Write your STATUS (done | blocked | failed, what changed, how you verified it, what is left open) to `C:/wedding/.zoro/reports/N3.md` and print it.
- After STATUS, write four short lists, at most three points each ("none" is allowed): **Assumed**, **Changed** (file: what), **Noticed, not touched**, **Concerns**.
