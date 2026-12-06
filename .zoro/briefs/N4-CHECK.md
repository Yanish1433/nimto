# Check: task N4-CHECK, a fresh look at N4 (premium Dabu template, template registry, second sample)

## What the task asked for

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


## What was changed
Read it yourself: `git diff main...zr/N4` in C:/wedding. Read the tests in the diff first. Author report: `C:/wedding/.zoro/reports/N4.md` (note its own concern: both templates' fonts and CSS load on every wedding page; judge how bad that is for guests on 4G and name the smallest fix). Design source: `nimto-mvp-plan.md` §6; quality bar: `.zoro/crew.md`. Screenshots (look at them): %TEMP%/n4-shots/dabu-390.png, dabu-1280.png, dabu-mid-intro-390.png. Also judge whether this looks like a template a couple would pay NPR 999–1,499 for, against plan §6.2 "Events framed in a carved Newari window (*ankhijhyal*) outline", and name the specific changes that would lift it.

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

Also judge the design against plan section 6 and the quality bar: quote the line you judge by.

## Context
- Read-only. Change no file except your report. No commit, merge, push or deploy.
- No lock slot: run nothing heavy (no install, build or server).
- Search only inside C:/wedding. Never write the home folder path.
- Limit: 15 min / 1M tokens. At the limit, write what you have and stop.

## Report
Write to C:/wedding/.zoro/reports/N4-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one
line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.

