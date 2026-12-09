// What the couple's editor may write, and the checks it runs first. The same limits are CHECK
// constraints in supabase/migrations/0002_content_limits.sql: the database is the last word, these
// give plain-word errors. Anything not listed here (id, subdomain, status, template, is_paid,
// wedding_id, sort, type) can never be written through a field save.
import { nepalLocalToUtc } from "./nepal-time";

type Kind = "text" | "required" | "url" | "language" | "nepal-time";
type Rule = { kind: Kind; max?: number; nullable: boolean };

const text = (max: number, nullable = true): Rule => ({ kind: "text", max, nullable });

export const WEDDING_FIELDS = {
  couple_first_en: text(80, false),
  couple_first_ne: text(80, false),
  couple_second_en: text(80, false),
  couple_second_ne: text(80, false),
  city: text(120),
  venue: text(120),
  map_url: { kind: "url", max: 2000, nullable: true },
  contact: text(40),
  // Mangal's card text (0008_premium_mangal.sql). Other templates ignore them.
  groom_parents_en: text(160),
  groom_parents_ne: text(160),
  bride_parents_en: text(160),
  bride_parents_ne: text(160),
  families_en: text(120),
  families_ne: text(120),
  language_default: { kind: "language", nullable: false },
} satisfies Record<string, Rule>;

export const EVENT_FIELDS = {
  name: { kind: "required", max: 80, nullable: false },
  starts_at: { kind: "nepal-time", nullable: true },
  venue: text(120),
  map_url: { kind: "url", max: 2000, nullable: true },
  dress_code: text(120),
} satisfies Record<string, Rule>;

export const SECTION_FIELDS = {
  title: text(120),
  body_en: text(5000),
  body_ne: text(5000),
} satisfies Record<string, Rule>;

export const SECTION_TYPES = ["story", "travel", "hotel", "faq", "gifts", "info"] as const;
export type SectionType = (typeof SECTION_TYPES)[number];

export const EVENT_QUICK_PICKS = ["Haldi", "Mehendi", "Swayambar", "Wedding / Bibaha", "Janti", "Reception"] as const;

export type FieldCheck = { ok: true; column: string; value: string | null } | { ok: false; error: string };

// Postgres char_length counts code points, so count them the same way (Devanagari included).
const length = (s: string) => [...s].length;

export function checkField(fields: Record<string, Rule>, column: string, raw: unknown): FieldCheck {
  if (!Object.hasOwn(fields, column)) return { ok: false, error: "That field can't be changed here." };
  if (typeof raw !== "string") return { ok: false, error: "That value can't be saved." };
  const rule = fields[column];
  const value = raw.trim();

  if (rule.kind === "required" && !value) return { ok: false, error: "Give it a name." };
  if (rule.max !== undefined && length(value) > rule.max) {
    return { ok: false, error: `Use ${rule.max} characters or fewer (now ${length(value)}).` };
  }
  if (!value) return { ok: true, column, value: rule.nullable ? null : "" };

  switch (rule.kind) {
    case "url":
      // A javascript: or data: link would run on the guest page. Same rule as the database.
      if (!/^https:\/\//.test(value) || /\s/.test(value)) {
        return { ok: false, error: "Paste a link that starts with https://, like the one Google Maps gives you." };
      }
      break;
    case "language":
      if (value !== "en" && value !== "ne") return { ok: false, error: "Pick English or Nepali." };
      break;
    case "nepal-time": {
      const utc = nepalLocalToUtc(value);
      if (!utc) return { ok: false, error: "Pick a date and time." };
      return { ok: true, column, value: utc };
    }
  }
  return { ok: true, column, value };
}

// ---- Contacts: the list on a Mangal card. The same limits as weddings_contacts_check in 0008_premium_mangal.sql.
export const CONTACTS_MAX = 6;
export const CONTACT_NAME_MAX = 60;
export const CONTACT_PHONE = /^\+?[0-9 ]{7,16}$/;

export type ContactsCheck = { ok: true; value: { name: string; phone: string }[] } | { ok: false; error: string };

export function checkContacts(raw: unknown): ContactsCheck {
  if (!Array.isArray(raw)) return { ok: false, error: "That value can't be saved." };
  if (raw.length > CONTACTS_MAX) return { ok: false, error: `Add at most ${CONTACTS_MAX} contacts.` };
  const value: { name: string; phone: string }[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") return { ok: false, error: "That value can't be saved." };
    const { name, phone } = item as Record<string, unknown>;
    if (typeof name !== "string" || typeof phone !== "string") return { ok: false, error: "That value can't be saved." };
    const n = name.trim();
    const p = phone.trim();
    // A row with nothing in it is just an empty slot in the editor: drop it.
    if (!n && !p) continue;
    if (length(n) > CONTACT_NAME_MAX) return { ok: false, error: `Use ${CONTACT_NAME_MAX} characters or fewer for a name (now ${length(n)}).` };
    if (!CONTACT_PHONE.test(p)) return { ok: false, error: "Write the number with digits, spaces and an optional + at the start, like +977 98XXXXXXXX." };
    value.push({ name: n, phone: p });
  }
  return { ok: true, value };
}
