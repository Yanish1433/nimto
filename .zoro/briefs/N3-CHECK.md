# Check: task N3-CHECK, a fresh look at N3 (Cloudflare Workers readiness, host layout)

## What the task asked for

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


### N3, change 1: host layout (the captain decided, 2026-12-06)

The captain's portfolio lives at `yanish.com.np` and `www.yanish.com.np`, and the domain's DNS is already on Cloudflare. The captain chose this layout:

```
yanish.com.np            → portfolio (NOT served by our Worker)
www.yanish.com.np        → portfolio (NOT served by our Worker)
nimto.yanish.com.np      → Nimto app (landing now, editor later)
<slug>.yanish.com.np     → a wedding (or 404)
```

This replaces spec 2's routes and the earlier "leave routes out" note. It also lifts the ban on changing `src/lib/host.ts` and its tests, for this change only.

1. **Two settings.** `NEXT_PUBLIC_ROOT_DOMAIN` is the domain weddings hang off (`yanish.com.np`). A new `NEXT_PUBLIC_APP_HOST` is the host that serves the app (`nimto.yanish.com.np`); when it is unset it defaults to the root domain, so localhost and the boot check keep working unchanged.
2. **`parseHost`.** The host equals the app host → `app`. The bare root domain, when it is not the app host → `invalid` (the portfolio is never ours). A one-level subdomain of the root, valid slug, not reserved → `wedding`. Add `nimto` to the reserved list (a wedding called `nimto` must never exist). Keep every existing test passing and add cases for the new layout (app host, bare root when it differs from the app host, `www`, `nimto` as a slug, a wedding slug, with ports). Keep `parseHost` pure: pass the app host in as an argument, don't read env inside it.
3. **`wrangler.jsonc`.** Routes `nimto.yanish.com.np/*` and `*.yanish.com.np/*` (zone `yanish.com.np`), vars for both settings. In the report, warn that `*.yanish.com.np/*` also matches `www`: the captain must add Worker-route exclusions in the dashboard for `www` and every other subdomain the portfolio already uses (more specific routes set to "None"), or the portfolio breaks. Note too that a wildcard DNS record `*` (proxied) is needed, and that explicit records such as `www` keep their own targets.
4. **Landing link.** The sample link is `<protocol>://ram-sita.<root domain>` (http on localhost roots, https otherwise).
5. Update the go-live steps in your report for this layout. The step "change nameservers" is not needed: DNS is already on Cloudflare.

Run the gate steps and the local preview again after this change, and paste them.

Captain also confirmed (2026-12-06): the portfolio uses no subdomain besides www.

## What was changed
Read it yourself: `git diff main...zr/N3` in C:/wedding (skip the bulk of package-lock.json; check only that the new packages are the two named and versions are sane). Read the tests in the diff first. The author's report: `C:/wedding/.zoro/reports/N3.md`, including the go-live steps for the captain. Check those steps too: a wrong step could take the captain's live portfolio at yanish.com.np down.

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

Also judge security at the Host-header trust boundary and the safety of the portfolio: quote the line you judge by.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy.
- No lock slot: run nothing heavy (no install, build or server).
- Search only inside C:/wedding. Never write the home folder path.
- Limit: 15 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/N3-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one
line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.

