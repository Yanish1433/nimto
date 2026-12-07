import { describe, expect, it } from "vitest";
import { missingForPublish, missingMessage } from "./publish";

describe("missingForPublish", () => {
  it("is empty for a complete wedding", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "Sita", date_ad: "2027-04-22" })).toEqual([]);
  });

  it("names every missing field, in the editor's order", () => {
    expect(missingForPublish({ couple_first_en: "", couple_second_en: null, date_ad: null })).toEqual([
      "First name (English)",
      "Second name (English)",
      "Wedding date",
    ]);
  });

  it("treats a name of only spaces as missing, like the database", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "   ", date_ad: "2027-04-22" })).toEqual(["Second name (English)"]);
  });

  it("only needs the English names (the Nepali ones are optional)", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "Sita", date_ad: null })).toEqual(["Wedding date"]);
  });

  it("reads as one plain sentence", () => {
    expect(missingMessage(["Wedding date"])).toBe("Fill these in before you publish: Wedding date.");
  });
});
