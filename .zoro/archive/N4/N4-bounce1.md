# N4, bounce 1: speed, tests, and make it read as Newari craft

A fresh review found these. Fix all of them, rerun lint, typecheck, test, build and the boot check, retake the three screenshots (plus one at 1280 px), commit (Conventional Commits, no AI credit), and rewrite your STATUS in `C:/wedding/.zoro/reports/N4.md` with the green outputs pasted. Your previous report is saved as `N4-round1.md`. Same rules as the brief. This bounce also allows one change to `src/templates/sindoor/Sindoor.tsx`: the `preload: false` font option, nothing else.

## Speed and correctness
1. **must-fix: both templates' fonts on every page.** Add `preload: false` to the `next/font` calls in `Dabu.tsx` and `Sindoor.tsx`, so a face is fetched only when text uses it. Check in the built HTML of `ram-sita` that no Laila/Hind preload link remains, and in `sujan-anjali` that no Rozha/Martel one does. Paste what you saw.
2. **should-fix: no test proves Sindoor renders Sindoor.** Let boot-check cases list texts that must be absent. Assert `ram-sita` has a Sindoor-only marker (e.g. `sd-card`) and not `db-window`, and `sujan-anjali` has `db-window` and not `sd-card`. Make the registry unit test check each entry's `id` matches its key.
3. **should-fix: petals pop out.** At 6 s every petal vanishes in one frame. Stop spawning at 6 s and let them fall out, or fade over the last ~800 ms, then stop the loop and remove the resize listener. Scale the canvas by `devicePixelRatio`.
4. **should-fix: petal size unmeasured.** After the build, find the client chunk containing the petals and paste its raw and gzip size. It must stay under 5 KB gzip; if not, say why.
5. **The registry comment is false.** `next/dynamic` doesn't split anything here: use plain static imports and drop the comment.

## Make it a template worth paying for (plan §6.2: "Events framed in a carved Newari window (*ankhijhyal*) outline"; brief: "should read as Newari craft, not as Sindoor recoloured")
6. **Redraw the window** (`Window.tsx`). The stepped top reads as a ziggurat and the hatch as a certificate frame. A Newari window has three features; draw all three in inline SVG:
   - a lintel and sill that run well past the frame on both sides and taper to carved ends (the most recognisable cue);
   - a semicircular or cusped torana tympanum over the opening;
   - a latticed "eye" screen band set inside the frame, not a uniform hatch round the edge.

   Text still sits on a flat lime-wash pane, never on pattern. It must scale from 360 px to desktop.
7. **Hero needs one Newari element.** Add a brick-bond (*dachi apa*) course or a carved wooden beam with struts along the top border band only, never behind the names.
8. **Carry the craft below the events.** Use a small window or brick-course divider between Story, Info and RSVP instead of the plain line, and style the RSVP button as a wooden plaque with gold corner studs (still a disabled button, real text, contrast ≥ 4.5:1).
9. **Shutters vanish mid-swing.** With `backface-visibility: hidden` and ±115°, the doors disappear past 90°. Give each shutter a carved inner face (`::after` with `rotateY(180deg)`), or stop at about 100° with a shadow, so they read as wooden shutters swinging open on hinges. Keep the total near 1.2 s, the no-JS skip and the reduced-motion rule.
10. **1280 px:** the Bhoj window has a large empty pane. Top-align the content, or size the panes to their content.

Limit: 45 min. Report first.
