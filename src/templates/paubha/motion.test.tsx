import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";
import { INIT_SCRIPT, markOpened, OPENED_KEY, PAINT_MS, rollAt, ROLL_MS, shouldPlayOpening, showFront, wasOpened } from "./motion-env";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Allura: font, EB_Garamond: font, Noto_Serif_Devanagari: font };
});

const Paubha = (await import("./Paubha")).default;
const Opening = (await import("./Opening")).default;
const base = sampleWeddings.find((w) => w.template === "paubha") as Wedding;
const css = readFileSync(new URL("./paubha.css", import.meta.url), "utf8");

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

describe("Paubha opening markup", () => {
  it("renders a real unroll button and a skip button", () => {
    const html = renderToStaticMarkup(<Opening first={base.couple.first} second={base.couple.second} />);
    expect(html).toMatch(/<button type="button"[^>]*class="pbh-o-open"/);
    expect(html).toMatch(/<button type="button" class="pbh-o-skip">Skip<\/button>/);
    expect(html).toContain("Tap to unroll");
    expect(html).toContain("खोल्नुहोस्");
  });

  it("is on the live page, but not in preview mode", () => {
    const live = renderToStaticMarkup(<Paubha wedding={base} />);
    expect(live).toContain("pbh-o-open");
    expect(live).toContain("pbh-roller");
    expect(live).toContain("paubha-opened");
    const preview = renderToStaticMarkup(<Paubha wedding={base} preview />);
    expect(preview).not.toContain("pbh-o");
    expect(preview).not.toContain("pbh-roller");
    expect(preview).not.toContain("<script");
    expect(preview).toContain("शुभ विवाह");
  });

  it("server markup has no hidden-state attribute and no audio", () => {
    const html = renderToStaticMarkup(<Paubha wedding={base} />);
    const root = html.match(/<div data-tpl="paubha"[^>]*>/)?.[0] ?? "";
    expect(root).not.toContain("data-pb");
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

  it("the inline script rolls the scroll up on a first visit only, with its own key and attributes", () => {
    expect(OPENED_KEY).toBe("paubha-opened");
    expect(runInit({})).toEqual({ "data-pbm": "", "data-pb": "closed" });
    expect(runInit({ stored: "1" })).toEqual({ "data-pbm": "", "data-pb": "ready" });
    expect(runInit({ reduced: true })).toEqual({});
    expect(runInit({ throws: true })).toEqual({ "data-pbm": "", "data-pb": "closed" });
    expect(INIT_SCRIPT).not.toContain("data-mt");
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
    expect(removed).toEqual(["data-pbm"]);

    removed.length = 0;
    expect(showFront(root, "gsap", play)).toBe(true);
    expect(play).toHaveBeenCalledWith("gsap");
    expect(removed).toEqual([]);
  });

  it("rolls from nothing to the whole first screen", () => {
    expect(rollAt(0)).toBe(0);
    expect(rollAt(ROLL_MS / 2)).toBeCloseTo(0.5);
    expect(rollAt(ROLL_MS)).toBe(1);
    expect(rollAt(ROLL_MS * 3)).toBe(1);
  });

  it("unrolls the whole card within three seconds, without blur or an animated mask", () => {
    expect(PAINT_MS).toBeLessThanOrEqual(3000);
    expect(css).not.toContain("blur(");
    expect(css).not.toContain("mask-image");
    // each symbol: arrives at --at and takes 0.45s
    const html = renderToStaticMarkup(<Paubha wedding={base} />);
    const delays = [...html.matchAll(/--at:([\d.]+)s/g)].map((m) => Number(m[1]));
    expect(delays).toHaveLength(8);
    expect((Math.max(...delays) + 0.45) * 1000).toBeLessThanOrEqual(PAINT_MS);
  });

  it("hides nothing on the card unless the inline script armed it", () => {
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/^[^@{}\n][^{}]*\{[^}]*(visibility: hidden|opacity: 0;|clip-path: inset)[^}]*\}/gm) ?? [];
    expect(rules.length).toBeGreaterThan(4);
    for (const rule of rules) {
      const selector = rule.slice(0, rule.indexOf("{"));
      if (/^\s*(from|to|\d+%)/.test(selector)) continue;
      expect(selector).toMatch(/\[data-pbm?[=\]]/);
    }
  });
});
