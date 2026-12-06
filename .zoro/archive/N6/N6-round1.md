# N6 report: email magic-link sign-in, dashboard, claim a subdomain

## STATUS: done

Branch `zr/N6`. I fast-forwarded it to `zr/N5` (`dd4402f`) and added two commits on top:
- `09a4a85 feat(auth): email magic-link sign-in, dashboard and claim a subdomain`
- `3b42ccd test(auth): next sanitizer, error wording, middleware host isolation, boot checks`

### What I built
- **Docs I read first:**
  - `@supabase/ssr`: `README.md`, `docs/design.md`, and the type docs for `createServerClient` and `SetAllCookies`, including the Next middleware example and the no-store headers.
  - auth-js: the API docs for `signInWithOtp`, `verifyOtp` and `exchangeCodeForSession`.
  - Next 16 docs for middleware/proxy, `cookies`, mutating data (Server Actions, `useActionState`, `redirect`, `revalidatePath`), route handlers, and `connection`.
- **Middleware** (`src/middleware.ts` + `src/lib/supabase/middleware.ts`):
  - **App host:** after the existing `/w/...` 404 check, `refreshSession(request)` runs. It creates the client, calls `getClaims()`, and puts cookies on both the request and the response, plus the library's no-store headers. Without Supabase env it returns `NextResponse.next()` and does nothing else.
  - **Wedding and invalid hosts:** they follow exactly the code path they had before, and that path never reaches the Supabase code.
  - **Imports:** the host imports became relative (`./lib/host`), because vitest doesn't resolve `@/` and the test imports the middleware. Behaviour is unchanged.
- **The `setAll` gap** (`src/lib/supabase/server.ts`):
  - The docs pattern is a `try/catch` that ignores cookie writes from Server Components.
  - My version swallows only Next's read-only cookies error (`"Cookies can only be modified in a Server Action or Route Handler…"`) and rethrows every other error. So the catch isn't empty.
- **`/login`:**
  - An email field with a label, and a "Send me a sign-in link" button, through a Server Action (`signInWithOtp`).
  - `emailRedirectTo` is `<this host's origin>/auth/confirm?next=<safe next>`.
  - The page then shows "Check your email".
  - Errors in plain words:
    - a rate limit (429 or `*rate_limit*`) shows "Please wait a minute and try again"
    - a bad address shows "Check the email address and try again"
    - anything else shows "We couldn't send the link. Try again."
    - with no Supabase env it shows "Sign-in isn't set up yet."
  - The raw error text is never shown.
- **`/auth/confirm`** (route handler):
  - `token_hash` + `type` (only `email`, `magiclink` or `signup`) → `verifyOtp`.
  - Otherwise, `code` → `exchangeCodeForSession`. Supabase's default template with the PKCE flow sends this, so the default template works too.
  - On success it redirects to `safeNext(next)`. On any failure, or with no env, it redirects to `/login?error=link`, which shows "That link has expired or was already used. Send a new one."
- **`safeNext`** (`src/lib/safe-next.ts`) allows only a path that:
  - starts with a single `/`
  - has no backslash, whitespace or control characters (browsers turn `/\` and `/\t/` into `//`)
  - still resolves to the same origin, a second check
  
  Anything else goes to `/dashboard`.
- **`/dashboard`:**
  - `await connection()` means it is never prerendered.
  - No env means nobody can be signed in, so it redirects.
  - Otherwise it calls `getUser()` on the server. A signed-out visitor is redirected to `/login?next=/dashboard`.
  - **Weddings list:** it reads through `wedding_members`, with `weddings(subdomain, status)`, filtered to the user's own id. RLS still applies.
    - Why not plain `weddings`: published weddings are public, so "weddings I can read" would include other couples' published weddings.
  - **Claim form:** live `isValidSlug` feedback, then a Server Action that checks `getUser()` again and calls `rpc("create_wedding")`.
    - 23505 shows "That address is taken". This also covers the sample slugs.
    - 23514 shows "That address is reserved. Try another." The format is checked before the call, so a check violation after it can only be a reserved word.
    - An invalid subdomain shows the rule in plain words.
    - Anything else shows "Something went wrong, try again".
    - On success, `revalidatePath("/dashboard")` updates the list.
  - **Sign out:** a Server Action that calls `signOut()`, then `redirect("/")`.
- **Wedding subdomains:** `/login`, `/dashboard` and `/auth/confirm` return 404 there. The middleware rewrites them to `/w/<slug>/login` and so on, and no route exists there. The boot check proves it. `host.ts` is untouched.
- **Style:**
  - The landing page's Eczar and Anek fonts through `src/lib/brand-fonts.ts`, with the same `next/font` settings, so the same font files are used.
  - Brand colours: lokta background, sindoor buttons with white text, masi text.
  - Labels on every input, visible focus outlines, mobile-first.
  - Contrast pairs: white on sindoor, masi on lokta, pati on white.

### Signed-out `/dashboard` with no Supabase env: redirect, not 503
I chose the redirect. Without env nobody can be signed in, so it is the same signed-out path production takes and needs no second code path. `/login` then says "Sign-in isn't set up yet." if someone tries to send a link, so the reason is still visible.

### Gate (no Supabase env, no `.env*` besides `.env.example`)
```
== lint         > eslint                                        lint exit=0
== typecheck    ✓ Types generated successfully                  typecheck exit=0
== test         Test Files  8 passed (8)   Tests  101 passed (101)   test exit=0
== build
Route (app)
┌ ○ /
├ ○ /_not-found
├ ƒ /auth/confirm
├ ƒ /dashboard
├ ƒ /login
└ ƒ /w/[slug]
ƒ Proxy (Middleware)                                            build exit=0
== boot check (PORT=4363)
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
PASS  /login is 404 on a wedding subdomain (HTTP 404)
PASS  /dashboard is 404 on a wedding subdomain (HTTP 404)
PASS  /auth/confirm is 404 on a wedding subdomain (HTTP 404)
boot exit=0     (port 4363 free afterwards; .next deleted)
```
**New unit tests:**
- `safe-next.test.ts`:
  - good paths are kept
  - `//evil.com`, `https://evil.com`, `/\evil.com`, `/\t/evil.com`, `javascript:`, empty and missing all go to `/dashboard`
- `auth-messages.test.ts`: the RPC and sign-in error wording.
- `middleware.test.ts`:
  - `createServerClient` is mocked and `fetch` throws.
  - Wedding hosts (including `/login` and `/dashboard` on them) and four invalid hosts never call the factory.
  - **Positive control:** the app host calls it exactly once.
  - With no env, the app host doesn't call it.
  - Cookies and the no-store headers from a refresh reach the response.

**Mutation checks:** I put the refresh before the host check, and 9 isolation tests went red, plus the control. Removing both of `safeNext`'s `//` guards turns a test red. Both were restored, and git showed no diff.

### Screenshots (390 px)
- `%TEMP%/n6-login-390.png`
- `%TEMP%/n6-dashboard-signed-in-390.png`. This is the signed-in layout (`DashboardView`) with mock data (two weddings, draft and published), rendered by a throwaway `/preview-dashboard` route. I deleted that route before the final gate, and it was never committed.

How I took them: headless Edge has a minimum window width of about 500 px, so I loaded each page inside a 390 px wide iframe to get a true 390 px viewport. The grey band on the right is the outside of the frame. Signed out, `/dashboard` returns `307 → /login?next=/dashboard` (I checked it with an HTTP request).

### Captain's Supabase settings
1. **Authentication › URL Configuration**
   - **Site URL:** `https://nimto.yanish.com.np`
   - **Redirect URLs** (add both):
     - `https://nimto.yanish.com.np/**`
     - `http://localhost:*/**` (local dev on any port; the sign-in link comes back to `http://localhost:<port>/auth/confirm?next=…`)
   - Phone testing over Wi-Fi (`http://192.168.x.x:3000`) would also need that host added. Skip it unless you test that way.
2. **Email templates: you don't have to change them, but I recommend it.**
   - **With the default template:** the link sends a PKCE `code`, which `/auth/confirm` accepts. It only works when the link is opened in the same browser that asked for it. A phone's mail app often opens links in another browser, and then sign-in fails with "That link has expired…".
   - **With the `token_hash` template:** the link works on any device.
   - **Where:** Authentication › Emails › Templates. Set **Magic Link** to the text below. Set **Confirm signup** to the same link too, because a brand-new email may get that template on its first sign-in.
     ```html
     <h2>Sign in to Nimto</h2>
     <p><a href="{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=email">Sign in to Nimto</a></p>
     <p>If you didn't ask for this, you can ignore this email.</p>
     ```
   - `{{ .RedirectTo }}` is always `…/auth/confirm?next=…`, so `&` is correct. This relies on step 1: if the redirect URL isn't allowed, Supabase falls back to the Site URL and the link breaks.

### Manual test script (after the settings above and the N5 migration)
1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the shell, then run `npm run dev`. Use the shell, not a `.env` file holding a secret; these two values are public, so a throwaway `.env.local` is also fine.
2. Open `http://localhost:3000/dashboard`. It lands on `/login`.
3. Enter real email A, then "Send me a sign-in link". It shows "Check your email". Send it again at once: it shows "Please wait a minute and try again".
4. Open the link from the email. It lands on `/dashboard` with "Signed in as A" and "No wedding yet".
5. Type `Ram Sita`: the hint is red with the rule and the button is disabled. Type `a-test-wedding`: the hint is green. Press "Claim this address": it appears in the list as Draft.
6. Claim `ram-sita`: it shows "That address is taken". Claim `admin`: it shows "That address is reserved. Try another."
7. Press "Sign out". It lands on `/`. Open `/dashboard`: it redirects to `/login`.
8. Sign in as email B, the same way. The list says "No wedding yet", and `a-test-wedding` isn't listed. Claim `a-test-wedding`: it shows "That address is taken".
9. Optional: tamper with `next` by opening `/auth/confirm?next=//evil.com&code=x`. It lands on `/login?error=link`, never on evil.com.

### Left open
- Not done, as the brief says: Google sign-in, the editor and payment.
- Skipped, as nobody asked for them: a signed-in user who opens `/login` isn't sent on to `/dashboard`; a resend button and countdown; a per-user wedding cap.

**Assumed**
- `type=email` in the template is right for both the Magic Link and Confirm signup templates. auth-js calls `signup` and `magiclink` deprecated in favour of `email`, and `/auth/confirm` accepts all three.
- `x-forwarded-proto` is set by Cloudflare in production. Without it, production uses `https` and `next dev` uses `http`.
- A 23514 from `create_wedding` after the client-side format check means a reserved word.

**Changed**
- `src/middleware.ts`: refresh on the app host only. The imports became relative so vitest can load the file.
- `src/lib/supabase/{middleware.ts (new), server.ts}`: session refresh, and the narrow `setAll` catch.
- New: `src/app/{login,auth/confirm,dashboard}/**`, `src/lib/{safe-next,auth-messages,brand-fonts}.ts` with tests, and `scripts/boot-check.mjs` (+7 checks, `location` and set-cookie asserts).

**Noticed, not touched**
- Next 16 warns at build that `middleware.ts` is deprecated in favour of `proxy.ts`. I kept it, as the brief says, because of OpenNext.
- `src/app/page.tsx` still declares its own copy of the fonts. It could import `brand-fonts.ts`, but that file is outside my file list.
- In the narrow catch, `isReadonlyCookiesError` matches Next's error message text, because the class isn't exported. A Next upgrade that rewords it would make page renders throw on token refresh, which is loud, not silent.

**Concerns**
- The real sign-in flow (email delivery, `verifyOtp`, RLS on the list) can't be proved without the live project. The manual script above is that proof.
- The `{{ .RedirectTo }}` template depends on the redirect allow-list being right. If a redirect URL is missing, the emailed link is broken rather than falling back cleanly.
- The middleware calls `getClaims()` on every app-host page, including the landing page. With no session cookie it returns without a network call; with one, it may refresh.
