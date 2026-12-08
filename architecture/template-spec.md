# Nimto Wedding Templates — Design & Reference Architecture

Created for handoff to the next implementation agent (e.g. `N8` / `src/templates/`), aligned with [nimto-mvp-plan.md](../nimto-mvp-plan.md).

## Files in `architecture/`

- **Interactive scrollable preview (Desktop + Mobile + EN/NE):** [template-preview.html](./template-preview.html)
- **Reference images (user-provided inspiration, rebuild with Nimto fonts/motifs per `nimto-mvp-plan.md` §2):**
  - [ref1-chameli.jpg](./assets/ref1-chameli.jpg) — Rectangular gold frame, white blossom + sage leaf corners, top-right quote, script names, 3-column AD date + BS date.
  - [ref2-gulab-arch.jpg](./assets/ref2-gulab-arch.jpg) — Scalloped baroque-arch double-gold frame, champagne silk ribbon accents, blush roses, gold filigree crests, 3-column date band, map-pin venue block.
- **Static concept mockups (free tier):**
  - [template-sindoor-free.jpg](./assets/template-sindoor-free.jpg)
  - [template-lokta-free.jpg](./assets/template-lokta-free.jpg)
  - [template-janti-free.jpg](./assets/template-janti-free.jpg)
- **Sample Nepali couple portrait used in preview:** [photo_couple_hero.jpg](./assets/photo_couple_hero.jpg)

## Template Concepts Included in `template-preview.html`

1. **Ref #1 · Chameli Card**
   - Warm ivory parchment (`#F6F0E4` / `#FAF6EC`), bronze-gold `#9A7A47`, espresso ink `#3C3024`
   - Fonts: `Alex Brush` + `Cinzel` + `Cormorant Garamond` + `Tiro Devanagari Hindi`
   - Signature: Rectangular gold frame, floral corner sprays, 3-column `DAY | MONTH DD YYYY | TIME` lockup, BS date below, arched/framed couple photo below card.
2. **Ref #2 · Gulab Arch**
   - Warm sunlit parchment (`#F4EDE3` / `#F9F5EE`), gold `#A58447`, ink `#47392B`
   - Fonts: `Great Vibes` + `Cinzel` + `Cormorant Garamond` + `Tiro Devanagari Hindi`
   - Signature: Baroque arched double-gold frame, champagne corner ribbons, blush rose corner sprays, gold filigree crests, 3-column date band, venue pin.
3. **Sindoor (Free)** — Red `#B3122E`, Marigold `#F2A007`, Gold `#C8A24A`, Ivory `#FBF6EC`, `Rozha One` + `Martel` + `Cormorant Garamond`.
4. **Lokta (Free)** — Handmade paper `#F3EEE4`, Ink `#1F1D1A`, Dhaka maroon `#7A1F2B`, `Cormorant Garamond` + `Tiro Devanagari Hindi` + `Anek Devanagari`, top Dhaka weave band, centered 4:5 couple photo, vertical ceremony timeline.
5. **Janti (Free)** — Cream `#FFF8EC`, Prayer-flag `#2E6FD8`, `#D93A3A`, `#2E9E5B`, `#F2C230`, `Kalam` + `Mukta`, bunting flags, folk stamp badges on ceremony cards.

## Responsive & Section Rules Verified

- Full responsive website (no phone bezel on live `*.nimto.com` pages):
  - **Desktop:** Centered hero card/photo, 3-column ceremony grid, `1.4fr 1fr` 2-row bento gallery grid (`wide` photo spanning 2 rows flush with 2 stacked right-hand tiles).
  - **Mobile:** Single-column stack, wide cover tile + 2 square gallery tiles.
- Sections in scroll order: Hero (Names, Date AD+BS, Venue + Map) → Couple Photo → Ceremonies → Photo Gallery (free: cover only; paid: cover + up to 10 gallery photos) → Our Story (EN + NE) → Venue & Contact → Kindly RSVP → `Made with Nimto` footer (free tier only).
