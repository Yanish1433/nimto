STATUS: done

- **should-fix** `scripts/boot-check.mjs:57`: the wedding check passes even if the template renders nothing. `generateMetadata` puts "Ram" in `<title>` ("Ram & Sita are getting married") and "Mehendi" in `<meta name="description">`, and both are in the HTML `get()` reads. Failing case: replace `<Sindoor wedding={wedding} />` with `<main />` in `src/app/w/[slug]/page.tsx`, and the check still prints PASS. Fix: match text that only the rendered body has, e.g. `">Mehendi</h3>"` and `"Dress code"` (or `"RSVP opens soon"`).
- **should-fix** `src/app/not-found.tsx:3-5`: the restyled 404 is now the page guests see when they mistype a link (`nobody-here.localhost`), but it loads no font. Preflight gives it `ui-sans-serif, system-ui`, which is the first item on the plan §6.5 avoid list: "Inter or a system font as the only font". The font itself was already like this on main. The new copy ("This invitation link does not lead anywhere") is also wrong for app-host 404s like `localhost:3000/pricing` and `localhost:3000/w/ram-sita`. Fix: load Anek Devanagari for this page too (adding `font-body` alone won't work, see the next point) and use neutral copy, e.g. "We couldn't find this page. Check the link you were sent."
- **should-fix** `src/templates/sindoor/CardOpen.tsx:13`: the spec says "Tapping skips it", but skipping is a React `onClick`, so it only works after hydration. Plan §6.3 says guests are "on 4G in wedding halls". On Fast 4G the client JS can arrive after the 1.9 s overlay has already ended, so a tap during the intro does nothing. Fix it without JS: put a hidden checkbox before the overlay, make the overlay a `<label for>`, and add `#sd-skip:checked + .sd-card { display: none }`. That also drops the client component.
- **optional** `src/app/globals.css:21-24`: `--font-display` and `--font-body` resolve to `var(--font-eczar)` and `var(--font-anek)`, and those variables are only set on the landing page's `<main>`. Nobody wrote that down. Used anywhere else (not-found, the editor later), the `var()` is invalid at computed-value time, so the element falls back to the inherited or browser-default font, not to the Georgia or system-ui fallback in the stack. Fix: load the brand fonts in a shared brand layout or route group that excludes `/w/`. At least note the assumption in a comment.
- **optional** `src/app/page.tsx:18-23`: the sample link is built from the request `Host`. That makes the landing page dynamic (`ƒ /` in the build; it was static before), so it can't be cached at the edge. It also gives a broken link on the dev IP host that N1 added (`allowIp`): `http://192.168.1.5:3000` produces `https://ram-sita.192.168.1.5:3000`. Fix: build the link from `NEXT_PUBLIC_ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN`, the same source the middleware uses. The page goes back to static.
- **optional** `src/templates/sindoor/sindoor.css:157,195,203`: the guest waits 1.9 s before the page is usable (0.4 s delay, 1.2 s swing, 0.3 s fade). The plan asks for "about 1.2 seconds". Fix: drop the delay to about 0.1 s and start the fade at about 1.2 s. Optional: also skip the intro on repeat visits.
- **nit** `src/templates/sindoor/sindoor.css:105-112`: the `.sd-event dt` and `.sd-event dd` rules are dead (the markup uses `<p><strong>`). Delete them.
- **nit** `src/templates/sindoor/sindoor.css:52`: the garland centres use `#C46A00`, which is not in the Sindoor palette (plan §6.2 lists five hexes). It's decoration only. Use `--sd-sindoor` or Gold, or add a comment saying why.
- **nit** `src/app/w/[slug]/page.tsx:14`: the description says "Join us on 22 April 2027 … Mehendi, …", but the Mehendi is on 21 April. Say "from 21 April", or use `date.ad` without listing the events.
- **nit** `src/lib/sample-wedding.ts:10`: the spelling "बैशाख" is common, but the official calendar spelling is "वैशाख". I could not check the BS date offline (the author flagged it too).

Checked and found sound:
- Scope: every changed file is on the allowed list. `package.json`, `host.ts`, `middleware.ts`, `.zoro/guard/` and the protected files are untouched. No images were added; the garland is an inline SVG of about 0.6 KB.
- Unit test: the unknown-slug and empty-slug cases would catch a function that always returns the sample.
- Unknown slug: `notFound()` runs and the boot check expects 404. `generateMetadata` returns `{}`, so the title falls back to "Nimto".
- Weekdays: 21 April 2027 is a Wednesday and 22 April a Thursday, as the sample says.
- Contrast: Ivory on Sindoor is about 6.4:1, Ink on Ivory about 15:1, Sindoor h2 on Ivory about 6.4:1, Patra 14 px on Sindoor about 6.9:1. Marigold, Gold and Sayapatri are never text.
- Weights: Eczar 600 is used for the h1 and the tagline. The phone-mock heading asks for 400 but falls back to 600 with no faux bold. Anek 400/600, Martel 400/700 and Rozha 400 match what each page uses.
- `prefers-reduced-motion` sets `display: none` on the overlay. After the fade the overlay is `visibility: hidden`, so clicks reach the page.
- Screenshots: at 390 px there is no overflow, Devanagari renders, and the section order is Hero → Events → Story → Info → RSVP. The mid-swing frame shows the names revealed.

Plan §6.5 avoid list:
- "Inter or a system font as the only font": met on the landing and Sindoor pages, not met on not-found (see above).
- "Purple-to-blue gradients and gradient headline text": none.
- "A hero with three equal feature cards and icons": none. The landing has one text column and one phone mock.
- "Stock 'Indian wedding' photos": no images at all.
- "Generic copy": the landing uses the plan's own line.
- "Mandalas or gold patterns behind body text": none. Gold appears only as rules and the hero garland, never behind text.
- "Grey, low-contrast body text": none. Body text is Masi or Ink.

Quality bar (`crew.md`):
- "Respect `prefers-reduced-motion`": met.
- "English and Nepali (Devanagari) text both render correctly": met in the screenshots.
- "Gate green": I did not rerun it (read-only, no lock slot). I rely on the author's pasted outputs.
- Plan §6.1 "a real phone showing a real sample wedding site … with a short scroll": the static mock is acceptable, since the brief makes the phone mock optional.
