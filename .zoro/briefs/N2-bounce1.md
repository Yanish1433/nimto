# N2, bounce 1: five corrections

A fresh review found these. Fix all five in your work folder, rerun lint, typecheck, test, build and the boot check, commit (Conventional Commits, no AI credit), and rewrite your STATUS in `C:/wedding/.zoro/reports/N2.md` with the green outputs pasted. Your previous report is saved as `N2-round1.md`. Same boundaries and rules as the brief.

1. **Boot check can pass on an empty page.** `scripts/boot-check.mjs:57`: "Ram" and "Mehendi" are both in `<title>` and `<meta name="description">`, so the check passes even if the template renders nothing. Match text only the rendered body has, for example `">Mehendi</h3>"`, `"Dress code"` and `"RSVP opens soon"`. Prove it: temporarily swap `<Sindoor …/>` for `<main />`, see the check FAIL, then restore it (say so in the report).
2. **404 page uses the system font and the wrong copy.** `src/app/not-found.tsx`: load Anek Devanagari for this page too (setting `font-body` alone won't work, because `--font-anek` is only set on the landing `<main>`). Use neutral copy, since app-host 404s land here too: "We couldn't find this page. Check the link you were sent." Simplest fix: put the brand font variables on `<html>`/`<body>` in `layout.tsx`, or load them in the not-found page. Say which you chose.
3. **Tap to skip needs JavaScript.** `src/templates/sindoor/CardOpen.tsx`: on slow 4G the overlay can end before hydration, so a tap does nothing. Make the skip work without JS: a visually hidden checkbox before the overlay, the overlay as a `<label htmlFor>`, and `#sd-skip:checked + .sd-card { display: none }`. Drop `"use client"` and `useState`. Keep `aria-hidden` and the reduced-motion rule.
4. **The intro takes 1.9 s; the spec says about 1.2 s.** `sindoor.css` lines 157, 195 and 203: cut the start delay to about 0.1 s and finish the fade by about 1.4 s in total.
5. **The description has a wrong date.** `src/app/w/[slug]/page.tsx:14`: the description says "Join us on 22 April 2027 … Mehendi", but the Mehendi is on 21 April. Use wording that is true, for example "from 21 April 2027", or leave out the event list.

Optional, only if trivial: delete the dead `.sd-event dt/dd` rules (`sindoor.css:105-112`).
Not now (logged for later): landing link built from `Host` (dynamic page), the `#C46A00` garland colour, the BS spelling.

Limit: 25 min. Report first.
