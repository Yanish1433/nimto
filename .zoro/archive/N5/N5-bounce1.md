# N5, bounce 1: make the RLS proof catch a wrong policy, and keep secret keys out of the build

A fresh review found no hole in the policies, but the proof script could pass with some policies wrong, and the deploy could ship a secret key. Fix all of these. Then rerun lint, typecheck, test, build, the boot check, and your local PGlite run of both SQL files, including the negative control, and paste the outputs. Commit with Conventional Commits and no AI credit. Rewrite your STATUS in `C:/wedding/.zoro/reports/N5.md`. Your previous report is saved as `N5-round1.md`. The same rules as the brief apply.

## RLS proof (`supabase/tests/rls_check.sql`)
1. **The delete check can't fail.** The draft is already invisible to the other user, so "other user cannot delete the draft" passes even if the delete policy is `using (true)`. After the wedding is published, add "other user cannot delete it once published" (row_count = 0, wedding still there). Do the same for update if :115 doesn't already cover it.
2. **Cover the write paths that are the trust boundary.**
   - Add an **editor**: the owner inserts them into `wedding_members`.
   - Check that the editor cannot delete the wedding, cannot insert or delete members, and can update an event.
   - Check that the **other user** cannot insert, update or delete an event or a **section** of the owner's wedding, both while it is a draft and once it is published.
   - Check that anon can read sections once the wedding is published and not before.
3. **Prove each new check catches a broken policy.** Extend your negative control to break the policies one at a time: `owners delete` → `is_wedding_member`, the events insert policy → `true`, the sections write policies → `true`. Paste which checks go `false` under each break. A new check that never goes false under any break doesn't count.

## Secret keys
4. **Find out whether `.env.local` is compiled into the Worker.** In your worktree, write a throwaway `.env.local` containing `SUPABASE_SECRET_KEY=sb_secret_DUMMYCANARY123` (a dummy, never the real key) plus the two public values. Run the OpenNext Cloudflare build, then search `.open-next/` for `DUMMYCANARY`, and paste the result. Delete the `.env.local` and the build output afterwards.
5. **`scripts/deploy.mjs` guards.** Whatever step 4 shows, make the deploy refuse to start when:
   - any `.env*` file in the project root contains a line setting `SUPABASE_SECRET_KEY`, or a value that starts with `sb_secret_`. The message must say to move the key to a Wrangler secret, or out of the `.env*` files, before deploying.
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` does not start with `sb_publishable_`. This also rejects the legacy `eyJ…` service_role JWT.

   Unit-test the guard logic as a pure function. No real files and no network.

## Small ones
6. `create_wedding` rejects the sample slugs `ram-sita` and `sujan-anjali` with a clear error, and the proof script has a check for it. Leave `host.ts` alone.
7. `src/lib/wedding.test.ts`: mock `createSupabasePublicClient` and check two things. With env set, a Supabase error is thrown, not returned as `null`. An invalid slug never creates a client. No network.

## Deferred, do NOT do now
Recorded for later, leave them alone:
- premium template gating (Phase 6)
- last-owner guard and member invites (Phase 5)
- per-user wedding cap (N7)
- the policy performance rewrite
- the `setAll` guard (N6)

Limit: 45 min. Report first.
