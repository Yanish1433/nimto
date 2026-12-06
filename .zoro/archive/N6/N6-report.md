# N6 report, bounce 1: open redirect closed, email link hardened

## STATUS: done

Branch `zr/N6`, two new commits on top of round 1 (`09a4a85`, `3b42ccd`):
- `941e8f6 fix(auth): close open redirect through dot segments in next`
- `6eb5d4f fix(auth): session refresh never fails a page; tie read-only cookies check to Next`

### 1. Open redirect through dot segments (must-fix): fixed
`src/lib/safe-next.ts` now checks twice.
- **On the raw input**, as before: a single leading `/`, no `//`, no backslash, whitespace or control characters. New:
  - any `%2e` in any case is rejected
  - any `.` or `..` path segment (before `?` or `#`) is rejected
- **On the value it returns** (new): the parsed URL must still be same-origin, its pathname must not start with `//`, and the result must contain no backslash.

**Tests:** these now go to `/dashboard`:
- the six from the brief: `/.//evil.com`, `/..//evil.com`, `/a/..//evil.com`, `/%2e//evil.com`, `/x/%2e%2e//evil.com`, `/%2E%2E//evil.com`
- three harmless dot paths: `/./dashboard`, `/dashboard/..`, `/a/../dashboard?x=1`

Dots that aren't segments stay allowed: `/file.v2` and `/dashboard?from=a.b` are kept.

**Boot check:** new row `/auth/confirm?next=/.//evil.com&code=x`. It must redirect with a 307, the Location must stay on the requested host with no leading `//`, and it must go to `/login?error=link`.

**Limit of that row:** with no Supabase env, the route goes to `/login?error=link` before it ever uses `next`. So the row proves the route never leaves the site in this setup, and the unit tests are what prove the sanitizer.

**Mutation checks** (all restored afterwards; `git diff` of `safe-next.ts` showed only the fix):
```
== A: post-parse check removed                      Tests  30 passed (30)
== B: dot-segment/%2e pre-check removed (post-parse check alone)
     × sends "/dashboard/.." to /dashboard
     × sends "/a/../dashboard?x=1" to /dashboard
      Tests  2 failed | 28 passed (30)
== C: both removed (the round-1 code)
     × "/.//evil.com"  × "/..//evil.com"  × "/a/..//evil.com"  × "/%2e//evil.com"
     × "/x/%2e%2e//evil.com"  × "/%2E%2E//evil.com"  × "/dashboard/.."  × "/a/../dashboard?x=1"
      Tests  8 failed | 22 passed (30)
```
**What this shows:**
- **A:** removing only the post-parse check turns nothing red, because the new pre-check already rejects every dot-segment input.
- **B:** the post-parse check alone still blocks all six attack inputs. The only red tests are two harmless dot paths, where the pre-check is stricter.

So each layer stops the attack on its own, and removing both brings back all six (C). I didn't add a test that only the post-parse check can catch: I found no input that passes the pre-checks but parses to `//`.

### 2. The read-only cookies check, tied to Next (should-fix)
- **The class is exported at runtime but not in Next's types.** `ReadonlyRequestCookiesError` is exported by `next/dist/server/web/spec-extension/adapters/request-cookies.js`, but its `.d.ts` doesn't declare it: TypeScript gave `TS2724 … has no exported member named 'ReadonlyRequestCookiesError'`.
- **`instanceof` wouldn't work during real page renders.** They run Next's pre-bundled `compiled/next-server/app-page(-turbo).runtime.prod.js`, and each of those carries its own copy of the class and its message, which grep confirms. An object thrown from that copy fails `instanceof` against the `dist` export.
- **So I kept the text match**, now as the exported constant `READONLY_COOKIES_MESSAGE`. The comment now says the class is exported and explains why `instanceof` isn't used.
- **New `src/lib/supabase/server.test.ts`** (it loads the class with `require` because of the types gap):
  - The real `ReadonlyRequestCookiesError` is matched.
  - Both production runtimes (`app-page.runtime.prod.js`, `app-page-turbo.runtime.prod.js`) contain the exact message.
  - Other errors, and a bare string, don't match.
  - Using `createSupabaseServerClient`, `setAll` drops a write that throws the real class and rethrows any other error.
- **Mutation:** I changed the message constant, and 4 tests went red (the real class, both runtimes, and drop-on-render). Then I restored it.

### 3. The middleware never fails a page
- `refreshSession` wraps the client creation and `getClaims()` in a `try`. On any throw, the catch returns a plain `NextResponse.next()`. The page still checks the user itself.
- **Tests:** `getClaims` throws, `getClaims` rejects, and creating the client throws. Each still gets a 200 pass-through response.
- **Mutation:** I removed the `try`, and those 3 tests went red. Then I restored it.

### 4. Reserved words in the claim form
`RESERVED` in `src/lib/host.ts` isn't exported, and that file is off-limits. So the "That address is reserved. Try another." message comes only from the server's answer (23514), as it already did. The live hint only checks the format.

### 5. Captain's Supabase settings (corrected)
1. **Authentication › URL Configuration**
   - **Site URL:** `https://nimto.yanish.com.np`
   - **Redirect URLs:** exact origins only, never a `*` in the host or port:
     - `https://nimto.yanish.com.np/**`
     - `http://localhost:3000/**`
2. **Email templates (recommended):** Authentication › Emails › Templates. Set both **Magic Link** and **Confirm signup** (a brand-new email may get that one on its first sign-in) to this text. The link is built on the Site URL, so a token can only ever go to the real site:
   ```html
   <h2>Sign in to Nimto</h2>
   <p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard">Sign in to Nimto</a></p>
   <p>If you didn't ask for this, you can ignore this email.</p>
   ```
   - **Local dev links land on production with this template.** A link requested from `localhost` signs you in on `https://nimto.yanish.com.np`, not locally. For local testing, either:
     - (a) keep the default template, whose PKCE `code` link returns to `emailRedirectTo` (`http://localhost:3000/auth/confirm?next=…`). It only works in the browser that asked for the link. Or:
     - (b) temporarily set the Site URL to `http://localhost:3000`, and set it back afterwards.
   - **Code check:** with this template, `next` doesn't travel through `emailRedirectTo`; it is fixed in the link as `/dashboard`. `/auth/confirm` reads `token_hash` and `type=email`, so it calls `verifyOtp` (`email` is in the allowed types). It then sends you to `safeNext("/dashboard")`, which is `/dashboard`. If `next` were missing it would still go to `/dashboard`. No code change was needed.

### Gate (no Supabase env, no `.env*` besides `.env.example`)
```
== lint        > eslint                                          lint exit=0
== typecheck   ✓ Types generated successfully                    typecheck exit=0
== test        Test Files  9 passed (9)   Tests  121 passed (121)    test exit=0
== build
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /auth/confirm
├ ƒ /dashboard
├ ƒ /login
└ ƒ /w/[slug]
ƒ Proxy (Middleware)                                             build exit=0
== boot (PORT=4364)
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
boot exit=0     (port 4364 free afterwards; .next deleted)
```
The first gate run this round failed at typecheck (and so at build and boot) on the TS2724 above. The fix was in the test file only, and the second run is the one pasted.

### Manual test script (unchanged from round 1, except the setup)
1. **Setup:** with the recommended template, links go to production. To test locally, use option (a) or (b) from section 5.2.
2. Open `/dashboard` → you land on `/login`.
3. Send a link to email A → "Check your email". Send again at once → "Please wait a minute and try again".
4. Open the link → `/dashboard` → "No wedding yet".
5. Type `Ram Sita` → the rule shows in red and the button is disabled. Claim `a-test-wedding` → it is listed as Draft. Claim `ram-sita` → "That address is taken". Claim `admin` → "That address is reserved. Try another."
6. Sign out → you land on `/`, and `/dashboard` redirects to `/login`.
7. Sign in as email B → `a-test-wedding` must not be listed. Claiming it → "That address is taken".

**Assumed**
- Rejecting every `.` or `..` segment and every `%2e` costs nothing, because no page or `next` value here needs them.
- The two `compiled/next-server/app-page*.runtime.prod.js` files are the runtimes `next build` uses for this project. This build uses Turbopack, so the turbo one applies; the Webpack runtime is checked too.

**Changed**
- `src/lib/safe-next.ts` + test: the dot-segment and `%2e` rejection, and the post-parse checks. `scripts/boot-check.mjs`: the dot-segment row and a `sameOrigin` assert.
- `src/lib/supabase/server.ts` + new `server.test.ts`: the exported message constant, the corrected comment, and the tests against the real class and runtimes.
- `src/lib/supabase/middleware.ts` + `src/lib/middleware.test.ts`: the fallback on throw, and 3 tests for it.

**Noticed, not touched**
- `host.ts` doesn't export `RESERVED`, so the client can't flag reserved words before the claim is sent (item 4).
- Next's `request-cookies.d.ts` doesn't declare `ReadonlyRequestCookiesError`, although its JS exports it.

**Concerns**
- With the recommended Site URL template, every emailed link goes to production. Local testing needs option (a) or (b), or it will sign testers into production.
- The no-env boot row for dot-segment `next` can't exercise the sanitizer (see section 1). The real-path proof is the unit tests plus the manual script.
REBASED on main 09fdfb9, tests 121 passed
