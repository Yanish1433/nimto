import { describe, expect, it } from "vitest";
import {
  adToBs,
  BS_MAX_YEAR,
  BS_MIN_YEAR,
  bsMonthLength,
  bsToAd,
  BsDateError,
  formatBsIso,
  formatBsNepali,
  parseBsIso,
} from "./bs-date";

const weekday = (ad: string) => new Date(`${ad}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });

describe("BS <-> AD", () => {
  it("1 Baisakh 2084 is Wednesday 14 April 2027", () => {
    expect(bsToAd({ year: 2084, month: 1, day: 1 })).toBe("2027-04-14");
    expect(weekday("2027-04-14")).toBe("Wednesday");
    expect(adToBs("2027-04-14")).toEqual({ year: 2084, month: 1, day: 1 });
  });

  it("9 Baisakh 2084 is Thursday 22 April 2027 (confirmed by the captain)", () => {
    expect(bsToAd({ year: 2084, month: 1, day: 9 })).toBe("2027-04-22");
    expect(weekday("2027-04-22")).toBe("Thursday");
    expect(adToBs("2027-04-22")).toEqual({ year: 2084, month: 1, day: 9 });
  });

  // Checked against a second, independent source: dated public events.
  it.each([
    // Republic declared by the Constituent Assembly: 15 Jestha 2065 = 28 May 2008 (en.wikipedia.org/wiki/Republic_Day_(Nepal)).
    [{ year: 2065, month: 2, day: 15 }, "2008-05-28"],
    // Constitution promulgated: 3 Asoj 2072 = 20 September 2015 (refworld.org records it as 2072.6.3; en.wikipedia.org/wiki/Constitution_of_Nepal).
    [{ year: 2072, month: 6, day: 3 }, "2015-09-20"],
    // New Year 2081 BS on Saturday 13 April 2024 (myrepublica.nagariknetwork.com, spotlightnepal.com, 2024-04-13).
    [{ year: 2081, month: 1, day: 1 }, "2024-04-13"],
    // New Year 2082 BS on Monday 14 April 2025 (ekantipur.com 2025-04-14; hamropatro.com/nepali-public-holidays/2082).
    [{ year: 2082, month: 1, day: 1 }, "2025-04-14"],
  ])("%o is %s", (bs, ad) => {
    expect(bsToAd(bs)).toBe(ad);
    expect(adToBs(ad)).toEqual(bs);
  });

  it("round-trips every day of every month from 2000 to 2099 BS, with no gaps", () => {
    let previous = Date.UTC(1943, 3, 13);
    for (let year = BS_MIN_YEAR; year <= BS_MAX_YEAR; year++) {
      for (let month = 1; month <= 12; month++) {
        for (let day = 1; day <= bsMonthLength(year, month); day++) {
          const ad = bsToAd({ year, month, day });
          const utc = Date.parse(`${ad}T00:00:00Z`);
          expect(utc - previous).toBe(86_400_000);
          previous = utc;
          if (day === 1 || day === 15) expect(adToBs(ad)).toEqual({ year, month, day });
        }
      }
    }
    expect(new Date(previous).toISOString().slice(0, 10)).toBe(bsToAd({ year: 2099, month: 12, day: bsMonthLength(2099, 12) }));
  });

  it("round-trips AD dates", () => {
    for (const ad of ["1943-04-14", "2000-01-01", "2024-02-29", "2027-04-22", "2040-12-31"]) {
      expect(bsToAd(adToBs(ad))).toBe(ad);
    }
  });

  it("gives a clear error out of range, never a wrong date", () => {
    expect(() => bsToAd({ year: 1999, month: 12, day: 30 })).toThrow("Dates from 2000 to 2099 BS only");
    expect(() => bsToAd({ year: 2100, month: 1, day: 1 })).toThrow("Dates from 2000 to 2099 BS only");
    expect(() => adToBs("1943-04-13")).toThrow("Dates from 2000 to 2099 BS only");
    const last = bsToAd({ year: 2099, month: 12, day: bsMonthLength(2099, 12) });
    const next = new Date(Date.parse(`${last}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
    expect(() => adToBs(next)).toThrow(BsDateError);
  });

  it("refuses impossible days and months", () => {
    expect(() => bsToAd({ year: 2084, month: 13, day: 1 })).toThrow("The month must be 1 to 12");
    expect(() => bsToAd({ year: 2084, month: 1, day: 0 })).toThrow(BsDateError);
    expect(() => bsToAd({ year: 2084, month: 1, day: 32 })).toThrow("Baisakh 2084 has 31 days");
    expect(() => adToBs("2027-02-31")).toThrow("Enter a real date");
    expect(() => adToBs("22/04/2027")).toThrow("Enter a real date");
  });
});

describe("formats", () => {
  it("stores BS as YYYY-MM-DD and reads it back", () => {
    expect(formatBsIso({ year: 2084, month: 1, day: 9 })).toBe("2084-01-09");
    expect(parseBsIso("2084-01-09")).toEqual({ year: 2084, month: 1, day: 9 });
    expect(parseBsIso("2084-01-32")).toBeNull();
    expect(parseBsIso("2100-01-01")).toBeNull();
    expect(parseBsIso("९ बैशाख २०८४")).toBeNull();
  });

  it("prints the Nepali form the templates show", () => {
    expect(formatBsNepali({ year: 2084, month: 1, day: 9 })).toBe("९ बैशाख २०८४");
  });
});
