import { describe, expect, it } from "vitest";
import { appUrl, contactLinks, site, weddingHost, weddingUrl } from "./site";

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

describe("appUrl", () => {
  it("serves the app host over https", () => {
    expect(appUrl("nimto.yanish.com.np")).toBe("https://nimto.yanish.com.np");
  });
  it("uses http on localhost", () => {
    expect(appUrl("localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("contactLinks", () => {
  const empty = { email: "", whatsapp: "", facebook: "", instagram: "" };
  it("shows nothing while every value is empty", () => {
    expect(contactLinks(empty)).toEqual([]);
  });
  it("hides an empty value and keeps the filled ones in order", () => {
    const links = contactLinks({ ...empty, email: "hello@nimto.example", instagram: "https://instagram.com/nimto" });
    expect(links.map((l) => l.key)).toEqual(["email", "instagram"]);
    expect(links[0].href).toBe("mailto:hello@nimto.example");
  });
  it("turns a WhatsApp number into a wa.me link with digits only", () => {
    expect(contactLinks({ ...empty, whatsapp: "+977 980-0000000" })[0].href).toBe("https://wa.me/9779800000000");
  });
  it("never links a page address that is not https", () => {
    expect(contactLinks({ ...empty, facebook: "javascript:alert(1)" })).toEqual([]);
  });
});
