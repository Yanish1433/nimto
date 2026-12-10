import { describe, expect, it } from "vitest";
import { nepalLocalToUtc } from "./nepal-time";
import { bySortThenId, formatDateAd, formatDateBs, formatEventTime, weddingFromRow, type WeddingRow } from "./wedding-row";

const full: WeddingRow = {
  subdomain: "hari-gita",
  template: "dabu",
  couple_first_en: "Hari",
  couple_first_ne: "हरि",
  couple_second_en: "Gita",
  couple_second_ne: "गीता",
  date_ad: "2027-04-22",
  date_bs: "९ बैशाख २०८४",
  city: "Pokhara",
  venue: "Lakeside Hall",
  map_url: "https://maps.google.com/?q=Pokhara",
  events: [
    { id: "e2", name: "Reception", starts_at: "2027-04-22T13:15:00Z", venue: "Lakeside Hall", dress_code: "Formal", sort: 2 },
    { id: "e1", name: "Mehendi", starts_at: "2027-04-21T10:15:00Z", venue: "Home", dress_code: "Green", sort: 1 },
  ],
  sections: [
    { id: "s1", type: "info", title: "Getting there", body_en: "Parking is free.", body_ne: "पार्किङ निःशुल्क।", sort: 1 },
    { id: "s2", type: "story", title: null, body_en: "Second story", body_ne: "दोस्रो", sort: 5 },
    { id: "s3", type: "story", title: null, body_en: "We met in Pokhara.", body_ne: "हामी पोखरामा भेटियौं।", sort: 0 },
    { id: "s4", type: "faq", title: "FAQ", body_en: "Ignored for now", body_ne: null, sort: 0 },
  ],
};

describe("weddingFromRow", () => {
  it("maps every field", () => {
    expect(weddingFromRow(full)).toEqual({
      slug: "hari-gita",
      template: "dabu",
      couple: { first: { en: "Hari", ne: "हरि" }, second: { en: "Gita", ne: "गीता" } },
      date: { ad: "22 April 2027", bs: "९ बैशाख २०८४" },
      city: "Pokhara",
      venue: "Lakeside Hall",
      mapUrl: "https://maps.google.com/?q=Pokhara",
      events: [
        { id: "e1", name: "Mehendi", time: "Wed 21 April, 4:00 PM", venue: "Home", dressCode: "Green" },
        { id: "e2", name: "Reception", time: "Thu 22 April, 7:00 PM", venue: "Lakeside Hall", dressCode: "Formal" },
      ],
      story: { en: "We met in Pokhara.", ne: "हामी पोखरामा भेटियौं।" },
      info: { title: "Getting there", body: "Parking is free." },
      photos: { cover: null, gallery: [] },
      groomParents: { en: "", ne: "" },
      brideParents: { en: "", ne: "" },
      families: { en: "", ne: "" },
      contacts: [],
    });
  });

  it("maps the Mangal card text and round-trips contacts, keeping only well-formed pairs", () => {
    const wedding = weddingFromRow({
      ...full,
      template: "mangal",
      groom_parents_en: "Mr. A & Mrs. B Karki",
      groom_parents_ne: "श्री ए र श्रीमती बी कार्की",
      bride_parents_en: "Mr. C & Mrs. D Thapa",
      bride_parents_ne: null,
      families_en: "Karki & Thapa Families",
      contacts: [{ name: "Hari", phone: "+977 9812345678" }, { name: 5, phone: "x" }, null, { name: "No phone", phone: " " }, { name: "Gita", phone: "9712345678" }],
    });
    expect(wedding.template).toBe("mangal");
    expect(wedding.groomParents).toEqual({ en: "Mr. A & Mrs. B Karki", ne: "श्री ए र श्रीमती बी कार्की" });
    expect(wedding.brideParents).toEqual({ en: "Mr. C & Mrs. D Thapa", ne: "" });
    expect(wedding.families).toEqual({ en: "Karki & Thapa Families", ne: "" });
    expect(wedding.contacts).toEqual([{ name: "Hari", phone: "+977 9812345678" }, { name: "Gita", phone: "9712345678" }]);
  });

  it("treats a contacts value that is not a list as no contacts", () => {
    for (const contacts of [null, undefined, "x", {}, 3]) expect(weddingFromRow({ ...full, contacts }).contacts).toEqual([]);
  });

  it("maps photos: the cover, and the gallery in order; none means empty slots", () => {
    const K = "w/0000a11c-0000-4000-8000-000000000001/0000b0b0-0000-4000-8000-00000000000";
    const wedding = weddingFromRow({
      ...full,
      photos: [
        { id: "b", kind: "gallery", r2_key: `${K}2.webp`, width: 800, height: 600, sort: 2 },
        { id: "c", kind: "cover", r2_key: `${K}3.webp`, width: 1600, height: 900, sort: 0 },
        { id: "a", kind: "gallery", r2_key: `${K}1.jpg`, width: 600, height: 800, sort: 1 },
      ],
    });
    expect(wedding.photos?.cover).toEqual({ url: `/p/${K}3.webp`, width: 1600, height: 900 });
    expect(wedding.photos?.gallery.map((p) => p.url)).toEqual([`/p/${K}1.jpg`, `/p/${K}2.webp`]);
  });

  it("fills missing optional fields with empty text", () => {
    const wedding = weddingFromRow({
      ...full,
      date_ad: null,
      date_bs: null,
      city: null,
      venue: null,
      map_url: null,
      events: [{ id: "e1", name: "Janti", starts_at: null, venue: null, dress_code: null, sort: 0 }],
      sections: null,
    });
    expect(wedding.date).toEqual({ ad: "", bs: "" });
    expect([wedding.city, wedding.venue, wedding.mapUrl]).toEqual(["", "", ""]);
    expect(wedding.events).toEqual([{ id: "e1", name: "Janti", time: "", venue: "", dressCode: "" }]);
    expect(wedding.story).toEqual({ en: "", ne: "" });
    expect(wedding.info).toEqual({ title: "", body: "" });
  });

  it("shows what the editor writes on the guest page", () => {
    // The editor stores date_bs as YYYY-MM-DD BS and event times typed in Nepal time.
    const wedding = weddingFromRow({
      ...full,
      date_ad: "2027-04-22",
      date_bs: "2084-01-09",
      events: [{ id: "e1", name: "Janti", starts_at: nepalLocalToUtc("2027-04-22T11:00"), venue: "Ghar", dress_code: "Daura", sort: 0 }],
    });
    expect(wedding.date).toEqual({ ad: "22 April 2027", bs: "९ बैशाख २०८४" });
    expect(wedding.mapUrl).toBe("https://maps.google.com/?q=Pokhara");
    expect(wedding.events).toEqual([{ id: "e1", name: "Janti", time: "Thu 22 April, 11:00 AM", venue: "Ghar", dressCode: "Daura" }]);
  });

  it("breaks equal sort values by id, like Postgres order by sort, id", () => {
    const a = "0b7c6d00-0000-4000-8000-000000000001";
    const b = "a1000000-0000-4000-8000-000000000002";
    const c = "F2000000-0000-4000-8000-000000000003"; // upper case still compares as Postgres does
    const event = (id: string, sort: number) => ({ id, name: id, starts_at: null, venue: null, dress_code: null, sort });
    for (const events of [[event(c, 0), event(b, 0), event(a, 0)], [event(b, 0), event(a, 0), event(c, 0)]]) {
      expect(weddingFromRow({ ...full, events }).events.map((e) => e.id)).toEqual([a, b, c]);
    }
    expect([event(b, 1), event(a, 2), event(c, 0)].sort(bySortThenId).map((e) => e.id)).toEqual([c, b, a]);
    const story = (id: string, body: string) => ({ id, type: "story", title: null, body_en: body, body_ne: null, sort: 0 });
    expect(weddingFromRow({ ...full, sections: [story(b, "second"), story(a, "first")] }).story.en).toBe("first");
  });

  it("treats missing events as none", () => {
    expect(weddingFromRow({ ...full, events: null }).events).toEqual([]);
  });

  it("falls back to sindoor for an unknown template", () => {
    expect(weddingFromRow({ ...full, template: "royal" }).template).toBe("sindoor");
    expect(weddingFromRow({ ...full, template: "" }).template).toBe("sindoor");
    expect(weddingFromRow({ ...full, template: "sindoor" }).template).toBe("sindoor");
  });

  it("shows sindoor for a template the database allows but the app can't render yet", () => {
    // 0003_publish.sql allows janti ahead of its template (N9, N10).
    expect(weddingFromRow({ ...full, template: "lokta" }).template).toBe("lokta");
    expect(weddingFromRow({ ...full, template: "mithila" }).template).toBe("mithila");
    expect(weddingFromRow({ ...full, template: "paubha" }).template).toBe("paubha");
    expect(weddingFromRow({ ...full, template: "janti" }).template).toBe("sindoor");
    expect(weddingFromRow({ ...full, template: "dabu" }).template).toBe("dabu");
    expect(weddingFromRow({ ...full, template: "chameli" }).template).toBe("chameli");
    expect(weddingFromRow({ ...full, template: "gulab" }).template).toBe("gulab");
  });
});

describe("formatters", () => {
  it("shows event times in Nepal time", () => {
    // 18:30 UTC is 00:15 the next day in Kathmandu (UTC+5:45).
    expect(formatEventTime("2027-04-21T18:30:00Z")).toBe("Thu 22 April, 12:15 AM");
    expect(formatEventTime("not a date")).toBe("");
  });
  it("prints a stored BS date in Nepali, and leaves any other text as it is", () => {
    expect(formatDateBs("2084-01-09")).toBe("९ बैशाख २०८४");
    expect(formatDateBs("2083-11-08")).toBe("८ फागुन २०८३");
    expect(formatDateBs("९ बैशाख २०८४")).toBe("९ बैशाख २०८४");
    expect(formatDateBs(null)).toBe("");
  });
  it("prints the AD date without shifting a day", () => {
    expect(formatDateAd("2027-01-01")).toBe("1 January 2027");
    expect(formatDateAd("garbage")).toBe("");
  });
});
