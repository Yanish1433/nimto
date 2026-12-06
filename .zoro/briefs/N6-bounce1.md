# N6, bounce 1: close the open redirect, harden the email link

A fresh review found an open redirect. Fix everything below, then rerun lint, typecheck, test, build and the boot check, and paste the outputs. Commit with Conventional Commits and no AI credit. Rewrite your STATUS in `C:/wedding/.zoro/reports/N6.md`. Your previous report is saved as `N6-round1.md`. The same rules as the brief apply.

1. **must-fix: open redirect through dot segments** (`src/lib/safe-next.ts`). The `//` and backslash checks run on the raw input, but you return the parsed `url.pathname`, and parsing removes dot segments. So `/.//evil.com`, `/..//evil.com`, `/a/..//evil.com`, `/%2e//evil.com` and `/x/%2e%2e//evil.com` all come out as `//evil.com`, and the confirm route then redirects to `https://evil.com/`. The reviewer reproduced it on your branch.
   - **Fix:** validate the value you return. After parsing, reject when the pathname starts with `//` or contains a backslash, and keep the same-origin check. Also reject any input that has a `.` or `..` path segment, or `%2e` in any case.
   - **Tests:** add all five inputs to `safe-next.test.ts`, plus `/%2E%2E//evil.com`.
   - **Boot check:** add a row: `/auth/confirm?next=/.//evil.com&code=x` must not redirect off-origin.
   - **Mutation check:** remove the post-parse check and show which tests go red.
2. **should-fix: the cookies-error check has no test tied to Next** (`src/lib/supabase/server.ts`). `ReadonlyRequestCookiesError` is exported from `next/dist/server/web/spec-extension/adapters/request-cookies`. Use `instanceof` with it, if the import works at runtime on both Node and the Workers build. If it doesn't, keep the text match and add a unit test that constructs the real class and asserts it is caught, so a Next upgrade turns the gate red. Correct the "not exported" comment either way.
3. **optional, do it: middleware never 500s the landing page.** Wrap the refresh in `src/lib/supabase/middleware.ts` so any thrown error falls back to `NextResponse.next()`. Use a narrow catch that does something, not an empty one: return the plain response. Add a unit test where `getClaims` throws.
4. **nit, do it:** the claim form flags reserved words before submit. The reserved list lives in `src/lib/host.ts`, which you must not change. If it is exported, import it. If it isn't, show the reserved message only from the server reply, and leave a one-line note in the report.
5. **Captain's settings in the report, corrected:**
   - **Redirect URLs:** exact origins only. `https://nimto.yanish.com.np/**` and `http://localhost:3000/**`, never a `*` in the host or port. A wildcard port can match `localhost:@<attacker-ip>`.
   - **Template:** recommend a link built on the Site URL, so a token can only ever go to the real site: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/dashboard`. Say clearly that this means local dev links land on production. For local testing, either use the default PKCE link or temporarily set the Site URL to localhost.
   - **Code check:** if `next` can't travel in the email link, check that `/auth/confirm` still works with this template.

Limit: 40 min. Report first.
