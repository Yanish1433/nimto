# Brief: zr-N4, task N4 (premium template "Dabu", plugged into the template system)

## Captain's intent
"build me premium template for wedding website which can be inserted in premium in a wedding software, not the whole image just template" (2026-12-06). Build the paid **Dabu** template from `nimto-mvp-plan.md` §6.2 as real, data-driven code (not a picture of a site), and make templates swappable so a wedding can use Sindoor or Dabu and Dabu is marked premium. Payment and locking come later (Phase 6). Do not widen it.

## Spec
1. **Template choice.** Add `template: "sindoor" | "dabu"` to the `Wedding` type in `src/lib/wedding.ts`. Add `src/templates/index.ts` with one small registry: each entry has `id`, `name`, `premium: boolean` and the component. Sindoor is free, Dabu is premium. `src/app/w/[slug]/page.tsx` renders the wedding's template from the registry. No other abstraction.
2. **Second sample.** Set `template: "sindoor"` on `ram-sita`. Add a second sample wedding in `src/lib/sample-wedding.ts`, slug `sujan-anjali`, `template: "dabu"`, Newari flavour: Bhaktapur or Patan venues, 3 events (for example Swayambar, Janti, Bhoj / reception), names and story in English and Nepali, BS date as plain text, one info block. `getWeddingBySlug` returns either sample. Keep it believable; no Lorem ipsum.
3. **Dabu template** (`src/templates/dabu/`).
   - Same sections and order as Sindoor: Hero → Events → Story → Info → RSVP placeholder (disabled "RSVP opens soon"). No Gallery.
   - Fonts: Laila (display) and Hind (body), Latin and Devanagari, only the weights used, loaded only by this template.
   - Colours: Brick `#9C3D25`, Carved wood `#4A2C1D`, Gold `#D4A43A` (decoration only, never text), Lime-wash `#F7F1E6`.
   - **Signature:** each event sits inside a carved Newari window (*ankhijhyal*) outline, drawn as inline SVG or CSS (latticed frame, a toran-like top). It must hold real text, scale from 360 px to desktop, and never put pattern behind body text.
   - **Opening moment** (plan §6.3): a CSS 3D card opening in about 1.2 s revealing the names, styled as carved wooden window shutters opening. Tap skips it **without JavaScript** (reuse the hidden-checkbox + `<label>` pattern from `src/templates/sindoor/CardOpen.tsx`). Off under `prefers-reduced-motion`.
   - **Premium extra** (plan §6.3): gentle falling marigold petals on the hero, a tiny canvas script under 5 KB that stops after 6 seconds, doesn't start under `prefers-reduced-motion`, and doesn't block reading or tapping. This is the only client JavaScript the template may add.
   - Brick/wood/lime-wash should read as Newari craft, not as Sindoor recoloured. Look at Sindoor for structure only.
   - Mobile-first, readable at 360 px. Text contrast at least 4.5:1, `lang="ne"` on Nepali text, real text never images of text. No image file over 10 KB; prefer none.
4. `generateMetadata` keeps working for both samples.
5. **Tests.** Unit: `getWeddingBySlug` returns both samples with the right template, unknown still `null`; the registry marks Dabu premium and Sindoor free. Boot check: add `sujan-anjali.localhost:<port>` → 200 with text only the Dabu body renders (an event heading and "RSVP opens soon"), and keep every existing check.

## Finished when
- lint, typecheck, test, build and boot check are green, with outputs pasted.
- Screenshots of `sujan-anjali.localhost` at 390 px and 1280 px (after the intro), plus one mid-intro frame, saved in `%TEMP%` with paths in the report. Use any headless browser already available; if none, say so.
- The plan §6.5 avoid list holds; list each item and how you met it.

## Boundaries
- Files you're expected to change: `src/lib/wedding.ts`, `src/lib/sample-wedding.ts`, `src/lib/wedding.test.ts`, `src/templates/index.ts`, `src/templates/index.test.ts`, `src/templates/dabu/**`, `src/app/w/[slug]/page.tsx`, `scripts/boot-check.mjs`. A change anywhere else needs a line in your report saying why.
- Never: add a dependency, database, auth, payment code, Three.js, or change `src/lib/host.ts`, `src/middleware.ts`/`src/proxy.ts`, `wrangler.jsonc` or the Sindoor template's look.
- Not part of this task: paid template #2, locking premium behind payment, the editor, photos, RSVP logic.
- Never edit a protected file (listed in `.zoro/protected.txt`) or anything in `.zoro/guard/`.

## Context
- You're in a git work folder off local main, which has N1 (subdomain routing), N2 (brand, Sindoor) and N3 (Cloudflare setup, host layout). Quality bar: `.zoro/crew.md`. Design: `nimto-mvp-plan.md` §6.
- Nothing else is running in parallel.
- This machine has 7.6 GB RAM and little free memory. Run one heavy command at a time, never two servers. Use ports 4300–4399 and stop every server you start by its process id.
- Leave no build output in the work folder. Search only inside your work folder. Scratch files and screenshots go in your temp folder.
- Never write the home folder path in a report or commit: write `~/...` or `%TEMP%/...`.
- Use full native paths (`C:/…`), never `/c/…`. Write files with your file tool.

## Craft rules (from ponytail, MIT)
- Make the smallest complete change. Reuse what exists, and never add a dependency for a few lines.
- Add no abstraction, option or config nobody asked for. Name what you skipped in one line.
- Never cut accessibility (contrast, `prefers-reduced-motion`, real text, `lang="ne"`).

## Definition of done
- The change, plus pasted green outputs, plus the screenshot paths.
- Never make a check pass by weakening it: no skipped or deleted test, no "ignore" comment, no empty catch.
- Commit with Conventional Commit messages. **No AI credit lines of any kind.**
- **Report first.** Limit: 45 min / 1M tokens. At the limit, commit, write what you know and stop.

## Rules
- Work ONLY in your work folder. No merge, push, remotes or deploy.
- Don't ask the captain. If you're blocked on a real decision, write BLOCKED: <decision, options, recommendation>.
- Write your STATUS (done | blocked | failed, what changed, how you verified it, what is left open) to `C:/wedding/.zoro/reports/N4.md` and print it.
- After STATUS, write four short lists, at most three points each ("none" is allowed): **Assumed**, **Changed** (file: what), **Noticed, not touched**, **Concerns**.
