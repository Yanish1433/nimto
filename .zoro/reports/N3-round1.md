# N3 report: Cloudflare Workers readiness (with change 1: host layout)

STATUS: done (nothing deployed, no Cloudflare login, no DNS touched). Commit `3e31693` on `zr/N3`.

## What changed
- `@opennextjs/cloudflare` 1.20.20 and `wrangler` 4.171 added as dev dependencies. The adapter supports this Next.js (peer range `>=16.4.5`, we have 16.5.0).
- `open-next.config.ts`: default config, no R2 cache (no ISR yet).
- `wrangler.jsonc`: worker `nimto`, flags `nodejs_compat` + `global_fetch_strictly_public`, date `2026-12-01`, routes `nimto.yanish.com.np/*` and `*.yanish.com.np/*` (zone `yanish.com.np`), vars `NEXT_PUBLIC_ROOT_DOMAIN=yanish.com.np` and `NEXT_PUBLIC_APP_HOST=nimto.yanish.com.np`. No account id, no secrets.
- `package.json`: `preview` and `deploy` scripts (adapter build, then preview / deploy). `deploy` was never run.
- `src/lib/host.ts`: `parseHost(host, rootDomain, allowIp = false, appHost = rootDomain)`. App host is `app`. Bare root, when it differs from the app host, is `invalid`. `www.<root>` stays `app` only when app host equals root (old behaviour), otherwise `invalid`. `nimto` is reserved. Still pure.
- `src/middleware.ts`: reads `NEXT_PUBLIC_APP_HOST` (falls back to the root domain) and passes it in.
- `src/app/page.tsx`: sample link is `<http|https>://ram-sita.<root domain>`, built at module level, no `headers()`. `/` is static again.
- `.env.example`, `.gitignore` (`.dev.vars*` appended).

## Middleware / proxy.ts decision
Kept `src/middleware.ts` (not renamed). In Next 16, `proxy.ts` runs on the Node.js runtime, and the adapter supports that only as experimental: source `node_modules/@opennextjs/cloudflare/dist/cli/build/build.js` logs "Node.js middleware support is experimental in cloudflare, and not officially maintained by OpenNext maintainers. Use at your own risk." The build already labels our middleware "Proxy (Middleware)" and the adapter bundled and ran it fine, so this is the same path either way. I kept the filename to avoid a rename onto an unsupported path. Your call whether to rename later.

## Verification (all green, run after the last code change)
- lint: clean. typecheck: `Types generated successfully`, no tsc errors.
- test: `Test Files 2 passed (2)`, `Tests 28 passed (28)` (was 22; 6 new cases for the app-host layout, plus `nimto` added to the reserved list test).
- `npm run build`: `/` is `○ (Static)`, `/_not-found` static, `/w/[slug]` dynamic.
- boot check (PORT 4310): 6/6 PASS (root 200, wedding 200, unknown slug 404, reserved 404, two-level 404, `/w/...` blocked 404).
- Adapter build: `OpenNext build complete.`, worker saved to `.open-next/worker.js`.
- Local Workers preview (workerd runs fine on this machine), port 4350, root domain `localhost:4350`:

Default mode (app host = root):
```
localhost:4350          -> 200 Nimto
ram-sita.localhost:4350 -> 200 "RSVP opens soon"
admin.localhost:4350    -> 404
```
Captain's layout (app host `nimto.localhost:4350`):
```
nimto.localhost:4350    -> 200 Nimto
localhost:4350          -> 404   (the portfolio is never ours)
www.localhost:4350      -> 404
ram-sita.localhost:4350 -> 200 "RSVP opens soon"
admin.localhost:4350    -> 404
```
How the local root domain was set: shell env `NEXT_PUBLIC_ROOT_DOMAIN=localhost:4350` (and `NEXT_PUBLIC_APP_HOST` in the second run) for the adapter build, plus a temporary `.dev.vars` with the same values so the runtime matches. Both temp files, and a routes-free copy of `wrangler.jsonc`, were deleted afterwards.

Preview gotcha (cost me time): with `routes` in the config, `wrangler dev` rewrites the Host header to the first route's host, so every local request looks like `nimto.yanish.com.np`. For the local proof I used a temporary copy of the config without `routes` (`preview -c wrangler.local.jsonc`). This does not affect production. If you want a permanent local preview, that copy is the way, but I did not add it (not asked).

## Go-live steps for the captain (in order)
DNS is already on Cloudflare, so no nameserver change.
1. Be logged in to the Cloudflare account that owns the `yanish.com.np` zone (dash.cloudflare.com).
2. Create `.env.production` in the project (never committed) with two lines: `NEXT_PUBLIC_ROOT_DOMAIN=yanish.com.np` and `NEXT_PUBLIC_APP_HOST=nimto.yanish.com.np`. Without it the build inlines the wrong domain.
3. Run `npx wrangler login` and approve the browser prompt.
4. Run `npm run deploy` (adapter build, then deploy; creates the Worker `nimto` and attaches the two routes).
5. Dashboard, `yanish.com.np`, DNS, Records: add `CNAME` named `*` (wildcard), proxied (orange cloud), target any proxied host such as `yanish.com.np`. Also needed: a proxied record named `nimto` (explicit records keep their own targets and are not overridden by the wildcard). Unsure: whether a proxied placeholder `A 192.0.2.1` is cleaner than a CNAME to the apex; either is a common pattern for Worker-only hosts.
6. Dashboard, Workers & Pages, `nimto`, Settings, Domains & Routes (or the zone's Workers Routes): add route `www.yanish.com.np/*` with Worker = None. This is required: `*.yanish.com.np/*` also matches `www` and would break the portfolio. The captain confirmed `www` is the only portfolio subdomain.
7. Check `https://nimto.yanish.com.np` (landing), `https://ram-sita.yanish.com.np` (sample wedding), `https://admin.yanish.com.np` (404), and that `https://yanish.com.np` and `https://www.yanish.com.np` still show the portfolio.
Unsure: SSL. Universal SSL covers `*.yanish.com.np` (one level), which is all we use. A two-level host would not be covered, and is rejected by the app anyway.

## Assumed
- The portfolio's apex `yanish.com.np` record is a normal proxied record and nothing else uses a subdomain.
- Compatibility date `2026-12-01` is accepted by the installed workerd (preview ran, so yes).
- `nimto.yanish.com.np` needs its own DNS record (see step 5), as the route alone does not create DNS.

## Changed (files)
- `package.json`, `package-lock.json`: two dev deps, two scripts. The lockfile diff is large because the committed lockfile was stale (named `app`, old tree) and npm rewrote it for the full install.
- `wrangler.jsonc`, `open-next.config.ts`: new.
- `src/lib/host.ts`, `src/lib/host.test.ts`: allowed by change 1 (app host, `nimto` reserved).
- `src/middleware.ts`, `src/app/page.tsx`, `.env.example`, `.gitignore`: as above.

## Noticed, not touched
- `npm audit` reports 4 moderate vulnerabilities in the tree after install; not investigated.
- The adapter warns it is "not fully compatible with Windows" (WSL recommended); the build and preview worked anyway, but the real deploy is safest from a clean machine or CI.
- `next build` prints a deprecation notice that `middleware` is now `proxy` (see decision above).

## Concerns
- Skipped on purpose: R2 incremental cache, image binding, service binding (not needed yet).
- Early local previews gave misleading results because earlier wrangler processes had been left running on port 4350. I stopped them by their own process ids; the port is clean now and no build output remains in the work folder.
- The `www` exclusion in step 6 is a manual dashboard step; if it is forgotten, the portfolio's `www` is served by our Worker and returns 404.
