import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { sampleWeddings } from "../../lib/sample-wedding";
import type { Wedding } from "../../lib/wedding";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class" });
  return { Pinyon_Script: font, Italiana: font, Mukta: font, Amita: font };
});

const Gulab = (await import("./Gulab")).default;
const base = sampleWeddings.find((w) => w.template === "gulab") as Wedding;

describe("Gulab Arch", () => {
  it("renders the cover, the gallery and both scripts from a full wedding", () => {
    const html = renderToStaticMarkup(<Gulab wedding={base} />);
    expect(html).toContain("gl-cover-img");
    expect(html).toContain("tp-grid");
    expect(html).toContain("रोहन");
    expect(html).toContain("Rohan");
  });

  it("hides the cover frame and the gallery when there are no photos", () => {
    const html = renderToStaticMarkup(<Gulab wedding={{ ...base, photos: { cover: null, gallery: [] } }} />);
    expect(html).not.toContain("gl-cover");
    expect(html).not.toContain("tp-grid");
    expect(html).toContain("Rohan");
  });

  it("hides the photo sections when photos is absent, and survives empty story and events", () => {
    const w: Wedding = { ...base, photos: undefined, events: [], story: { en: "", ne: "" } };
    const html = renderToStaticMarkup(<Gulab wedding={w} />);
    expect(html).not.toContain("gl-cover-img");
    expect(html).not.toContain("tp-grid");
    expect(html).not.toContain("gl-events");
    expect(html).not.toContain("gl-story");
  });

  it("shows a free-form date as plain text", () => {
    const html = renderToStaticMarkup(<Gulab wedding={{ ...base, date: { ad: "Spring 2028", bs: "" } }} />);
    expect(html).toContain("Spring 2028");
  });
});
