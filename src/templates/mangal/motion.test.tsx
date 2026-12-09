import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";
import { INIT_SCRIPT, markOpened, OPENED_KEY, openCard, SHEHNAI_SRC, shouldPlayOpening, wasOpened } from "./motion-env";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Cormorant_Garamond: font, Tiro_Devanagari_Hindi: font, Parisienne: font };
});

const Mangal = (await import("./Mangal")).default;
const Opening = (await import("./Opening")).default;
const base = sampleWeddings.find((w) => w.template === "mangal") as Wedding;

describe("Mangal opening markup", () => {
  it("renders a real open button and a skip button", () => {
    const html = renderToStaticMarkup(<Opening first={base.couple.first} second={base.couple.second} />);
    expect(html).toMatch(/<button type="button"[^>]*class="mgo-open"/);
    expect(html).toMatch(/<button type="button" class="mgo-skip">Skip<\/button>/);
    expect(html).toContain("Tap to open");
    expect(html).toContain("खोल्न थिच्नुहोस्");
  });

  it("is on the live page, but not in preview mode", () => {
    const live = renderToStaticMarkup(<Mangal wedding={base} />);
    expect(live).toContain("mgo-open");
    expect(live).toContain("mangal-opened");
    const preview = renderToStaticMarkup(<Mangal wedding={base} preview />);
    expect(preview).not.toContain("mgo");
    expect(preview).not.toContain("<script");
    expect(preview).toContain("Lord Ganesh");
  });

  it("server markup has no hidden-state attribute: without JS the whole card shows", () => {
    const html = renderToStaticMarkup(<Mangal wedding={base} />);
    const root = html.match(/<div data-tpl="mangal"[^>]*>/)?.[0] ?? "";
    expect(root).not.toContain("data-mg");
    expect(html).not.toContain("<audio");
    expect(html).not.toContain("mg-sound");
  });
});

describe("opening rules", () => {
  it("plays only on the live page, with motion allowed, once per session", () => {
    expect(shouldPlayOpening({ reducedMotion: false, opened: false })).toBe(true);
    expect(shouldPlayOpening({ preview: true, reducedMotion: false, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: true, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: false, opened: true })).toBe(false);
  });

  it("the inline script skips everything for reduced motion and reads the session flag", () => {
    expect(INIT_SCRIPT).toContain("prefers-reduced-motion: reduce");
    expect(INIT_SCRIPT).toContain(OPENED_KEY);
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

  it("the open tap starts the audio first, synchronously, then saves and calls onOpen", () => {
    const order: string[] = [];
    openCard({ playAudio: () => order.push("audio"), save: () => order.push("save"), onOpen: () => order.push("onOpen") });
    expect(order).toEqual(["audio", "save", "onOpen"]);
  });

  it("has no shehnai until a file is configured", () => {
    expect(SHEHNAI_SRC).toBeNull();
  });
});
