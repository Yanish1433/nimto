import { describe, expect, it } from "vitest";
import { checkContacts, checkField, EVENT_FIELDS, SECTION_FIELDS, WEDDING_FIELDS } from "./editor-fields";

describe("checkField", () => {
  it("never allows a column off the list", () => {
    for (const column of ["id", "subdomain", "status", "template", "is_paid", "created_at", "updated_at", "date_bs", "toString", "__proto__"]) {
      expect(checkField(WEDDING_FIELDS, column, "x")).toEqual({ ok: false, error: "That field can't be changed here." });
    }
    for (const column of ["id", "wedding_id", "sort"]) {
      expect(checkField(EVENT_FIELDS, column, "x").ok).toBe(false);
    }
    for (const column of ["id", "wedding_id", "sort", "type"]) {
      expect(checkField(SECTION_FIELDS, column, "x").ok).toBe(false);
    }
  });

  it("allows exactly the editor's columns", () => {
    expect(Object.keys(WEDDING_FIELDS).sort()).toEqual(
      [
        "bride_parents_en", "bride_parents_ne", "city", "contact", "couple_first_en", "couple_first_ne", "couple_second_en", "couple_second_ne",
        "families_en", "families_ne", "groom_parents_en", "groom_parents_ne", "language_default", "map_url", "venue",
      ],
    );
    expect(Object.keys(EVENT_FIELDS).sort()).toEqual(["dress_code", "map_url", "name", "starts_at", "venue"]);
    expect(Object.keys(SECTION_FIELDS).sort()).toEqual(["body_en", "body_ne", "title"]);
  });

  it("refuses anything that isn't text", () => {
    expect(checkField(WEDDING_FIELDS, "city", 5).ok).toBe(false);
    expect(checkField(WEDDING_FIELDS, "city", null).ok).toBe(false);
  });

  it.each([
    [WEDDING_FIELDS, "couple_first_en", 80],
    [WEDDING_FIELDS, "couple_second_ne", 80],
    [WEDDING_FIELDS, "city", 120],
    [WEDDING_FIELDS, "venue", 120],
    [WEDDING_FIELDS, "contact", 40],
    [WEDDING_FIELDS, "groom_parents_en", 160],
    [WEDDING_FIELDS, "bride_parents_ne", 160],
    [WEDDING_FIELDS, "families_en", 120],
    [WEDDING_FIELDS, "families_ne", 120],
    [EVENT_FIELDS, "name", 80],
    [EVENT_FIELDS, "venue", 120],
    [EVENT_FIELDS, "dress_code", 120],
    [SECTION_FIELDS, "title", 120],
    [SECTION_FIELDS, "body_en", 5000],
    [SECTION_FIELDS, "body_ne", 5000],
  ] as const)("%#: %s allows %i characters and no more", (fields, column, max) => {
    expect(checkField(fields, column, "क".repeat(max))).toEqual({ ok: true, column, value: "क".repeat(max) });
    expect(checkField(fields, column, "क".repeat(max + 1))).toEqual({
      ok: false,
      error: `Use ${max} characters or fewer (now ${max + 1}).`,
    });
  });

  it("counts characters like Postgres does, not UTF-16 units", () => {
    expect(checkField(WEDDING_FIELDS, "couple_first_en", "😀".repeat(80)).ok).toBe(true);
  });

  it("only takes https:// map links", () => {
    for (const fields of [WEDDING_FIELDS, EVENT_FIELDS]) {
      expect(checkField(fields, "map_url", "https://maps.app.goo.gl/abc")).toEqual({ ok: true, column: "map_url", value: "https://maps.app.goo.gl/abc" });
      for (const bad of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,x", "http://maps.google.com", "//evil.com", "maps.google.com", "https:// x"]) {
        expect(checkField(fields, "map_url", bad).ok).toBe(false);
      }
      expect(checkField(fields, "map_url", "  ")).toEqual({ ok: true, column: "map_url", value: null });
    }
  });

  it("limits a map link to 2000 characters", () => {
    for (const fields of [WEDDING_FIELDS, EVENT_FIELDS]) {
      const link = (n: number) => "https://" + "a".repeat(n - "https://".length);
      expect(checkField(fields, "map_url", link(2000)).ok).toBe(true);
      expect(checkField(fields, "map_url", link(2001))).toEqual({ ok: false, error: "Use 2000 characters or fewer (now 2001)." });
    }
  });

  it("trims, keeps names as empty text and clears optional fields to null", () => {
    expect(checkField(WEDDING_FIELDS, "couple_first_en", "  Hari ")).toEqual({ ok: true, column: "couple_first_en", value: "Hari" });
    expect(checkField(WEDDING_FIELDS, "couple_first_en", "")).toEqual({ ok: true, column: "couple_first_en", value: "" });
    expect(checkField(WEDDING_FIELDS, "city", " ")).toEqual({ ok: true, column: "city", value: null });
  });

  it("needs an event name", () => {
    expect(checkField(EVENT_FIELDS, "name", "  ")).toEqual({ ok: false, error: "Give it a name." });
  });

  it("takes only en or ne as the language", () => {
    expect(checkField(WEDDING_FIELDS, "language_default", "ne").ok).toBe(true);
    expect(checkField(WEDDING_FIELDS, "language_default", "hi").ok).toBe(false);
  });

  it("stores an event time typed in Nepal time as UTC", () => {
    expect(checkField(EVENT_FIELDS, "starts_at", "2027-04-21T16:00")).toEqual({ ok: true, column: "starts_at", value: "2027-04-21T10:15:00.000Z" });
    expect(checkField(EVENT_FIELDS, "starts_at", "")).toEqual({ ok: true, column: "starts_at", value: null });
    expect(checkField(EVENT_FIELDS, "starts_at", "next week").ok).toBe(false);
  });
});

describe("checkContacts", () => {
  it("accepts a few well-formed contacts and trims them", () => {
    expect(checkContacts([{ name: " Suresh ", phone: " +977 9812345678 " }])).toEqual({ ok: true, value: [{ name: "Suresh", phone: "+977 9812345678" }] });
    expect(checkContacts([])).toEqual({ ok: true, value: [] });
  });
  it("drops an empty row, but not a half-filled one", () => {
    expect(checkContacts([{ name: "", phone: "" }])).toEqual({ ok: true, value: [] });
    expect(checkContacts([{ name: "Hari", phone: "" }]).ok).toBe(false);
  });
  it("refuses more than six, a long name, a bad number and anything that is not a list of pairs", () => {
    const one = { name: "A", phone: "+977 9812345678" };
    expect(checkContacts(Array(6).fill(one)).ok).toBe(true);
    expect(checkContacts(Array(7).fill(one)).ok).toBe(false);
    expect(checkContacts([{ name: "x".repeat(61), phone: one.phone }]).ok).toBe(false);
    for (const phone of ["12345", "+977 98XXXXXXXX", "javascript:1", "9".repeat(17), "+977-9812345678"]) {
      expect(checkContacts([{ name: "A", phone }]).ok, phone).toBe(false);
    }
    for (const bad of [null, "x", {}, [null], [{ name: 1, phone: "+977 9812345678" }], [{ name: "A" }]]) expect(checkContacts(bad).ok).toBe(false);
  });
});
