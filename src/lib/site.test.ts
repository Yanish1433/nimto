import { describe, expect, it } from "vitest";
import { site, weddingHost, weddingUrl } from "./site";

describe("weddingUrl", () => {
  it("uses https on a real domain", () => {
    expect(weddingUrl("ram-sita", "yanish.com.np")).toBe("https://ram-sita.yanish.com.np");
  });
  it("uses http on localhost and keeps the port", () => {
    expect(weddingUrl("ram-sita", "localhost:3000")).toBe("http://ram-sita.localhost:3000");
  });
  it("cleans case and a trailing dot", () => {
    expect(weddingUrl("ram-sita", " Yanish.com.np. ")).toBe("https://ram-sita.yanish.com.np");
  });
});

describe("weddingHost", () => {
  it("has no protocol", () => {
    expect(weddingHost("ram-sita", "yanish.com.np")).toBe("ram-sita.yanish.com.np");
  });
});

describe("site.contact", () => {
  it("holds only strings, so an empty one can hide its link", () => {
    for (const value of Object.values(site.contact)) expect(typeof value).toBe("string");
  });
});
