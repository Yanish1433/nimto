# D1, change 3: checkpoint approved with two fixes; build the full site

The captain is away (AFK) and asked the crew to keep building. The first mate checked checkpoint 1 against the brief: the direction, hero, envelope, tokens and reusable pieces are approved. Carry on with steps 5–10 of the brief, with these fixes:

1. **The sample link in the hero says `ram-sita.localhost:4300`.** On the live site it must read `ram-sita.yanish.com.np`. Make sure it is built from the existing host config (`NEXT_PUBLIC_ROOT_DOMAIN`), never hard-coded, and build for screenshots with `NEXT_PUBLIC_ROOT_DOMAIN=yanish.com.np` and `NEXT_PUBLIC_APP_HOST=nimto.yanish.com.np` set (no secrets needed), so the screenshots show what the live site shows.
2. **The envelope section at 1440** leaves a large empty area under the text on the left. Fill it with the per-ceremony details you suggested (or tighten the section) so it sits within one screen.

**Optional images from the design crewmate** (generated with Gemini for this project, licence: own work, captain's account) in `C:/wedding/design/agy/AGY1/` (read-only; copy what you use into `public/marketing/`, optimised to AVIF/WebP, sized):
- `lokta-paper-tile-a.png` or `-b`: a subtle paper texture for the Lokta ground, if it stays light and fast.
- `marigold-garland.png`: a divider or decoration (never behind text).
- `og-background-a.png`: the base for the static OG image (add the text in code or at build time).
- Don't use the `envelope-*.png` files; keep your CSS envelope, which animates.
List any you use in the report's image table.

Before you start, if your context is large, run `/compact` first. Same rules, boundaries and limits as the brief (full site: 120 min). Report first.
