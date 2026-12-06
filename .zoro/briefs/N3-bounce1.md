# N3, bounce 1: five corrections

A fresh review found these. Fix all of them, rerun lint, typecheck, test, build, the boot check and the committed `npm run preview` proof, commit (Conventional Commits, no AI credit), and rewrite your STATUS in `C:/wedding/.zoro/reports/N3.md` with the green outputs pasted and the corrected go-live steps. Your previous report is saved as `N3-round1.md`. Same boundaries and rules as the brief and change 1; you may add `scripts/deploy.mjs` and a local wrangler config.

1. **must-fix: step order takes the portfolio down.** Go-live step 4 (`npm run deploy`) attaches `*.yanish.com.np/*` before step 6 excludes `www`. In between, `www.yanish.com.np` reaches the Worker and returns 404. Put the `www.yanish.com.np/*` → Worker "None" route **before** the deploy step.
2. **must-fix: the build can inline the wrong domain.** Next loads `.env.local` ahead of `.env.production`, so a developer `.env.local` with `localhost:3000` (as `.env.example` advises) gets baked into the deploy and every live host 404s. It also leaves a `.env.production` that poisons later local builds and the boot check. Fix: no env file for production. Make `npm run deploy` set `NEXT_PUBLIC_ROOT_DOMAIN=yanish.com.np` and `NEXT_PUBLIC_APP_HOST=nimto.yanish.com.np` itself, for example a small `scripts/deploy.mjs` that runs the adapter build and deploy with those values in the child env (no new dependency, works on Windows). Keep the values in one place (the `wrangler.jsonc` vars, or the script, read by the other). Update `.env.example` and drop go-live step 2.
3. **should-fix: wrong dashboard path for the exclusion.** Workers & Pages › nimto › Domains & Routes can't add a route with Worker = None. Give only the zone path: yanish.com.np › Workers Routes › Add route, `www.yanish.com.np/*`, Worker "None".
4. **should-fix: committed `preview` can't reproduce your proof.** With `routes` in `wrangler.jsonc`, `wrangler dev` rewrites Host. Commit a routes-free local config (for example `wrangler.local.jsonc`, or a wrangler env without routes) and point `preview` at it, so `npm run preview` passes the three Host requests as committed. Paste that run.
5. **Step 5 says a `nimto` DNS record is needed.** The proxied wildcard `*` covers it. Mark it optional or drop it.

Optional, only if trivial: lowercase and strip a trailing dot from the root domain in `src/app/page.tsx`; remove the dead `if (h === root)` in `host.ts` or leave a comment saying it is documentation.

Limit: 30 min. Report first.
