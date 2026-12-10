import type { gsap as Gsap } from "gsap";

// The one mandala. Every .mdl copy (one per section from Offer to the finale, each clipped to its section) is given
// the same screen transform from here. One scrubbed tween runs from the moment Offer appears until the finale fills
// the screen: right in Offer, left in Chat, right in Steps, left in Designs, right in Plans, then centred in the
// finale, turning the whole way. It glides sideways while a section boundary crosses the screen and rests between.

type Stop = { at: number; x: number; y: number; k: number };

const TURN = 300; // degrees, over the whole journey

export function travelMandala(gsap: typeof Gsap): () => void {
  const copies = gsap.utils.toArray<HTMLElement>(".mdl");
  const sections = copies.map((c) => c.closest("section")!);
  if (copies.length < 2) return () => {};
  copies.forEach((c) => c.setAttribute("data-travel", ""));

  const setX = gsap.quickSetter(copies, "x", "px");
  const setY = gsap.quickSetter(copies, "y", "px");
  const setTurn = gsap.quickSetter(copies, "rotation", "deg");
  const setScaleX = gsap.quickSetter(copies, "scaleX");
  const setScaleY = gsap.quickSetter(copies, "scaleY");

  const topOf = (el: Element) => el.getBoundingClientRect().top + window.scrollY;
  const from = () => topOf(sections[0]) - window.innerHeight;
  const to = () => topOf(sections[sections.length - 1]);

  let stops: Stop[] = [];
  const measure = () => {
    const vw = document.documentElement.clientWidth;
    // Read on refresh only, so a phone's address bar hiding does not move the mandala.
    const vh = window.innerHeight;
    const box = copies[0].offsetWidth; // the finale size; elsewhere it is scaled to the side size
    const phone = vw <= 640;
    const side = phone ? 0.8 * vw : Math.min(760, Math.max(380, 0.52 * vw));
    const right = phone ? 0.88 * vw : 1.18 * vw - side / 2;
    const k = side / box;
    const tops = sections.map(topOf);
    const last = sections.length - 1;
    const finale = sections[last].querySelector<HTMLElement>("[data-temple-stage]")!;
    stops = [{ at: tops[0] - vh, x: right, y: 0.85 * vh, k: k * 0.6 }];
    for (let i = 0; i < last; i++) {
      const x = i % 2 ? vw - right : right;
      let arrive = tops[i] - 0.2 * vh;
      let leave = tops[i + 1] - 0.8 * vh;
      if (leave < arrive) arrive = leave = (arrive + leave) / 2;
      stops.push({ at: arrive, x, y: vh / 2, k }, { at: leave, x, y: vh / 2, k });
    }
    stops.push({ at: tops[last], x: vw / 2, y: 0.54 * finale.offsetHeight, k: 1 });
  };

  const render = (p: number) => {
    const at = from() + p * (to() - from());
    let i = 1;
    while (i < stops.length - 1 && stops[i].at < at) i++;
    const a = stops[i - 1];
    const b = stops[i];
    let u = Math.min(1, Math.max(0, (at - a.at) / (b.at - a.at || 1)));
    u = u * u * (3 - 2 * u);
    const half = copies[0].offsetWidth / 2;
    const k = a.k + (b.k - a.k) * u;
    setX(a.x + (b.x - a.x) * u - half);
    setY(a.y + (b.y - a.y) * u - half);
    setScaleX(k);
    setScaleY(k);
    setTurn(p * TURN);
  };

  const state = { p: 0 };
  measure();
  gsap.to(state, {
    p: 1,
    ease: "none",
    onUpdate: () => render(state.p),
    scrollTrigger: {
      start: from,
      end: to,
      scrub: 0.6,
      invalidateOnRefresh: true,
      // Measure after every section above has taken its final height (the chat pin adds some).
      refreshPriority: -1,
      onRefresh: () => {
        measure();
        render(state.p);
      },
    },
  });
  render(state.p);

  // Only the copies whose section is on screen are painted and promoted to their own layer.
  const seen = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.querySelector(".mdl")?.toggleAttribute("data-live", e.isIntersecting)),
    { rootMargin: "100px 0px" },
  );
  copies.forEach((c) => seen.observe(c.parentElement!));

  return () => {
    seen.disconnect();
    copies.forEach((c) => {
      c.removeAttribute("data-travel");
      c.removeAttribute("data-live");
      c.removeAttribute("style");
    });
  };
}
