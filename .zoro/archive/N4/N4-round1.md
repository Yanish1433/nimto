STATUS: done (commit 99d569c on zr/N4)

## What changed
- Wedding has `template: "sindoor" | "dabu"`. `src/templates/index.ts` is a small registry (id, name, premium, component). The wedding page renders `templates[wedding.template].component`.
- `ram-sita` is `sindoor`. New sample `sujan-anjali` (`dabu`, Bhaktapur/Patan, Swayambar, Janti, Bhoj/Reception, English and Nepali, BS date as text, one info block). `getWeddingBySlug` finds either.
- Dabu (`src/templates/dabu/`): Hero, Events, Story, Info, RSVP placeholder (no Gallery). Laila 600/700 and Hind 400/600, Latin and Devanagari. Each event is in an inline-SVG toran top, a latticed wooden frame and a sill, with the text on a plain pane. Opening moment is two carved shutters in 3D (1.2 s) and the tap-to-skip is the checkbox and label pattern, no JavaScript. It is off under reduced motion. Petals (`Petals.tsx`, 2.2 KB source) start after the intro, stop at 6 s, don't start under reduced motion, and use `pointer-events: none` behind the text. No images at all.

## Verified (all green)
- lint: clean. typecheck: clean. test: 3 files, 31 tests passed. build: compiled, routes `/`, `/_not-found`, `/w/[slug]`.
- boot check (PORT=4310): 7 PASS, including "premium wedding renders the Dabu template" (`>Swayambar</h3>`, `db-window`, "RSVP opens soon"), with all earlier checks kept.
- Screenshots (headless Chrome through CDP, so a true 390 px viewport), in `%TEMP%/n4-shots/`:
  - `dabu-390.png` (390 px, after the intro, a few petals still falling)
  - `dabu-1280.png` (1280 px, after the intro, three windows side by side)
  - `dabu-mid-intro-390.png` (shutters mid-swing, names fading in)
- Servers I started were stopped by process id. `.next` removed. Dependencies installed with `npm ci` (ignored `node_modules`, none added).

## Plan §6.5 avoid list
- Inter/system font only: Laila and Hind are named and loaded.
- Purple/blue gradients, gradient headlines: none. Flat brick, wood and lime-wash.
- Three equal cards and icons in a hero: the hero is names and date only. The three windows are the events, not a feature grid.
- Stock "Indian wedding" photos: no photos, only CSS and SVG.
- Generic copy: specific text (Bisket Jatra, Nyatapola, the shuttle from the Durbar Square lot).
- Patterns behind body text: the lattice is only in the 14 px frame and shutters. Text sits on a flat lime-wash pane. Gold is never text.
- Low-contrast grey text: no grey. Wood on lime-wash is about 11:1, lime-wash on brick about 6:1, brick on lime-wash about 6:1.

## Skipped (one line)
No gallery, no payment or locking, no generic template options.

## Assumed
- "Mid-intro" frame is at about 650 ms. The names are lang="ne" and the English names are in the hero text.
- The sample venue "Siddhi Laxmi Hall" and the event details are invented, not a real venue.
- `src/app/page.tsx` still imports `sampleWedding`, so I kept that export (= ram-sita).

## Changed
- scripts/boot-check.mjs: one new Dabu check.
- src/lib/wedding.ts, sample-wedding.ts, wedding.test.ts: type, second sample, tests.
- src/templates/index.ts, index.test.ts, dabu/**: registry, tests, template. src/app/w/[slug]/page.tsx: uses the registry.

## Noticed, not touched
- Next links the CSS of both templates on every wedding page (about 7 to 8 KB each), and `next/font` preloads both templates' fonts on every wedding page. I tried `next/dynamic` and a plain `import()` and neither split them. So "loaded only by this template" holds only for what is used, not for the preload hints.
- `npm ci` warned about an eslint-plugin-react peer range (unchanged).

## Concerns
- The font and CSS point above is the one real gap. A fix needs one route per template (a route group) or `preload: false` on the fonts. That touches Sindoor and the routing, so it is outside this brief. Recommend a small follow-up.
- The petals script ships through React hydration, so the client bundle is larger than the 2.2 KB source.
- Headless screenshots can't show petals on the 1280 frame. They need a real browser.
