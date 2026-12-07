# D1, change 1: carry on, and build it to be reused

The usage limit has reset. Carry on from your report's notes to checkpoint 1 (hero + envelope, screenshots at 390 and 1440 from a production build), then stop as the brief says.

The captain added (2026-12-07): "it can reused again like we're going to build a website generator." Nimto is a website generator, so build the pieces to be reused by the wedding templates later, not as one-off landing code:
- **Design tokens** (colours, type scale, spacing, radii, motion durations and easing) as CSS custom properties in one place, so a template can override them with its own palette and fonts.
- **Motion primitives:** the scroll-reveal (IntersectionObserver) and the envelope/card-opening as small standalone components with props (colours, names, text in both languages), reduced-motion handled inside them. No wedding-specific or landing-specific text baked in.
- **Section building blocks** where a wedding page needs the same shape (section heading, device frame, event card), kept generic.
- Put them in `src/components/` (e.g. `src/components/ui/`, `src/components/motion/`); landing-only pieces stay in `src/components/marketing/`. Say in the report which pieces a template can reuse.
- Don't change the existing templates in this task; reuse comes in Phase 2.

Same rules and boundaries as the brief (`src/components/**` is in bounds). Report first.
