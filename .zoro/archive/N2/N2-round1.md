# N2 report

STATUS: done

## What changed
Phase 0 is finished. One commit on `zr/N2`: "feat: brand tokens, landing placeholder and Sindoor template with sample wedding".
- Brand tokens in `globals.css` as Tailwind 4 `@theme`: the six colours and the 14/16/20/28/40/56 px scale (`text-caption`, `text-body`, `text-lead`, `text-h3`, `text-h2`, `text-h1`).
- Landing page: "Nimto" in Eczar, the English line, the Devanagari line, a "See a sample wedding" link, and a small static phone mock. Lokta background, no gradients, no photos, no icon grid.
- `src/lib/wedding.ts` (type and `getWeddingBySlug`) and `src/lib/sample-wedding.ts` (`ram-sita`). Unknown slugs call `notFound()`.
- Sindoor template: Hero, Events, Story, Info, then a disabled "RSVP opens soon" button. Rozha One and Martel are loaded in the template only.
- The garland is an inline SVG tile in CSS, about 0.6 KB. The gold rules are `3px double` borders.
- The card opening is two CSS 3D doors that swing in 1.2 s, then the overlay fades out.
- `generateMetadata` sets the wedding page title and description from the data.
- `boot-check.mjs`: the wedding page must contain "Ram" and "Mehendi"; an unknown slug must give 404. All earlier checks are kept.

## How I verified it
Gate outputs from the final run, after the last edit:
- lint: no output, exit 0.
- typecheck: `✓ Types generated successfully`, then `tsc` was clean.
- test: `Test Files 2 passed (2)`, `Tests 22 passed (22)`. That is 20 from before plus 2 new `getWeddingBySlug` tests.
- build: `✓ Compiled successfully`. Routes: `ƒ /`, `○ /_not-found`, `ƒ /w/[slug]`.
- boot check, `PORT=4312`: 6 of 6 PASS (root host, wedding subdomain, unknown slug 404, reserved 404, two-level 404, `/w/...` on root 404).

Screenshots (headless Chrome, driven over the DevTools protocol, 390 px using a real device-metrics override; the sample is at `ram-sita.localhost`):
- `%TEMP%/n2-landing-390.png`
- `%TEMP%/n2-landing-1280.png`
- `%TEMP%/n2-sindoor-390.png`
- `%TEMP%/n2-sindoor-1280.png`
- `%TEMP%/n2-sindoor-card-mid-390.png` (the card doors mid-swing at 1 s)

Checked by hand in the screenshots:
- At 390 px the Sindoor page is exactly 390 px wide, with no sideways overflow.
- After about 3.5 s the card overlay has `visibility: hidden`.
- Nepali text renders in both templates.

Not tested: `prefers-reduced-motion` (it is a one-line `display:none`, so I read it but did not run it), and tap-to-skip (I did not click it).

## Plan §6.5 avoid list and `crew.md` bar
- Inter or a system font only: Eczar and Anek Devanagari on the brand side, Rozha One and Martel on Sindoor.
- Purple-to-blue or gradient headline text: none. The only colours are the named tokens.
- Three equal cards and an icon grid: none. The landing page has a text column and one phone mock.
- Stock "Indian wedding" photos: none. There are no images at all.
- Generic copy: the plan's own line, "Your nimto, one link. Know who's coming to each ceremony."
- Mandalas or gold patterns behind body text: none. Gold is used only for thin rules, and body text sits on plain Ivory.
- Grey low-contrast body text: none. Body is Masi on Lokta and Ink on Ivory. Ivory on Sindoor is about 6.5:1. Marigold and Gold are never text.
- No Three.js on guest pages, and the card respects `prefers-reduced-motion`.
- Both scripts are present, with `lang="ne"` on the Nepali text.

## Open
- Fonts: the brand fonts are loaded in `page.tsx`, not the root layout, so the wedding route should not download them. I relied on Next's per-route font behaviour and did not measure it.
- Fonts needed network at build time to fetch from Google, and that worked here.

## Assumed
- The BS date "९ बैशाख २०८४" for 22 April 2027 is my own calculation. Someone should check it against a Nepali calendar.
- `getWeddingBySlug` is synchronous. N3 will make it async when it adds Supabase.
- The sample venue, family home and story are invented, not real places or people.

## Changed
- `src/app/globals.css`: tokens and base colours.
- `src/app/page.tsx`: the landing page, including the font loading and the sample-wedding link built from the request host, so it works on any port.
- `src/app/not-found.tsx`: a styled message.
- `src/app/w/[slug]/page.tsx`: renders Sindoor, with `generateMetadata`.
- `src/lib/*`, `src/templates/sindoor/*`: new files.
- `scripts/boot-check.mjs`: `text` became `texts`, plus the new unknown-slug check.
- `src/app/layout.tsx`: not changed.
- Nothing outside the allowed list was touched.

## Noticed, not touched
- Next 16 warns that the `middleware` file is deprecated in favour of `proxy`. N1 owns that file and I was told not to change it.
- The landing page is now dynamic (`ƒ`) because it reads the request host.
- `npm ci` was needed in this work folder because it had no `node_modules`.

## Concerns
- A guest on a very slow connection sees the red card overlay for about 2 s before the content, and with JavaScript off the skip tap does nothing (the intro still ends by itself).
- There is no OG image, as the brief asked, so link previews on WhatsApp will be plain text.
