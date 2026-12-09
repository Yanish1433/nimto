import { PHOTO_COLUMNS, type EditorPhoto } from "../../../../lib/photos";

// What the editor page loads (through the signed-in client, so RLS decides) and hands to the client.
export type EditorEvent = {
  id: string;
  name: string;
  starts_at: string | null;
  venue: string | null;
  map_url: string | null;
  dress_code: string | null;
  sort: number;
};

export type EditorSection = {
  id: string;
  type: string;
  title: string | null;
  body_en: string | null;
  body_ne: string | null;
  sort: number;
};

export type EditorWedding = {
  id: string;
  subdomain: string;
  status: string;
  template: string;
  is_paid: boolean;
  couple_first_en: string;
  couple_first_ne: string;
  couple_second_en: string;
  couple_second_ne: string;
  date_ad: string | null;
  date_bs: string | null;
  city: string | null;
  venue: string | null;
  map_url: string | null;
  contact: string | null;
  language_default: string;
  groom_parents_en: string | null;
  groom_parents_ne: string | null;
  bride_parents_en: string | null;
  bride_parents_ne: string | null;
  families_en: string | null;
  families_ne: string | null;
  contacts: { name: string; phone: string }[] | null;
  events: EditorEvent[];
  sections: EditorSection[];
  photos: EditorPhoto[];
};

export const EVENT_COLUMNS = "id, name, starts_at, venue, map_url, dress_code, sort";
export const SECTION_COLUMNS = "id, type, title, body_en, body_ne, sort";
export const EDITOR_COLUMNS =
  "id, subdomain, status, template, is_paid, couple_first_en, couple_first_ne, couple_second_en, couple_second_ne, " +
  "date_ad, date_bs, city, venue, map_url, contact, language_default, " +
  "groom_parents_en, groom_parents_ne, bride_parents_en, bride_parents_ne, families_en, families_ne, contacts, " +
  `events(${EVENT_COLUMNS}), sections(${SECTION_COLUMNS}), photos(${PHOTO_COLUMNS})`;

// A design the picker offers: plain data from src/templates/index.ts, so the editor's bundle never
// pulls in the template components.
export type TemplateOption = { id: string; name: string; premium: boolean; swatch: readonly string[] };

import type { SaveResult } from "../../../../lib/autosaver";
export type { SaveResult };

// A wedding save also says the status it left the wedding in (see the trigger in 0003_publish.sql).
export type WeddingSaveResult = Exclude<SaveResult, { ok: true }> | { ok: true; status?: string };
