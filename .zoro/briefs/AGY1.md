# Brief: agy (Antigravity), task AGY1 (design and image crewmate: first image set for the landing page)

You're the design and image crewmate on Nimto, a wedding invitation website builder for Nepal. The first mate (a Claude session) gives you jobs; the captain sends reference images for later jobs. Another crewmate is building the landing page code in a separate folder; your images may go into it after review.

## Brand (from the plan, §6.1 and §6.5)
- Concept: printed card, handmade paper, festive restraint. A beautiful Nepali nimto (invitation card), not SaaS.
- Colours: Lokta `#F6F0E4` (paper background), Patra `#FFFFFF`, Masi ink `#231A16`, Sindoor red `#B3122E`, Sayapatri marigold `#E89B0C` (decoration only), Pati leaf green `#2F6B4F`.
- Avoid: stock "Indian wedding" photos, people's faces, mandalas or gold patterns busy enough to sit behind text, purple/blue gradients, glossy 3D, any text inside images (AI text comes out garbled).

## Job: make these images
1. `lokta-paper-tile.png`: seamless handmade lokta-paper texture, 1024×1024, very subtle fibres, tone near `#F6F0E4`. It must tile without visible seams.
2. `envelope-closed.png` and `envelope-open.png`: a flat, elegant nimto envelope seen from the front, Sindoor red with a marigold-coloured wax seal; the open one shows a cream card half out. Transparent background, 1600 px wide. Same envelope in both.
3. `marigold-garland.png`: a horizontal sayapatri (marigold) garland strip with a few green leaves, transparent background, 2400×400.
4. `dhaka-tile.png`: a seamless tile inspired by Nepali dhaka weave, in Sindoor, Masi and Lokta only, 512×512, quiet enough for a section band (never behind body text).
5. `og-background.png`: 1200×630 social-preview background: Lokta paper, envelope or garland on one side, the left half clear for text the code adds later. No text in the image.

Make 2 variants of each where you're unsure, named `-a` / `-b`.

## Where to write
- Images only into `C:/wedding/design/agy/AGY1/`, plus `C:/wedding/design/agy/AGY1/README.md` listing each file: what it is, size, the prompt you used, and the model.
- Status to `C:/wedding/.zoro/reports/AGY1.md`: `STATUS: done | failed`, the file list, and anything you couldn't make and why.

## Never
- Edit, move or delete any file outside `C:/wedding/design/agy/` and that one report file. No changes to `src/`, `architecture/`, `scripts/`, `supabase/`, `.zoro/` (except the report), config files, `nimto-mvp-plan.md`, `README.md`.
- Any git command, package install, server, build or deploy.
- Copy images or logos from other websites, or use `architecture/assets/ref1-*` / `ref2-*` as a source.
- Write a person's real name, email or a home-folder path in any file.

When the report is written, stop and wait. The captain will send references for the next job.
