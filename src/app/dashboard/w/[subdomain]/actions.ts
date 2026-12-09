"use server";

// The couple's editor saves. Each one is a public endpoint, so each one:
//   * asks Supabase Auth for the user (getUser, never a cookie on trust),
//   * writes through the signed-in client, so RLS decides whose wedding, event or section it is:
//     an id that isn't the user's matches no row, and the save reports it,
//   * writes only a column from the allow-lists in src/lib/editor-fields.ts (never id, subdomain,
//     status, template or is_paid), after the same checks the database runs.
//   * changes the template and the status only through set_wedding_template / set_wedding_status
//     (0003_publish.sql), which check membership, payment and completeness in the database.
import { adToBs, BsDateError, formatBsIso } from "../../../../lib/bs-date";
import {
  checkContacts,
  checkField,
  EVENT_FIELDS,
  SECTION_FIELDS,
  SECTION_TYPES,
  WEDDING_FIELDS,
} from "../../../../lib/editor-fields";
import { missingForPublish, missingMessage, PREMIUM_LOCKED } from "../../../../lib/publish";
import { supabaseEnv } from "../../../../lib/supabase/env";
import { TEMPLATE_IDS } from "../../../../lib/wedding-row";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { EVENT_COLUMNS, SECTION_COLUMNS, type EditorEvent, type EditorSection, type SaveResult, type WeddingSaveResult } from "./editor-types";

// Never retried on its own: every try would fail until the couple signs in again.
const SIGNED_OUT: SaveResult = {
  ok: false,
  error: "You've been signed out. Sign in again; your text is still here.",
  retry: false,
  signedOut: true,
};
const NOT_YOURS: SaveResult = { ok: false, error: "This isn't in your wedding any more. Reload the page.", retry: false };
const FAILED: SaveResult = { ok: false, error: "Couldn't save, retrying", retry: true };
const REFUSED: SaveResult = { ok: false, error: "That can't be saved. Check the text and try again.", retry: false };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Child = "events" | "sections";

async function signedInClient() {
  if (!supabaseEnv()) return null;
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? supabase : null;
}

// 23514 check_violation (a limit in 0002_content_limits.sql) and 22xxx bad input: the input is the problem.
function fromDbError(error: { code?: string } | null): SaveResult {
  if (!error) return { ok: true };
  if (error.code === "23514" || error.code?.startsWith("22")) return REFUSED;
  return FAILED;
}

// A wedding save also reads back the status: a trigger in 0003_publish.sql takes a published wedding
// back to draft when its English names or date are cleared, and the editor has to say so.
async function updateRow(table: "weddings" | Child, id: unknown, patch: Record<string, string | null | { name: string; phone: string }[]>): Promise<WeddingSaveResult> {
  if (typeof id !== "string" || !UUID.test(id)) return NOT_YOURS;
  const supabase = await signedInClient();
  if (!supabase) return SIGNED_OUT;
  const { data, error } = await supabase
    .from(table)
    .update(patch)
    .eq("id", id)
    .select(table === "weddings" ? "id, status" : "id");
  if (error) return fromDbError(error);
  if (!data || data.length !== 1) return NOT_YOURS;
  const status = (data[0] as { status?: unknown }).status;
  return typeof status === "string" ? { ok: true, status } : { ok: true };
}

async function saveField(table: "weddings" | Child, fields: Parameters<typeof checkField>[0], id: string, column: string, value: string) {
  const check = checkField(fields, String(column), value);
  if (!check.ok) return { ok: false, error: check.error, retry: false } as const;
  return updateRow(table, id, { [check.column]: check.value });
}

export async function saveWeddingField(weddingId: string, column: string, value: string): Promise<WeddingSaveResult> {
  return saveField("weddings", WEDDING_FIELDS, weddingId, column, value);
}

// The contact list is one jsonb value, checked as a whole (count, name length, phone shape) like the database does.
export async function saveWeddingContacts(weddingId: string, contacts: unknown): Promise<WeddingSaveResult> {
  const check = checkContacts(contacts);
  if (!check.ok) return { ok: false, error: check.error, retry: false };
  return updateRow("weddings", weddingId, { contacts: check.value });
}

export async function saveEventField(eventId: string, column: string, value: string): Promise<SaveResult> {
  return saveField("events", EVENT_FIELDS, eventId, column, value);
}

export async function saveSectionField(sectionId: string, column: string, value: string): Promise<SaveResult> {
  return saveField("sections", SECTION_FIELDS, sectionId, column, value);
}

// The AD date is the one stored fact: the server works out the BS date itself, never taking it from the page.
export async function saveWeddingDate(weddingId: string, dateAd: string): Promise<WeddingSaveResult> {
  if (typeof dateAd !== "string") return REFUSED;
  if (!dateAd) return updateRow("weddings", weddingId, { date_ad: null, date_bs: null });
  try {
    return await updateRow("weddings", weddingId, { date_ad: dateAd, date_bs: formatBsIso(adToBs(dateAd)) });
  } catch (err) {
    if (err instanceof BsDateError) return { ok: false, error: err.message, retry: false };
    throw err;
  }
}

// ------------------------------------------------------------------ events and sections: add, delete, move

type Added<T> = { ok: true; row: T } | { ok: false; error: string; retry: boolean };

async function addChild<T>(table: Child, columns: string, weddingId: unknown, fields: Record<string, string>): Promise<Added<T>> {
  if (typeof weddingId !== "string" || !UUID.test(weddingId)) return NOT_YOURS as Added<T>;
  const supabase = await signedInClient();
  if (!supabase) return SIGNED_OUT as Added<T>;
  // RLS shows only a member's rows, and its insert check refuses a wedding that isn't theirs.
  const { data: last, error: readError } = await supabase
    .from(table)
    .select("sort")
    .eq("wedding_id", weddingId)
    .order("sort", { ascending: false })
    .limit(1);
  if (readError) return fromDbError(readError) as Added<T>;
  const sort = (last?.[0]?.sort ?? -1) + 1;
  const { data, error } = await supabase.from(table).insert({ ...fields, wedding_id: weddingId, sort }).select(columns).single();
  if (error) return (error.code === "42501" ? NOT_YOURS : fromDbError(error)) as Added<T>;
  return { ok: true, row: data as T };
}

export async function addEvent(weddingId: string, name: string): Promise<Added<EditorEvent>> {
  const check = checkField(EVENT_FIELDS, "name", name);
  if (!check.ok) return { ok: false, error: check.error, retry: false };
  return addChild<EditorEvent>("events", EVENT_COLUMNS, weddingId, { name: check.value ?? "" });
}

export async function addSection(weddingId: string, type: string): Promise<Added<EditorSection>> {
  if (!(SECTION_TYPES as readonly string[]).includes(type)) return { ok: false, error: "Pick a section type.", retry: false };
  return addChild<EditorSection>("sections", SECTION_COLUMNS, weddingId, { type });
}

async function deleteChild(table: Child, id: unknown): Promise<SaveResult> {
  if (typeof id !== "string" || !UUID.test(id)) return NOT_YOURS;
  const supabase = await signedInClient();
  if (!supabase) return SIGNED_OUT;
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error) return fromDbError(error);
  return data && data.length === 1 ? { ok: true } : NOT_YOURS;
}

export async function deleteEvent(eventId: string): Promise<SaveResult> {
  return deleteChild("events", eventId);
}

export async function deleteSection(sectionId: string): Promise<SaveResult> {
  return deleteChild("sections", sectionId);
}

// Swaps a row with its neighbour and renumbers the list 0, 1, 2… so equal sort values never stick.
async function moveChild(table: Child, id: unknown, direction: unknown): Promise<SaveResult> {
  if (typeof id !== "string" || !UUID.test(id) || (direction !== -1 && direction !== 1)) return NOT_YOURS;
  const supabase = await signedInClient();
  if (!supabase) return SIGNED_OUT;
  const { data: row, error: rowError } = await supabase.from(table).select("wedding_id").eq("id", id).maybeSingle();
  if (rowError) return fromDbError(rowError);
  if (!row) return NOT_YOURS;
  const { data: siblings, error } = await supabase
    .from(table)
    .select("id, sort")
    .eq("wedding_id", row.wedding_id)
    .order("sort")
    .order("id");
  if (error || !siblings) return fromDbError(error);
  const order = siblings.map((s) => s.id as string);
  const at = order.indexOf(id);
  const to = at + direction;
  if (at < 0 || to < 0 || to >= order.length) return { ok: true };
  [order[at], order[to]] = [order[to], order[at]];
  for (const [sort, rowId] of order.entries()) {
    if (siblings.find((s) => s.id === rowId)?.sort === sort) continue;
    // Rows of a published wedding are readable by anyone, so a move counts the rows it really changed.
    const { data: moved, error: moveError } = await supabase.from(table).update({ sort }).eq("id", rowId).select("id");
    if (moveError) return fromDbError(moveError);
    if (moved?.length !== 1) return NOT_YOURS;
  }
  return { ok: true };
}

export async function moveEvent(eventId: string, direction: -1 | 1): Promise<SaveResult> {
  return moveChild("events", eventId, direction);
}

export async function moveSection(sectionId: string, direction: -1 | 1): Promise<SaveResult> {
  return moveChild("sections", sectionId, direction);
}

// ------------------------------------------------------------------ design and publish

export type ChangeResult = { ok: true } | { ok: false; error: string };

const CHANGE_SIGNED_OUT: ChangeResult = { ok: false, error: "You've been signed out. Sign in again, then try once more." };
const CHANGE_NOT_YOURS: ChangeResult = { ok: false, error: "This isn't your wedding any more. Reload the page." };
const CHANGE_FAILED: ChangeResult = { ok: false, error: "Couldn't save. Check your connection, then try again." };

async function callChange(fn: "set_wedding_template" | "set_wedding_status", args: Record<string, string>) {
  const supabase = await signedInClient();
  if (!supabase) return { supabase: null, error: null } as const;
  const { error } = await supabase.rpc(fn, args);
  return { supabase, error } as const;
}

export async function setWeddingTemplate(weddingId: string, template: string): Promise<ChangeResult> {
  if (typeof weddingId !== "string" || !UUID.test(weddingId)) return CHANGE_NOT_YOURS;
  // Only a template the app can render; the database decides whether a premium one is paid for.
  if (!(TEMPLATE_IDS as readonly string[]).includes(template)) return { ok: false, error: "Pick a design from the list." };
  const { supabase, error } = await callChange("set_wedding_template", { p_wedding: weddingId, p_template: template });
  if (!supabase) return CHANGE_SIGNED_OUT;
  if (!error) return { ok: true };
  if (error.code === "42501") return CHANGE_NOT_YOURS;
  if (error.code === "P0001") return { ok: false, error: PREMIUM_LOCKED };
  if (error.code === "22023") return { ok: false, error: "Pick a design from the list." };
  return CHANGE_FAILED;
}

export async function setWeddingStatus(weddingId: string, status: string): Promise<ChangeResult> {
  if (typeof weddingId !== "string" || !UUID.test(weddingId)) return CHANGE_NOT_YOURS;
  if (status !== "draft" && status !== "published") return CHANGE_FAILED;
  const { supabase, error } = await callChange("set_wedding_status", { p_wedding: weddingId, p_status: status });
  if (!supabase) return CHANGE_SIGNED_OUT;
  if (!error) return { ok: true };
  if (error.code === "42501") return CHANGE_NOT_YOURS;
  if (error.code === "P0001") {
    // The database refused an incomplete wedding: say which fields, from what is stored now.
    const { data } = await supabase.from("weddings").select("couple_first_en, couple_second_en, date_ad").eq("id", weddingId).maybeSingle();
    const missing = data ? missingForPublish(data) : [];
    return { ok: false, error: missing.length ? missingMessage(missing) : "Fill in both English names and the wedding date before you publish." };
  }
  return CHANGE_FAILED;
}
