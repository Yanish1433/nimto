import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";
import { BELL_SRC, INIT_SCRIPT, latticeTiles, markOpened, OPENED_KEY, openCard, shouldPlayOpening, showFront, wasOpened } from "./motion-env";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Great_Vibes: font };
});

const Lokta = (await import("./Lokta")).default;
const Opening = (await import("./Opening")).default;
const base = sampleWeddings.find((w) => w.template === "lokta") as Wedding;

describe("Lokta opening markup", () => {
  it("renders a real light button and a skip button", () => {
    const html = renderToStaticMarkup(<Opening first={base.couple.first} second={base.couple.second} />);
    expect(html).toMatch(/<button type="button"[^>]*class="lkp-o-open"/);
    expect(html).toMatch(/<button type="button" class="lkp-o-skip">Skip<\/button>/);
    expect(html).toContain("Tap to light the lamp");
    expect(html).toContain("दियो बाल्नुहोस्");
  });

  it("is on the live page, but not in preview mode", () => {
    const live = renderToStaticMarkup(<Lokta wedding={base} />);
    expect(live).toContain("lkp-o-open");
    expect(live).toContain("lokta-opened");
    const preview = renderToStaticMarkup(<Lokta wedding={base} preview />);
    expect(preview).not.toContain("lkp-o");
    expect(preview).not.toContain("<script");
    expect(preview).toContain("शुभ विवाह");
  });

  it("server markup has no hidden-state attribute, no audio and no sound button", () => {
    const html = renderToStaticMarkup(<Lokta wedding={base} />);
    const root = html.match(/<div data-tpl="lokta"[^>]*>/)?.[0] ?? "";
    expect(root).not.toContain("data-lk");
    expect(html).not.toContain("<audio");
    expect(html).not.toContain("lkp-sound");
  });
});

describe("opening rules", () => {
  it("plays only on the live page, with motion allowed, once per session", () => {
    expect(shouldPlayOpening({ reducedMotion: false, opened: false })).toBe(true);
    expect(shouldPlayOpening({ preview: true, reducedMotion: false, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: true, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: false, opened: true })).toBe(false);
  });

  it("the inline script keeps its own key and attributes, apart from Mangal's", () => {
    expect(OPENED_KEY).toBe("lokta-opened");
    expect(INIT_SCRIPT).toContain("prefers-reduced-motion: reduce");
    expect(INIT_SCRIPT).toContain(OPENED_KEY);
    expect(INIT_SCRIPT).toContain("data-lkm");
    expect(INIT_SCRIPT).not.toContain("data-mg");
    expect(INIT_SCRIPT).toMatch(/try\{.*sessionStorage.*\}catch/);
  });

  it("remembers the open in a store, and survives a store that throws", () => {
    const data = new Map<string, string>();
    const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    expect(wasOpened(store)).toBe(false);
    markOpened(store);
    expect(wasOpened(store)).toBe(true);
    const broken = { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } };
    expect(wasOpened(broken)).toBe(false);
    expect(() => markOpened(broken)).not.toThrow();
  });

  it("the tap starts the audio first, synchronously, then saves and calls onOpen", () => {
    const order: string[] = [];
    openCard({ playAudio: () => order.push("audio"), save: () => order.push("save"), onOpen: () => order.push("onOpen") });
    expect(order).toEqual(["audio", "save", "onOpen"]);
  });

  it("has no bell sound until a file is configured", () => {
    expect(BELL_SRC).toBeNull();
  });

  it("shows the card front plain when the animation library is not there in time", () => {
    const added: string[] = [];
    const root = { classList: { add: (...c: string[]) => void added.push(...c) } };
    const play = vi.fn();
    expect(showFront(root, null, play)).toBe(false);
    expect(play).not.toHaveBeenCalled();
    expect(added).toContain("lkp-plain");

    added.length = 0;
    expect(showFront(root, "gsap", play)).toBe(true);
    expect(play).toHaveBeenCalledWith("gsap");
    expect(added).toEqual([]);
  });

  it("the plain front cancels every hidden start state of the words", () => {
    const css = readFileSync(new URL("./lokta.css", import.meta.url), "utf8");
    const rule = css.match(/\.lkp-plain :is\(([^)]*)\)/)?.[1] ?? "";
    for (const c of [".lkp-roof", ".lkp-shubh", ".lkp-in", ".lkp-amp"]) expect(rule).toContain(c);
    expect(css).toMatch(/\.lkp-plain \.lkp-nm \{\s*clip-path: none;/);
  });

  it("dissolves at most 48 diamonds, the centre first and the corners last", () => {
    const tiles = latticeTiles(650);
    expect(tiles.length).toBeLessThanOrEqual(48);
    expect(tiles.find((t) => t.i === 3 && t.j === 5)?.delay).toBe(0);
    expect(tiles.find((t) => t.i === 0 && t.j === 0)?.delay).toBe(650);
  });
});
