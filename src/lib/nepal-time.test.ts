import { describe, expect, it } from "vitest";
import { formatEventTime } from "./wedding-row";
import { nepalLocalToUtc, utcToNepalLocal } from "./nepal-time";

describe("Nepal time", () => {
  it("turns a Nepal wall-clock time into UTC (+05:45)", () => {
    expect(nepalLocalToUtc("2027-04-21T16:00")).toBe("2027-04-21T10:15:00.000Z");
    expect(nepalLocalToUtc("2027-04-22T03:00")).toBe("2027-04-21T21:15:00.000Z"); // crosses midnight
  });

  it("reads a stored time back as Nepal wall-clock time", () => {
    expect(utcToNepalLocal("2027-04-21T10:15:00+00:00")).toBe("2027-04-21T16:00");
    expect(utcToNepalLocal("2027-04-21T21:15:00Z")).toBe("2027-04-22T03:00");
    expect(utcToNepalLocal(null)).toBe("");
    expect(utcToNepalLocal("not a date")).toBe("");
  });

  it("round-trips, and the guest page prints the same wall-clock time", () => {
    const utc = nepalLocalToUtc("2027-04-22T19:00")!;
    expect(utcToNepalLocal(utc)).toBe("2027-04-22T19:00");
    expect(formatEventTime(utc)).toBe("Thu 22 April, 7:00 PM");
  });

  it("refuses anything that is not a real date and time", () => {
    for (const bad of ["", "2027-02-31T10:00", "2027-04-21T25:00", "2027-04-21 16:00", "2027-04-21T16:00Z", "tomorrow"]) {
      expect(nepalLocalToUtc(bad)).toBeNull();
    }
  });
});
