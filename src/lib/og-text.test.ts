import { describe, expect, it } from "vitest";
import { bsDateLatin } from "./og-text";

describe("bsDateLatin", () => {
  it("writes a Nepali BS date in Latin letters", () => {
    expect(bsDateLatin("९ बैशाख २०८४")).toBe("9 Baisakh 2084");
  });
});
