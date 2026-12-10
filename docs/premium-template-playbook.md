# Premium template playbook

How Mangal, Lokta, Mithila and Paubha were built, written as the plan for the next one. Follow it in order. `<id>` is the new template id (lowercase), `<Name>` the component name, `<nn>` the next migration number, `<xx>` a short CSS prefix.

## 1. What a premium template is

- A website copy of a **one-page reference card** the captain makes in Gemini, continued downwards as one long card (ceremonies, story, photos, venue, families, contacts).
- It has **its own opening animation**, then scroll motion (and, on Paubha, cursor motion).
- It is **premium only**: the picker locks it until the wedding is paid, and the database enforces the same rule.
- Each is judged by the captain before the next one starts.

| Template | Theme | Opening | Art background | Demo slug | Migration |
|---|---|---|---|---|---|
| Mangal | Maroon and gold Ganesh card | Ribbon and seal, doors swing open | Black, keyed | `aryan-riya` | 0008 |
| Lokta | Newari carved wooden temple gateway on deep green | Lattice window, tap to light the lamp; opens in Nepali | Pure green, keyed | `sabin-elina-demo` | 0009 |
| Mithila | Janakpur folk painting on off-white paper | The card paints itself with a brush | White, colour-to-alpha | `nabin-asmita-demo` | 0010 |
| Paubha | Newari thangka scroll, lapis and gold | The scroll unrolls | Pure green, keyed; tiles not keyed | `rojan-pema-demo` | 0011 |

`0012_premium_accounts.sql` is not a template. It marks a listed account's own weddings as paid (see phase 8).

## 2. Phases and approval gates

Do not start a phase before the gate above it is passed.

| # | Phase | Gate (captain) |
|---|---|---|
| 1 | Concept and reference image | Captain picks the style and sends the reference |
| 2 | Art prompts and art pipeline | Art approved |
| 3 | Static card | Card approved beside the reference |
| 4 | Opening animation | Motion approved |
| 5 | Scroll and cursor motion, reduced motion | (same gate as 4) |
| 6 | Long names, EN and NE | |
| 7 | Share preview card | |
| 8 | Migration and registry | Captain runs the SQL |
| 9 | Marketing | Screenshots approved |
| 10 | Merge and deploy | **The captain's word** |
| 11 | Demo sample on the live site | Browser check of live |

Mangal used separate gates for art, static card and motion. From Lokta on, one brief covered the card, opening, motion and migration (for Mithila and Paubha the art script too), and the captain judged by screenshots. Marketing was a separate brief for Lokta and Mithila, and a second commit in the same brief for Paubha.

---

## 3. The phases in detail

### Phase 1: concept and reference image

- [ ] Agree the culture or style with the captain. It must look clearly different from the four above.
- [ ] Write **one full-card prompt** for Gemini: vertical 9:16, ground colour, frame, every motif, where the Devanagari heading, names, date and venue sit, the palette, and what is not wanted.
- [ ] The captain generates it and sends it back. Save as `design/<id>/reference.jpg`.
- [ ] Fix the palette (5 named colours; they become the showcase swatches) and pick fonts that are not in use. Name scripts already used: Parisienne, Great Vibes, Kaushan Script, Allura (premium); Alex Brush and Pinyon also have width tables in `name-fit.ts`.

Pitfalls
- The reference usually shows a real-looking family. **Never copy its names, parents, venue or numbers** into code or samples. Invent them.
- Do not copy odd Devanagari marks from a Gemini image (Paubha's had a stray chandrabindu). Write the correct Nepali.

### Phase 2: art prompts and art pipeline

**Prompts** (`design/<id>/prompts.md`; read the Mangal, Mithila and Paubha ones first, Paubha's is the cleanest model)

- [ ] A "how to use" block: attach the reference to every prompt; save into `design/<id>/raw/` under the given file name; at least 1024 px on the short side; PNG if offered (Gemini mostly returns JPEG).
- [ ] One shared style line added to every prompt, with exact hex colours.
- [ ] Add "Draw ONLY this one subject, not the card", or Gemini redraws the whole card.
- [ ] One row per piece: file name, aspect ratio Gemini offers (1:1, 3:4, 2:3, 9:16, 3:2, 16:9), and a prompt with the facing direction.
- [ ] Ask for single motifs, never seamless strips or stretchable frames. Draw borders and bands in CSS or SVG.
- [ ] List the extra pieces the opening needs, and a few for the lower sections.
- [ ] Note which pieces will be mirrored (Gemini makes one of each).
- [ ] Have the assistant review the prompts before the captain generates anything (done for Mithila; it caught an unsafe key colour).

check: `design/lokta/` has no `prompts.md`. Its per-piece prompts were not saved. The planning note proposed black backgrounds; the files that were used are on pure green.

**Choose the background by where the art will sit**

| Card ground | Ask for | Processing | Used by |
|---|---|---|---|
| Dark, art is gold or bright | Pure black | Key by brightness | Mangal (`design/mangal/key.py`) |
| Any ground, art has dark parts | Pure green #00FF00 | Key by "greenness" per pixel, despill soft edges only | Lokta (`design/lokta/key.py`), Paubha (`scripts/paubha-art.mjs`) |
| Light paper | Pure white | Colour-to-alpha with un-premultiply, clamp near-white | Mithila (`scripts/mithila-art.mjs`) |

Do not key on blue: the indigo and peacock blues turn half transparent.

**Where files go**

- Raw files, only ever read: `design/<id>/raw/`.
- Processed WebP, committed: `public/templates/<id>/`.
- Pipeline script, committed: `scripts/<id>-art.mjs` (sharp, taken from Next's dependencies; no new packages).

**`design/` and `.firstmate/` are untracked in git.** Prompts, references, raw art, briefs and reports exist only on this machine. A new worktree does not have them: copy `design/<id>/` in before the crewmate starts. Keep the art sources somewhere durable (a backup or a decision to track them), so the next template can find them.

- [ ] Script is rerunnable and asserts the things that must be transparent (ring centres, corner pixel).
- [ ] Make a contact sheet on the card's real ground colour and look at it.
- [ ] Set a weight budget. First screen, including the opening: Mithila had 700 KB (used about 497), Paubha 800 KB (used 774). No single Mangal file was over 250 KB.
- [ ] Make small derivatives for pieces drawn small. Lazy-load everything below the fold.

Pitfalls
- Pieces that must move separately must be separate images. Split them in the script (Mithila's sun into face and rays; peacock into body and tail) or say it cannot move (the bells painted into Lokta's roof).
- Rings that spin must be cut as the same square about their true centre, not trimmed to content.
- Gemini "seamless" tiles often are not. Check them 2×2 at the real CSS size.
- Art missing from the captain: do not invent it. Substitute, and list it first in the differences note.

### Phase 3: static card

Mangal was first drawn as a plain HTML mock (`design/mangal/preview.html`), approved, then ported. The later three were built straight in the app from the reference.

Files in `src/templates/<id>/`

| File | Holds |
|---|---|
| `<Name>.tsx` | The card (server component) |
| `Art.tsx` | Image helpers and sizes |
| `<id>.css` | All styles, own class prefix `<xx>-` |
| `Opening.tsx` | Phase 4 |
| `<Name>Motion.tsx` | Phase 5 |
| `motion-env.ts` | Timings, storage key, pre-paint script |
| `og.ts` | Phase 7 |
| `<id>.test.tsx`, `motion.test.tsx` | Tests |

Shared pieces to reuse: `src/templates/shared/` (`Gallery.tsx`, `lang.tsx`, `T.tsx`, `date.ts`, `name-fit.ts`).
**Do not share motion code between templates; copy it.** Do not edit other templates' files.

- [ ] **Width:** the card is a centred column of **max 640 px on desktop** on its own page background, and fills the width on a phone. Size in `cqw` inside a wrapper with `container-type: inline-size`. Never `scale()`.
- [ ] Raise every `clamp()` maximum to match 640 px (about cqw × 6.4), or text stays small while the art grows. Lokta first shipped at 480 and needed a fix.
- [ ] Sections: card front, ceremonies, story, cover and gallery (1 to 10), venue and map, families, contacts, closing art. Hide any section with no data.
- [ ] Only fixed, short text inside raster frames or arches. Long parents lines go below.
- [ ] Data: reuse `groomParents`, `brideParents`, `families`, `contacts` (added by 0008). A new field needs the migration, a column-level `grant update`, length checks, editor validation and the server action's allow-list.
- [ ] Fonts through `next/font/google`, only the weights used, `preload: false` for Devanagari and decorative faces. Add each new font to the `next/font/google` mocks in `src/templates/index.test.ts`, `src/lib/template-showcase.test.ts`, `src/templates/mangal/mangal.test.tsx` and `src/templates/chameli/chameli.test.ts`.
- [ ] Gold gradient text only on headings and names; body text solid and readable.
- [ ] Wall strip above the card for the EN/नेपाली switch and Skip, so they do not cover the border (Paubha: `max(54px, 10cqw)`).
- [ ] Links https only. WhatsApp links need digits with the country code.
- [ ] Art under `public/templates/` must load on wedding hosts. `src/middleware.ts` already excludes `templates/`; any **new** public folder needs the same.

Check: screenshots at 320, 390, 768, 1440; no horizontal overflow; side by side with the reference; a short list of remaining differences.

Pitfalls
- `.mg h1 { margin: 0 }` beats a single-class `.mg-names` rule, so a margin written there never applied. Check specificity of heading rules.
- Use `overflow-x: clip` (not `hidden`) on the root, so sticky and ScrollTrigger keep working.

### Phase 4: opening animation

Each template gets **its own**, distinct from the ones in section 1, about 3 seconds or less from tap to finished card.

Preferred (Mithila, Paubha): the opening is a **state of the real card**, not a separate overlay. Nothing to crossfade.

- [ ] Inline pre-paint script in `motion-env.ts` sets `data-<xx>m` and `data-<xx>="closed"` before first paint. Only with JS, motion allowed, not preview, and not already opened this session.
- [ ] Own sessionStorage key `<id>-opened` and own data attributes. Wrap storage in try/catch.
- [ ] Without JS the card is fully visible.
- [ ] Scroll locked while closed, card `inert` if there is an overlay, a real `<button>`, a Skip link, Enter and Escape work, focus moves to `main` after.
- [ ] The tap hint has its own solid plaque, clear of the art at 390 and 1440.
- [ ] `preview` prop: the editor and picker show no opening, no scroll lock.
- [ ] Animate transform, opacity and small clip-paths only. No `filter: blur`, no animated full-screen mask. Lattice-style dissolves: 48 tiles or fewer.
- [ ] If the animation library has not loaded in time, show the finished card (`showFront` in `motion-env.ts`).
- [ ] The words must already be appearing as the cover clears. Lokta's first version showed an empty frame; the names landed about 5.5 s after the tap.
- [ ] Sound only if a licensed file exists. Today `SHEHNAI_SRC` and `BELL_SRC` are null, so nothing renders.

### Phase 5: scroll and cursor motion, reduced motion

- [ ] GSAP and ScrollTrigger loaded dynamically; `gsap.context()` and `revert()` on unmount.
- [ ] Create ScrollTriggers only **after** the opening is gone (a fixed body gives wrong positions), then refresh after `document.fonts.ready`.
- [ ] **One owner per transform.** CSS keyframes and GSAP on the same node overwrite each other: nest wrappers.
- [ ] Loops pause when off screen.
- [ ] Cursor motion only on `(hover: hover) and (pointer: fine)`, easing back on leave. No gyroscope on phones.
- [ ] Decoration that falls or drifts stays in the side margins, never over text.
- [ ] Reduced motion: no opening, no scroll motion, complete static card.
- [ ] Preview mode: same as above for the opening and scroll lock.

Pitfalls (both hit)
- **Mirror flip:** a GSAP scale on an image carrying `scaleX(-1)` and a tilt dropped the mirror and moved the spray onto the border. Wrap the image in a `span`, animate the span, keep mirror and tilt on the image.
- **clip-path left on names** after the write-in cuts long names and swashes. Set it to `none` on complete. Clearing the property is wrong: the CSS start clip comes back and hides the names.
- Name wipes need negative top and bottom insets, or matras and swashes are cut.

### Phase 6: long names and EN/NE

`src/templates/shared/name-fit.ts` is on main (merge 62abde7), live since deploy 23552298 (2026-12-10).

- [ ] Add a width table for the new name font to `name-fit.ts`, measured with canvas `measureText` at 100px on the file `next/font` serves.
- [ ] Set `nameFit(...)` on each name, in the **card and the opening**. CSS: `min(<normal size>, max(<floor>, <box width> / var(--w-en)))`; Nepali uses `--len-ne`.
- [ ] Allow a break around "&" (`<wbr />`), and keep a small margin for kerning.
- [ ] Test a long surname, ALL CAPS, hyphenated, a 15-letter word, 80-character names and 160-character parents lines; EN and NE; static and after the opening; 320 and 390.
- [ ] Prove it from the DOM (no mid-word split, nothing outside its box), not only by eye. Temporary samples must be removed before the commit.
- [ ] Nepali text in `lang="ne"`. Name scripts have no Devanagari, so NE needs a named Devanagari font, its own size and line-height of 1.5 or more.
- [ ] Load the `devanagari` subset and check conjuncts in शुभ विवाह and the sample's Nepali names.

### Phase 7: share preview card

The site is on the Workers **free plan**, so the live preview is a **static PNG per template** with no couple names on the picture (names are in the link title and description).

- [ ] `src/templates/<id>/og.ts` and an entry in `src/templates/og/index.ts`.
- [ ] Add an `<id>` function in `scripts/og-backgrounds.mjs`; run it, then `scripts/og-static.mjs` (add the id to its `NEPALI_FOR`; first run downloads Devanagari fonts).
- [ ] Commit `public/og-cards/<id>.png` (background) and `public/og-cards/static/<id>.png` (the one shared). Under 300 KB.
- [ ] A new names font goes in `public/og-cards/fonts/`; update `src/templates/og/font-widths.ts` and `public/og-cards/fonts/OFL.txt`.
- [ ] Changed art for an existing card: raise `CARD_VERSION` in `src/lib/share-metadata.ts`.
- [ ] Look at the PNG at full size and at 300 px wide.

Pitfalls
- Satori (next/og) **cannot decode WebP** and **does not shape Devanagari**. The Nepali line is drawn by sharp (Pango).
- **OFL Reserved Font Names:** do not subset or instance such a font and keep its name. Ship it unmodified (done for Parisienne, Kaushan Script, Lora).
- Drawing a card per couple (`/og`, behind `OG_DYNAMIC=1`) needs a paid plan.
- The middleware rewrites a wedding host's path to `/w/<slug>/...`, so a URL that already starts with `/w/` gets a **double prefix and 404s**. Build public URLs without it.

### Phase 8: registry, sample and migration

**Registry** (every place Paubha touched)
- [ ] `src/lib/wedding.ts` (`TemplateId`) and `src/lib/wedding-row.ts` (`TEMPLATE_IDS`).
- [ ] `src/templates/index.ts`: entry with `premium: true` and swatch, plus `pickerTemplates`.
- [ ] `src/lib/sample-wedding.ts`: invented couple, dummy phone numbers, slug ending `-demo`. **A sample slug wins over a real wedding of the same name**, so make it unlikely.
- [ ] Editor caption naming the premium designs: `src/app/dashboard/w/[subdomain]/mangal-fields.tsx`.
- [ ] Tests: `src/templates/index.test.ts`, `src/lib/wedding.test.ts`, `src/lib/wedding-row.test.ts`, `src/lib/template-showcase.test.ts`. The new id must not be in any "refused" list.
- [ ] If marketing comes in a later commit, add a temporary skip for the id in `template-showcase.test.ts`, with a comment, and remove it in phase 9.

**Migration** `supabase/migrations/<nn>_premium_<id>.sql` (copy `0011_premium_paubha.sql`)
- [ ] One transaction, safe to rerun, header says what to run it after.
- [ ] Drop and re-add `weddings_template_check` with **every** id (keep `janti`).
- [ ] `set_wedding_template`: same list in the unknown-template check (22023); add the id to the premium check (P0001). Keep signature, error codes, revoke and grant.
- [ ] If the database already accepted this id earlier, move unpaid rows off it and tell the captain it **changes data** (0009 did).
- [ ] `supabase/tests/rls_check.sql`: update the header list; add "unpaid is refused" and "paid is allowed", starting from a reset unpaid row and restoring it.

**Premium access** needs nothing per template: everything keys off `weddings.is_paid`. 0012 adds an allowlist table readable only from the SQL Editor, and a trigger that marks a wedding paid when a listed account with a confirmed email adds **itself** as owner (owner = `auth.uid()`). Account addresses are entered in the SQL Editor only, **never in git, briefs or reports**.

**Running it:** there is no database access from this machine. The captain pastes the migration into the Supabase SQL Editor, then runs `rls_check.sql`; every row must pass.

Pitfall: **migration not run before deploy** means a paid couple who picks the design gets error 22023. If the migration adds columns, the guest page query fails too. Run SQL first, then deploy.

### Phase 9: marketing

Do this after the card is final (a later art change means retaking the shots).

- [ ] Shots from a **local production build** with reduced motion: `public/marketing/<id>-phone.{avif,webp}` (390×844) and `<id>-laptop.{avif,webp}` (1200×750). DPR 1, no alpha, no device frame, no scrollbar, all images loaded and fonts ready. Used so far: avif q60, webp q75; report the weights.
- [ ] `src/lib/template-showcase.ts`: `key` and `templateId` = `<id>`, `premium: true`, fonts, five swatches, a signature line that only claims what the art shows, alt text.
- [ ] `/templates` (`src/app/(marketing)/templates/page.tsx`): lead and metadata.
- [ ] Home carousel: `src/components/landing/Designs.tsx` (item and comment), `src/app/(marketing)/page.tsx` (`urls` gets one more).
- [ ] `src/lib/landing-copy.ts`: EN and NE item, and the **design count** in both titles. NE counts use the "वटा" form where the bare number reads wrong ("छ डिजाइन" reads as "is design").
- [ ] Plans premium card (`src/components/landing/Plans.tsx`) lists premium showcases and counts them by itself. Add the Nepali thumbnail name in `landing-copy.ts`.
- [ ] **A fifth premium design wraps the Plans thumbnails to a second row** and both cards grow to about 680 px at 1440. Decide the layout before shipping it.
- [ ] Check the carousel at 390 and 1440, EN and NE: arrows, keys, dots, swipe, note not clipped.

Known and open: dragging the carousel with a mouse does not move it (noted in the Lokta marketing report; check: still true).

### Phase 10: merge and deploy

- [ ] Only on the captain's word. A pre-authorisation covers only the task it was given for.
- [ ] Order: captain runs the SQL, merge into main, gate on main, push, `npm run deploy` (`scripts/deploy.mjs`; needs a wrangler login and the Supabase public values in the environment).
- [ ] Several queued changes can go out as **one batch with one deploy** at the end.
- [ ] For share-card changes also run `npm run preview` and check `/og-cards/static/<id>.png` returns 200 on a wedding host.
- [ ] **Open the live site in a real browser after deploy.** Status-code checks alone missed visual faults.
- [ ] Record the commit and deployed version in the backlog.

### Phase 11: demo sample

- [ ] Open `https://<demo slug>.yanish.com.np/` on a phone and a laptop: opening, scroll, EN/NE, no overflow.
- [ ] Check the links from `/templates`, the carousel and the Plans card reach it.
- [ ] Share the link in WhatsApp and check the preview picture.
- [ ] Try a real iPhone (iOS Safari) and a mid-range Android. None of the four was tested on a real phone by the crew.

---

## 4. Checks for every build

```
npm run lint
npm run typecheck
npm test
npm run build            # or: npx next build --webpack
```

- Browser (Playwright with the installed Chrome): 390×844 with touch emulation and 1440×900 for behaviour; 320, 390, 768, 1440 for overflow; no console errors; reduced motion; preview mode (a temporary edit of `src/app/sample-embed/page.tsx`, reverted before commit).
- DOM checks, not only screenshots, for overflow, name fit and the final clip-path.
- `scripts/boot-check.mjs` had two known stale failures (Dabu RSVP line, login button text). check: whether they are fixed.
- Run the full lint and tests again after the last edit, not just on one folder.

**Machine and worktree pitfalls**
- 7.6 GB of memory. Take the **heavy lock** (`.firstmate/briefs/_heavy-lock.md`) for any build, server or browser; one at a time. Plan all screenshots for one locked run. Runs were killed by low memory and left proof unfinished.
- Under load some tests time out at 5 s: rerun with `--testTimeout=60000 --maxWorkers=1`.
- Worktrees link `node_modules` by junction. **Turbopack rejects the junction**: use `next build --webpack`, or do a real `npm ci` in the worktree and restore the junction.
- **Unlink the junction first** (`cmd //c rmdir node_modules`, no `/s`) before removing a worktree or replacing it. Deleting through it wipes the main checkout's packages.
- A Next server can survive stopping its task. Kill it **by pid**, or the port keeps serving the old build.
- Untracked art and reference files do not appear in a new worktree. The build still passes and the card is blank.

## 5. Firstmate workflow for one template

1. **Brief** in `.firstmate/briefs/premium-<id>.md`: captain's intent in their own words, spec, context (closest existing template and commits), definition of done with the screenshot list, rules, heavy lock.
2. **Assistant review** before anything starts (`.firstmate/reviews/premium-<id>.md`). Fold the advice into the brief; where they differ, the advice wins. Every template review came back "change", and several caught real faults (a missing column grant, an unpaid-access hole, names that could not fit their arch).
3. **Crewmate** (Sonnet, one task) on branch `fm/premium-<id>` in its own worktree. No merge, push, deploy or running SQL. Protected files per `.firstmate/crew.md`.
4. **Report** in `.firstmate/reports/premium-<id>.md` plus screenshots, including what was not verified.
5. **First mate verifies** (reruns typecheck and tests, looks at the screenshots).
6. **Assistant result review** (`.firstmate/reviews/premium-<id>-result.md`): ship or fix.
7. **Captain judges** the gate from screenshots, often on a phone. Put choices to them with a picture of both options.
8. Retire the crewmate; archive brief, review, report under `.firstmate/archive/`.

Split into small follow-up briefs for fixes and marketing rather than reopening a large one.

## 6. Copy-paste checklist

```
PREMIUM TEMPLATE: <Name> (<id>)

Concept
[ ] Style agreed, different from Mangal / Lokta / Mithila / Paubha
[ ] design/<id>/reference.jpg from the captain
[ ] Palette (5 colours) and unused fonts chosen

Art
[ ] design/<id>/prompts.md written and reviewed
[ ] Raw art in design/<id>/raw/ ; sources backed up (design/ is not in git)
[ ] scripts/<id>-art.mjs -> public/templates/<id>/ ; contact sheet ; weight budget
[ ] GATE: art approved

Card
[ ] src/templates/<id>/ ; 640px desktop column ; fills a phone
[ ] Empty sections hidden ; invented sample data only
[ ] No overflow at 320 / 390 / 768 / 1440 ; side by side with reference
[ ] GATE: static card approved

Motion
[ ] Own opening, own storage key and data attributes, about 3 s
[ ] Skip, Enter, Escape, focus to main ; no-JS and preview safe
[ ] Scroll (and cursor) motion ; reduced motion static
[ ] No transform clash ; no clip-path left behind
[ ] GATE: motion approved

Text and share
[ ] Width table in name-fit.ts ; long names proven in the DOM, EN and NE
[ ] og.ts, backgrounds, static PNG ; Nepali checked by eye ; fonts licensed

Data
[ ] Registry, sample (-demo slug), editor caption, tests, font mocks
[ ] Migration + rls_check rows

Marketing
[ ] Phone and laptop shots ; showcase ; /templates ; carousel and counts
[ ] Plans card layout still works ; showcase test skip removed

Ship
[ ] lint, typecheck, tests, build green ; assistant result review
[ ] Captain ran the migration, then rls_check
[ ] GATE: captain's word -> merge, push, deploy
[ ] Live site checked in a browser ; demo subdomain ; WhatsApp preview
[ ] Backlog and memory updated ; worktree junction unlinked before removal
```
