# N7, bounce 1: autosave edge cases, stable order, a safe 0002 paste

A fresh review found no hole in the trust boundary, but five things that will be hit in real use. Fix everything below, then rerun lint, typecheck, test, build and the boot check, and paste the outputs. Commit with Conventional Commits and no AI credit. Rewrite your STATUS in `C:/wedding/.zoro/reports/N7.md`. Your previous report is saved as `N7-round1.md`: carry over everything from it that is still true (the captain's steps, the manual test script, the screenshots list) so the new report stands alone. The same rules and boundaries as the brief apply.

1. **should-fix: retries never stop** (`autosave.tsx:49`, `actions.ts:21`). A `retry: true` result is retried every 5 s forever, for every dirty field. An expired session (SIGNED_OUT) or a non-transient error (such as 42501) hammers the action and Supabase until the tab closes.
   - **Fix:** make SIGNED_OUT `retry: false`, with a plain "You've been signed out. Sign in again; your text is still here." message that links to `/login?next=<this editor>`.
   - **Backoff:** for real retries, back off (5 s, doubling, capped at 60 s), and stop the automatic retries after 10 tries. The Retry now button stays.
   - **Tests:** for the stop and for SIGNED_OUT.
2. **should-fix: newer text is stranded after an `invalid` or retry response** (`autosave.tsx:50-53`). Repro: paste an 81-character name; while that save is in flight, delete 2 characters. The 79-character text never saves, and the stale error stays on screen.
   - **Fix:** after the invalid and retry branches, do what the `ok` branch already does (`if (latest.current !== v) void flush()`).
   - **Also (nit):** in `flush`, when `v === saved.current`, set the status to `saved`, so "retrying" never stays on screen with nothing pending.
   - **Test:** add one.
3. **should-fix: equal `sort` values give three different orders** (`actions.ts:91-99`, `lists.tsx:33`, `page.tsx`, `wedding-row.ts`). Two adds at the same moment can share a `sort`.
   - **Fix:** order the embedded events and sections in `page.tsx` by `sort`, then `id`. Break ties by `id` in the client and in `weddingFromRow` too, so the editor, the server's `moveChild` and the guest page always agree.
   - **Test:** add one with equal sorts.
4. **should-fix: 0002 needs a pre-flight check for live data.** The captain's live DB has 0001 and may hold rows that break a new limit, such as a free-text `date_bs` like `९ बैशाख २०८४`. The whole paste would then fail.
   - **Report step:** before the 0002 step, give the captain one `select` that lists every row that would break a new limit (lengths, `map_url !~ '^https://'`, `date_bs !~ '^\d{4}-\d{2}-\d{2}$'`), plus the one-line `update` that clears a bad `date_bs` or `map_url`.
   - **PGlite run:** add a row with a bad `date_bs`. Show that 0002 fails on it, the select finds it, the update fixes it, and 0002 then applies.
5. **optional, do it: an empty date clears the stored date mid-edit** (`editor-view.tsx:120-123`). Chrome's date input reports `""` while the couple retypes a segment, so the debounce saves `""` and wipes `date_ad` and `date_bs`.
   - **Fix:** never autosave an empty date on the debounce. Clear it only on blur, or with an explicit Clear button.
   - **Test:** add one.
6. **optional, do it: `map_url` length.** Add `char_length(map_url) <= 2000` on weddings and events, in 0002 (it isn't live yet, so edit it in place) and in `editor-fields.ts`. Add one proof row.

Not for you: the review also found that 0001 lets a couple update `template` and `status` directly. That was already on main and is logged as a Phase 2/6 task. Don't touch 0001 or the grants.

Limit: 45 min. Report first.
