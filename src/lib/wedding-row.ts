import { formatBsNepali, parseBsIso } from "./bs-date";
import { framingFromRow, type FramingColumns } from "./framing";
import { photoUrl } from "./photos";
import type { Contact, TemplateId, Wedding } from "./wedding";

// The shape getWeddingBySlug selects from Supabase (see supabase/migrations/0001_weddings.sql).
export type EventRow = {
  id: string;
  name: string;
  starts_at: string | null;
  venue: string | null;
  dress_code: string | null;
  sort: number;
};

export type SectionRow = {
  id: string;
  type: string;
  title: string | null;
  body_en: string | null;
  body_ne: string | null;
  sort: number;
};

export type PhotoRow = { kind: string; r2_key: string; width: number; height: number; sort: number; id?: string } & FramingColumns;

export type WeddingRow = {
  subdomain: string;
  template: string;
  couple_first_en: string;
  couple_first_ne: string;
  couple_second_en: string;
  couple_second_ne: string;
  date_ad: string | null;
  date_bs: string | null;
  city: string | null;
  venue: string | null;
  map_url: string | null;
  events: EventRow[] | null;
  sections: SectionRow[] | null;
  photos?: PhotoRow[] | null;
  // 0008_premium_mangal.sql. Optional so rows loaded before the migration still map.
  groom_parents_en?: string | null;
  groom_parents_ne?: string | null;
  bride_parents_en?: string | null;
  bride_parents_ne?: string | null;
  families_en?: string | null;
  families_ne?: string | null;
  contacts?: unknown;
  updated_at?: string | null;
};

export const WEDDING_COLUMNS =
  "subdomain, template, updated_at, couple_first_en, couple_first_ne, couple_second_en, couple_second_ne, " +
  "date_ad, date_bs, city, venue, map_url, " +
  "groom_parents_en, groom_parents_ne, bride_parents_en, bride_parents_ne, families_en, families_ne, contacts, " +
  "events(id, name, starts_at, venue, dress_code, sort), sections(id, type, title, body_en, body_ne, sort), photos(id, kind, r2_key, width, height, sort)";

// The templates the app can render (src/templates/index.ts), Sindoor included though the picker hides it.
// The database also allows janti, which has no template yet: such a wedding shows as Sindoor.
export const TEMPLATE_IDS: readonly TemplateId[] = ["sindoor", "dabu", "chameli", "gulab", "mangal", "lokta", "mithila", "paubha"];

// Event times are shown in Nepal time, wherever the server runs.
const EVENT_TIME = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Kathmandu",
  weekday: "short",
  day: "numeric",
  month: "long",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

// date_ad is a plain date ("2027-04-22"); read and print it in UTC so it never shifts a day.
const DATE_AD = new Intl.DateTimeFormat("en-US", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" });

function parts(format: Intl.DateTimeFormat, date: Date): Record<string, string> {
  return Object.fromEntries(format.formatToParts(date).map((p) => [p.type, p.value]));
}

// "2027-04-21T10:15:00Z" -> "Wed 21 April, 4:00 PM" (Nepal time), the same style as the samples.
export function formatEventTime(startsAt: string | null): string {
  if (!startsAt) return "";
  const date = new Date(startsAt);
  if (Number.isNaN(date.getTime())) return "";
  const p = parts(EVENT_TIME, date);
  return `${p.weekday} ${p.day} ${p.month}, ${p.hour}:${p.minute} ${p.dayPeriod}`;
}

// "2027-04-22" -> "22 April 2027".
export function formatDateAd(dateAd: string | null): string {
  if (!dateAd) return "";
  const date = new Date(`${dateAd}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  const p = parts(DATE_AD, date);
  return `${p.day} ${p.month} ${p.year}`;
}

// The editor stores date_bs as "2084-01-09"; the templates show "९ बैशाख २०८४". Any other text is shown as it is.
export function formatDateBs(dateBs: string | null): string {
  if (!dateBs) return "";
  const date = parseBsIso(dateBs);
  return date ? formatBsNepali(date) : dateBs;
}

// One order everywhere: sort, then id. Two rows added at the same moment can share a sort value,
// and Postgres orders them by id (a uuid compares like its lowercase text), so the editor, the move
// action (order by sort, id) and the guest page all agree.
export function bySortThenId(a: { sort: number; id: string }, b: { sort: number; id: string }): number {
  if (a.sort !== b.sort) return a.sort - b.sort;
  const x = a.id.toLowerCase();
  const y = b.id.toLowerCase();
  return x < y ? -1 : x > y ? 1 : 0;
}

function firstOfType(sections: SectionRow[], type: string): SectionRow | undefined {
  return sections.filter((s) => s.type === type).sort(bySortThenId)[0];
}

const toPhoto = (p: PhotoRow) => {
  const framing = framingFromRow(p);
  return { url: photoUrl(p.r2_key), width: p.width, height: p.height, ...(framing && { framing }) };
};

export function photosFromRows(rows: PhotoRow[]): NonNullable<Wedding["photos"]> {
  const cover = rows.find((p) => p.kind === "cover");
  return {
    cover: cover ? toPhoto(cover) : null,
    gallery: rows.filter((p) => p.kind === "gallery").sort((a, b) => a.sort - b.sort || (a.id ?? "").localeCompare(b.id ?? "")).map(toPhoto),
  };
}

// contacts is jsonb: keep only well-formed {name, phone} pairs, so a bad value never breaks the page.
export function contactsFromJson(value: unknown): Contact[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((c): Contact[] => {
    if (!c || typeof c !== "object") return [];
    const { name, phone } = c as Record<string, unknown>;
    return typeof name === "string" && typeof phone === "string" && phone.trim() ? [{ name: name.trim(), phone: phone.trim() }] : [];
  });
}

export function weddingFromRow(row: WeddingRow): Wedding {
  const template = (TEMPLATE_IDS as readonly string[]).includes(row.template) ? (row.template as TemplateId) : "sindoor";
  const sections = row.sections ?? [];
  const story = firstOfType(sections, "story");
  const info = firstOfType(sections, "info");
  return {
    slug: row.subdomain,
    template,
    couple: {
      first: { en: row.couple_first_en, ne: row.couple_first_ne },
      second: { en: row.couple_second_en, ne: row.couple_second_ne },
    },
    date: { ad: formatDateAd(row.date_ad), bs: formatDateBs(row.date_bs) },
    city: row.city ?? "",
    venue: row.venue ?? "",
    mapUrl: row.map_url ?? "",
    events: [...(row.events ?? [])]
      .sort(bySortThenId)
      .map((e) => ({
        id: e.id,
        name: e.name,
        time: formatEventTime(e.starts_at),
        venue: e.venue ?? "",
        dressCode: e.dress_code ?? "",
      })),
    story: { en: story?.body_en ?? "", ne: story?.body_ne ?? "" },
    info: { title: info?.title ?? "", body: info?.body_en ?? "" },
    photos: photosFromRows(row.photos ?? []),
    groomParents: { en: row.groom_parents_en ?? "", ne: row.groom_parents_ne ?? "" },
    brideParents: { en: row.bride_parents_en ?? "", ne: row.bride_parents_ne ?? "" },
    families: { en: row.families_en ?? "", ne: row.families_ne ?? "" },
    contacts: contactsFromJson(row.contacts),
    updatedAt: row.updated_at ?? undefined,
  };
}
