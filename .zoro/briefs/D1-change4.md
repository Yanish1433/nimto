# D1, change 4 (bounce 1): honest copy, the font fix, two a11y fixes

A fresh checker reviewed `zr/D1`. The first mate re-read each finding against the diff; these are the ones to fix. The checker's report: `C:/wedding/.zoro/reports/D1-CHECK.md` (read it for the exact lines).

## Must-fix
1. **Say only what works today.** On main today: a couple can sign in, claim an address, and edit details, ceremonies and story in English and Nepali, with BS/AD dates and autosave. Not built yet: guest RSVP, the photo gallery, the "Made with Nimto" footer, choosing or changing a template, publishing. Rewrite every line that presents those as available now: the hero lead, the RSVP section, the steps, the FAQ, the Free plan list (no "Available now" badge over features that don't exist; mark them "coming soon"), `/about`, `/templates` ("change it later", "switch later"), `/contact` ("publish it without our help"), and the footer close ("ready to share tonight"). Keep the RSVP preview, clearly labelled as a preview of what's coming. Plain, specific, not apologetic.
2. **The envelope section** says the envelope opens on every guest's phone, which is untrue (guests see Sindoor's doors or Dabu's shutters). Present the envelope as Nimto's opening moment, or describe the real opening. Don't change the templates.
3. **Performance ≥ 90 and LCP < 2.5 s** (brief §10). The decision is made: option (a), keep the same fonts and look but self-host a static Anek Devanagari 400/600 subset (only the glyphs needed for Devanagari and Latin), and preload only what the first screen uses. `display: "optional"` is acceptable for Anek if (a) alone falls short. `src/lib/brand-fonts.ts` is in bounds. The sign-in and dashboard pages share these fonts: check they still render both scripts. Paste the new Lighthouse table for all four pages.

## Should-fix
4. **Mobile menu:** while it's open, make the page behind it `inert` and lock body scroll (`SiteHeader.tsx`).
5. **Contact FAQ** says "using the options above" when there are no options: show that answer only when there are links, or reword it.

## Also (small)
- Remove the checker-only `page-type`/`site-kind` meta tags from `(marketing)/layout.tsx`.
- Build the Dabu alt text from `sampleWeddings`; fix "you choose the first part when you publish" (it's chosen when claiming the address).
- Add a test that each showcase's images exist in `public/` as `.avif` and `.webp`.

Then: lint, typecheck, test, build, boot check, Lighthouse, new screenshots of the changed sections at 390 and 1440. Commit, update `C:/wedding/.zoro/reports/D1.md` (STATUS line first), stop. Same rules and boundaries as the brief. If your context is large, `/compact` first.
