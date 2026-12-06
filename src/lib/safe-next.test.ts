import { describe, expect, it } from "vitest";
import { safeNext } from "./safe-next";

describe("safeNext", () => {
  it.each([
    ["/dashboard", "/dashboard"],
    ["/", "/"],
    ["/dashboard?tab=events", "/dashboard?tab=events"],
    ["/dashboard#claim", "/dashboard#claim"],
    ["/a/b/c", "/a/b/c"],
    ["/dashboard?from=a.b", "/dashboard?from=a.b"],
    ["/file.v2", "/file.v2"],
  ])("keeps the same-site path %s", (input, expected) => {
    expect(safeNext(input)).toBe(expected);
  });

  it.each([
    "//evil.com",
    "//evil.com/dashboard",
    "https://evil.com",
    "http://evil.com/dashboard",
    "javascript:alert(1)",
    "/\\evil.com",
    "\\\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    " /dashboard",
    "/dash board",
    "dashboard",
    "",
    // Dot segments: parsing removes them and would leave "//evil.com".
    "/.//evil.com",
    "/..//evil.com",
    "/a/..//evil.com",
    "/%2e//evil.com",
    "/x/%2e%2e//evil.com",
    "/%2E%2E//evil.com",
    "/./dashboard",
    "/dashboard/..",
    "/a/../dashboard?x=1",
  ])("sends %j to /dashboard", (input) => {
    expect(safeNext(input)).toBe("/dashboard");
  });

  it("sends a missing value to /dashboard", () => {
    expect(safeNext(null)).toBe("/dashboard");
    expect(safeNext(undefined)).toBe("/dashboard");
  });
});
