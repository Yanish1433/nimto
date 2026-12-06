# Check: task N2-CHECK, a fresh look at N2 (brand tokens, landing placeholder, Sindoor template)

## What the task asked for
## Captain's intent
"my mate build this project": build Nimto from `nimto-mvp-plan.md`. This task finishes Phase 0. Show what a couple and their guests will see: the Nimto brand on the landing placeholder, and the free **Sindoor** template rendering a sample wedding at `ram-sita.localhost`. Follow section 6 of the plan exactly. Do not widen it.

## Spec
1. **Brand tokens.** Put the colours from plan §6.1 in `src/app/globals.css` as Tailwind 4 `@theme` tokens: Lokta `#F6F0E4`, Patra `#FFFFFF`, Masi `#231A16`, Sindoor `#B3122E`, Sayapatri `#E89B0C` (decoration only, never text), Pati `#2F6B4F`. Use the type scale 14/16/20/28/40/56 px. Load the fonts with `next/font/google`: Eczar (display) and Anek Devanagari (body/UI), Latin and Devanagari subsets, only the weights you use.
2. **Landing placeholder** (`src/app/page.tsx`), Lokta background. Include:
   - The name "Nimto" in Eczar.
   - The line "Your nimto, one link. Know who's coming to each ceremony."
   - A Nepali line in Devanagari, for example "तपाईंको निम्तो, एउटै लिंकमा।".
   - A link to the sample wedding.

   Keep it small and specific: no three-equal-cards hero, no gradients, no stock photos, no icons grid. One static mock of a phone frame showing the sample wedding is welcome but optional.
3. **Sample data.** Add `src/lib/sample-wedding.ts` with a typed `Wedding` object for slug `ram-sita`:
   - Couple names in English and Nepali.
   - The date in AD plus the Bikram Sambat date as plain text. No date library yet.
   - City, venue and map URL.
   - 3 events (Mehendi, Janti/Swayambar, Reception), each with name, time, venue and dress code.
   - A short story in English and Nepali.
   - One info block.

   Add `src/lib/wedding.ts` with the `Wedding` type and `getWeddingBySlug(slug)`. It returns the sample for `ram-sita` and `null` otherwise, so N3 can later swap in Supabase. Unknown slugs show the not-found page.
4. **Sindoor template** (`src/templates/sindoor/`), rendered by `src/app/w/[slug]/page.tsx`.
   - Sections in this order: Hero → Events → Story → Info → RSVP placeholder (a disabled button with "RSVP opens soon"). Skip Gallery, since photos come in Phase 3.
   - Fonts: Rozha One and Martel. Colours: Sindoor `#B3122E`, Marigold `#F2A007`, Gold `#C8A24A`, Ivory `#FBF6EC`, Ink `#2A1A14`.
   - Signature details:
     - A marigold garland border across the top of the hero, as CSS or inline SVG, never an image file over 10 KB.
     - Gold rules between events.
     - The card-opening moment from plan §6.3: a CSS 3D paper card that opens in about 1.2 s and reveals the names. Tapping skips it, and it's off under `prefers-reduced-motion`.
   - Mobile-first, readable at 360 px wide. Text contrast at least 4.5:1. Load only this template's fonts, on the wedding route only.
5. Set the wedding page `<title>` and `description` from the wedding data. Use `generateMetadata`; no OG image yet.
6. **Tests.**
   - Unit-test `getWeddingBySlug`: a known slug and an unknown one.
   - Extend `scripts/boot-check.mjs` so the wedding host page also contains "Ram" and an event name.
   - Keep every existing check.

## Finished when
- lint, typecheck, test, build and boot check are green, and the outputs are pasted in the report.
- Screenshots of `localhost` (landing) and `ram-sita.localhost` (Sindoor) at 390 px and 1280 px wide are saved in `%TEMP%`, and their paths are listed in the report. Use any headless browser already available; if none is available, say so and describe what you checked by hand.
- The quality bar in `.zoro/crew.md` and the avoid list in plan §6.5 hold. List each avoid item and say how you met it.

## Boundaries
- Files you're expected to change:
  - `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/w/[slug]/page.tsx`, `src/app/not-found.tsx`
  - `src/lib/wedding.ts`, `src/lib/sample-wedding.ts`, `src/lib/wedding.test.ts`
  - `src/templates/sindoor/**`
  - `scripts/boot-check.mjs`

  A change anywhere else needs a line in your report saying why.
- Never: add a dependency, a database, auth, i18n library, Three.js, or image files over 50 KB. Never change `src/lib/host.ts` or `src/middleware.ts` (done in N1).
- Not part of this task: other templates, the editor, RSVP logic, photos.
- Never edit a protected file (listed in `.zoro/protected.txt`) or anything in `.zoro/guard/`.


## What was changed
Read it yourself: `git diff main...zr/N2` in C:/wedding. Read the tests in the diff first. Design source: `nimto-mvp-plan.md` section 6; quality bar: `.zoro/crew.md`. Screenshots the author made (look at them): %TEMP%/n2-landing-390.png, n2-landing-1280.png, n2-sindoor-390.png, n2-sindoor-1280.png, n2-sindoor-card-mid-390.png.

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
Write to C:/wedding/.zoro/reports/N2-CHECK.md and print it. First line: `STATUS: done` (or blocked, or failed). Then each fault on one
line: a label, `file:line`, what is wrong, what would fix it. Labels:
- **must-fix**: it breaks, loses data, opens a hole, or misses a "Finished when" point
- **should-fix**: a missing test, a wrong boundary, an unhandled case that will be hit
- **optional**: a simpler way; the author may decline
- **nit**: naming and style
Last line, if the brief itself was unclear or wrong: `BRIEF: <what was unclear>`.

