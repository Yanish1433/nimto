import { describe, expect, it } from "vitest";
import { liveMissingMessage, missingForPublish, missingMessage, offlineMessage } from "./publish";

describe("missingForPublish", () => {
  it("is empty for a complete wedding", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "Sita", date_ad: "2027-04-22" })).toEqual([]);
  });

  it("names every missing field, in the editor's order", () => {
    expect(missingForPublish({ couple_first_en: "", couple_second_en: null, date_ad: null })).toEqual([
      "Groom's name (English)",
      "Bride's name (English)",
      "Wedding date",
    ]);
  });

  it("treats a name of only spaces as missing, like the database", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "   ", date_ad: "2027-04-22" })).toEqual(["Bride's name (English)"]);
  });

  it("only needs the English names (the Nepali ones are optional)", () => {
    expect(missingForPublish({ couple_first_en: "Ram", couple_second_en: "Sita", date_ad: null })).toEqual(["Wedding date"]);
  });

  it("reads as one plain sentence", () => {
    expect(missingMessage(["Wedding date"])).toBe("Fill these in before you publish: Wedding date.");
  });
});

describe("offlineMessage and liveMissingMessage", () => {
  it("says plainly why the page went offline", () => {
    expect(offlineMessage(["Groom's name (English)"])).toBe(
      "Your page was taken offline because Groom's name (English) is empty. Fill it in and publish again.",
    );
    expect(offlineMessage(["Bride's name (English)", "Wedding date"])).toBe(
      "Your page was taken offline because Bride's name (English) and Wedding date are empty. Fill them in and publish again.",
    );
    expect(offlineMessage(["Groom's name (English)", "Bride's name (English)", "Wedding date"])).toBe(
      "Your page was taken offline because Groom's name (English), Bride's name (English) and Wedding date are empty. Fill them in and publish again.",
    );
  });

  it("names what a live page is missing", () => {
    expect(liveMissingMessage(["Wedding date"])).toBe("Your live page is missing: Wedding date.");
  });
});
