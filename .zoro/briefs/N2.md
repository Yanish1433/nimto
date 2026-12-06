# Brief: zr-N2, task N2 (Phase 0b: brand tokens, landing placeholder, Sindoor template on a sample wedding)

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

## Context
- You're in a git work folder off local main, which already has N1 (the Next.js app, subdomain middleware and boot check). Quality bar: `.zoro/crew.md`. Design: `nimto-mvp-plan.md` §6.
- Nothing else is running in parallel.
- This machine has 7.6 GB RAM and little free memory. Run one heavy command at a time, never two servers. Use ports 4300–4399, and stop every server you start by its process id.
- Leave no build output in the work folder. Search only inside your work folder. Scratch files and screenshots go in your temp folder.
- Never write the home folder path in a report or commit: write `~/...` or `%TEMP%/...`.
- Use full native paths (`C:/…`), never `/c/…`. Write files with your file tool.

## Craft rules (from ponytail, MIT)
- Make the smallest complete change. Reuse what exists, and never add a dependency for a few lines.
- Add no abstraction, option or config nobody asked for. Name what you skipped in one line.
- Never cut accessibility (contrast, `prefers-reduced-motion`, real text not images of text, `lang="ne"` on Nepali text).

## Definition of done
- The change, plus pasted green outputs of lint, typecheck, test, build and boot check, plus the screenshot paths.
- Never make a check pass by weakening it: no skipped or deleted test, no "ignore" comment, no empty catch.
- Commit with Conventional Commit messages. **No AI credit lines of any kind.**
- **Report first.** Limit: 45 min / 1M tokens. At the limit, commit, write what you know and stop.

## Rules
- Work ONLY in your work folder. No merge, push, remotes or deploy.
- Don't ask the captain. If you're blocked on a real decision, write BLOCKED: <decision, options, recommendation>.
- Write your STATUS (done | blocked | failed, what changed, how you verified it, what is left open) to `C:/wedding/.zoro/reports/N2.md` and print it.
- After STATUS, write four short lists, at most three points each ("none" is allowed): **Assumed**, **Changed** (file: what), **Noticed, not touched**, **Concerns**.
