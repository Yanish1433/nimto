import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";
import { INIT_SCRIPT, markOpened, OPENED_KEY, PAINT_MS, shouldPlayOpening, showFront, wasOpened } from "./motion-env";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Kalam: font, Kaushan_Script: font, Lora: font };
});

const Mithila = (await import("./Mithila")).default;
const Opening = (await import("./Opening")).default;
const base = sampleWeddings.find((w) => w.template === "mithila") as Wedding;
const css = readFileSync(new URL("./mithila.css", import.meta.url), "utf8");

// Runs the inline script against a fake page.
function runInit(o: { reduced?: boolean; stored?: string | null; throws?: boolean }) {
  const attrs: Record<string, string> = {};
  const document = { currentScript: { parentElement: { setAttribute: (k: string, v: string) => void (attrs[k] = v) } } };
  const window = { matchMedia: () => ({ matches: !!o.reduced }) };
  const sessionStorage = {
    getItem: () => {
      if (o.throws) throw new Error("denied");
      return o.stored ?? null;
    },
  };
  new Function("document", "window", "sessionStorage", INIT_SCRIPT)(document, window, sessionStorage);
  return attrs;
}

describe("Mithila opening markup", () => {
  it("renders a real paint button and a skip button", () => {
    const html = renderToStaticMarkup(<Opening first={base.couple.first} second={base.couple.second} />);
    expect(html).toMatch(/<button type="button"[^>]*class="mtp-o-open"/);
    expect(html).toMatch(/<button type="button" class="mtp-o-skip">Skip<\/button>/);
    expect(html).toContain("Tap to paint the card");
    expect(html).toContain("कार्डमा रङ भर्नुहोस्");
  });

  it("is on the live page, but not in preview mode", () => {
    const live = renderToStaticMarkup(<Mithila wedding={base} />);
    expect(live).toContain("mtp-o-open");
    expect(live).toContain("mithila-opened");
    const preview = renderToStaticMarkup(<Mithila wedding={base} preview />);
    expect(preview).not.toContain("mtp-o");
    expect(preview).not.toContain("<script");
    expect(preview).toContain("शुभ विवाह");
  });

  it("server markup has no hidden-state attribute and no audio", () => {
    const html = renderToStaticMarkup(<Mithila wedding={base} />);
    const root = html.match(/<div data-tpl="mithila"[^>]*>/)?.[0] ?? "";
    expect(root).not.toContain("data-mt");
    expect(html).not.toContain("<audio");
  });
});

describe("opening rules", () => {
  it("plays only on the live page, with motion allowed, once per session", () => {
    expect(shouldPlayOpening({ reducedMotion: false, opened: false })).toBe(true);
    expect(shouldPlayOpening({ preview: true, reducedMotion: false, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: true, opened: false })).toBe(false);
    expect(shouldPlayOpening({ reducedMotion: false, opened: true })).toBe(false);
  });

  it("the inline script blanks the sheet on a first visit only, with its own key and attributes", () => {
    expect(OPENED_KEY).toBe("mithila-opened");
    expect(runInit({})).toEqual({ "data-mtm": "", "data-mt": "closed" });
    expect(runInit({ stored: "1" })).toEqual({ "data-mtm": "", "data-mt": "ready" });
    expect(runInit({ reduced: true })).toEqual({});
    expect(runInit({ throws: true })).toEqual({ "data-mtm": "", "data-mt": "closed" });
    expect(INIT_SCRIPT).not.toContain("data-lk");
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

  it("shows the card as it is when the animation library is not there in time", () => {
    const removed: string[] = [];
    const root = { removeAttribute: (n: string) => void removed.push(n) };
    const play = vi.fn();
    expect(showFront(root, null, play)).toBe(false);
    expect(play).not.toHaveBeenCalled();
    expect(removed).toEqual(["data-mtm"]);

    removed.length = 0;
    expect(showFront(root, "gsap", play)).toBe(true);
    expect(play).toHaveBeenCalledWith("gsap");
    expect(removed).toEqual([]);
  });

  it("paints the whole card within three seconds, without blur or an animated mask", () => {
    expect(PAINT_MS).toBeLessThanOrEqual(3000);
    expect(css).not.toContain("filter: blur");
    expect(css).not.toContain("mask-image");
    // every piece: its ink at --at, its colour 0.65s later for 0.6s
    const html = renderToStaticMarkup(<Mithila wedding={base} />);
    const delays = [...html.matchAll(/--at:([\d.]+)s/g)].map((m) => Number(m[1]));
    expect(delays.length).toBeGreaterThan(10);
    expect((Math.max(...delays) + 0.65 + 0.6) * 1000).toBeLessThanOrEqual(PAINT_MS + 400);
  });

  it("hides nothing on the card unless the inline script armed it", () => {
    for (const rule of css.match(/^[^@{}\n][^{}]*\{[^}]*(visibility: hidden|opacity: 0;)[^}]*\}/gm) ?? []) {
      const selector = rule.slice(0, rule.indexOf("{"));
      if (/mtp-o-|^\s*(from|to|\d+%)/.test(selector)) continue;
      expect(selector).toMatch(/\[data-mtm?[=\]]/);
    }
  });
});
