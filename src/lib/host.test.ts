import { describe, expect, it } from "vitest";
import { parseHost } from "./host";

const root = "nimto.com";
const wedding = (slug: string) => ({ kind: "wedding", slug });

describe("parseHost", () => {
  it("root domain is the app", () => {
    expect(parseHost("nimto.com", root)).toEqual({ kind: "app" });
  });
  it("www is the app", () => {
    expect(parseHost("www.nimto.com", root)).toEqual({ kind: "app" });
  });
  it("one-level subdomain is a wedding", () => {
    expect(parseHost("ram-sita.nimto.com", root)).toEqual(wedding("ram-sita"));
  });
  it("handles a port on the host", () => {
    expect(parseHost("ram-sita.localhost:3000", "localhost:3000")).toEqual(wedding("ram-sita"));
    expect(parseHost("localhost:3000", "localhost:3000")).toEqual({ kind: "app" });
  });
  it("ignores the port number so any dev port works", () => {
    expect(parseHost("localhost:4310", "localhost:3000")).toEqual({ kind: "app" });
  });
  it("lowercases the host", () => {
    expect(parseHost("Ram-Sita.NIMTO.com", root)).toEqual(wedding("ram-sita"));
  });
  it("accepts digits in a slug", () => {
    expect(parseHost("ram2sita2083.nimto.com", root)).toEqual(wedding("ram2sita2083"));
  });
  it("rejects reserved names", () => {
    for (const name of ["app", "api", "admin", "dashboard", "mail", "static", "assets", "nimto"]) {
      expect(parseHost(`${name}.nimto.com`, root)).toEqual({ kind: "invalid" });
    }
  });
  it("rejects a slug that is too short", () => {
    expect(parseHost("ab.nimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects a slug that is too long", () => {
    expect(parseHost(`${"a".repeat(41)}.nimto.com`, root)).toEqual({ kind: "invalid" });
    expect(parseHost(`${"a".repeat(40)}.nimto.com`, root)).toEqual(wedding("a".repeat(40)));
  });
  it("rejects double hyphens", () => {
    expect(parseHost("ram--sita.nimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects leading or trailing hyphens", () => {
    expect(parseHost("-ram.nimto.com", root)).toEqual({ kind: "invalid" });
    expect(parseHost("ram-.nimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects characters outside a-z, 0-9 and hyphen", () => {
    expect(parseHost("ram_sita.nimto.com", root)).toEqual({ kind: "invalid" });
    expect(parseHost("ram sita.nimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects a two-level subdomain", () => {
    expect(parseHost("a.ram-sita.nimto.com", root)).toEqual({ kind: "invalid" });
    expect(parseHost("www.ram-sita.nimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects another domain", () => {
    expect(parseHost("ram-sita.example.com", root)).toEqual({ kind: "invalid" });
    expect(parseHost("evilnimto.com", root)).toEqual({ kind: "invalid" });
  });
  it("rejects an empty host", () => {
    expect(parseHost("", root)).toEqual({ kind: "invalid" });
    expect(parseHost(":3000", root)).toEqual({ kind: "invalid" });
  });
  it("ignores a trailing dot", () => {
    expect(parseHost("nimto.com.", root)).toEqual({ kind: "app" });
    expect(parseHost("ram-sita.nimto.com.", root)).toEqual(wedding("ram-sita"));
  });

  describe("separate app host (portfolio on the root domain)", () => {
    const domain = "yanish.com.np";
    const appHost = "nimto.yanish.com.np";
    const parse = (host: string) => parseHost(host, domain, false, appHost);

    it("the app host is the app", () => {
      expect(parse("nimto.yanish.com.np")).toEqual({ kind: "app" });
      expect(parse("Nimto.Yanish.com.np:8787")).toEqual({ kind: "app" });
    });
    it("the bare root domain is never ours", () => {
      expect(parse("yanish.com.np")).toEqual({ kind: "invalid" });
      expect(parse("yanish.com.np:443")).toEqual({ kind: "invalid" });
    });
    it("www is never ours", () => {
      expect(parse("www.yanish.com.np")).toEqual({ kind: "invalid" });
    });
    it("a wedding slug is a wedding", () => {
      expect(parse("ram-sita.yanish.com.np")).toEqual(wedding("ram-sita"));
      expect(parse("ram-sita.yanish.com.np:8787")).toEqual(wedding("ram-sita"));
    });
    it("a two-level subdomain of the app host is invalid", () => {
      expect(parse("ram-sita.nimto.yanish.com.np")).toEqual({ kind: "invalid" });
    });
    it("another domain is invalid", () => {
      expect(parse("nimto.example.com")).toEqual({ kind: "invalid" });
    });
  });

  describe("IP hosts (development only)", () => {
    it("are invalid by default", () => {
      expect(parseHost("127.0.0.1:3000", "localhost:3000")).toEqual({ kind: "invalid" });
    });
    it("are the app when allowed", () => {
      expect(parseHost("127.0.0.1", "localhost:3000", true)).toEqual({ kind: "app" });
      expect(parseHost("192.168.1.20:3000", "localhost:3000", true)).toEqual({ kind: "app" });
    });
    it("do not make other hosts valid", () => {
      expect(parseHost("192.168.1.20.evil.com", "localhost:3000", true)).toEqual({ kind: "invalid" });
      expect(parseHost("example.com", "localhost:3000", true)).toEqual({ kind: "invalid" });
    });
  });
});
