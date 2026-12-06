"use server";

// The couple's editor saves. Each one is a public endpoint, so each one:
//   * asks Supabase Auth for the user (getUser, never a cookie on trust),
//   * writes through the signed-in client, so RLS decides whose wedding, event or section it is:
//     an id that isn't the user's matches no row, and the save reports it,
//   * writes only a column from the allow-lists in src/lib/editor-fields.ts (never id, subdomain,
//     status, template or is_paid), after the same checks the database runs.
import { adToBs, BsDateError, formatBsIso } from "../../../../lib/bs-date";
import {
  checkField,
  EVENT_FIELDS,
  SECTION_FIELDS,
  SECTION_TYPES,
  WEDDING_FIELDS,
} from "../../../../lib/editor-fields";
import { supabaseEnv } from "../../../../lib/supabase/env";
import { createSupabaseServerClient } from "../../../../lib/supabase/server";
import { EVENT_COLUMNS, SECTION_COLUMNS, type EditorEvent, type EditorSection, type SaveResult } from "./editor-types";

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

async function updateRow(table: "weddings" | Child, id: unknown, patch: Record<string, string | null>): Promise<SaveResult> {
  if (typeof id !== "string" || !UUID.test(id)) return NOT_YOURS;
  const supabase = await signedInClient();
  if (!supabase) return SIGNED_OUT;
  const { data, error } = await supabase.from(table).update(patch).eq("id", id).select("id");
  if (error) return fromDbError(error);
  return data && data.length === 1 ? { ok: true } : NOT_YOURS;
}

async function saveField(table: "weddings" | Child, fields: Parameters<typeof checkField>[0], id: string, column: string, value: string) {
  const check = checkField(fields, String(column), value);
  if (!check.ok) return { ok: false, error: check.error, retry: false } as const;
  return updateRow(table, id, { [check.column]: check.value });
}

export async function saveWeddingField(weddingId: string, column: string, value: string): Promise<SaveResult> {
  return saveField("weddings", WEDDING_FIELDS, weddingId, column, value);
}

export async function saveEventField(eventId: string, column: string, value: string): Promise<SaveResult> {
  return saveField("events", EVENT_FIELDS, eventId, column, value);
}

export async function saveSectionField(sectionId: string, column: string, value: string): Promise<SaveResult> {
  return saveField("sections", SECTION_FIELDS, sectionId, column, value);
}

// The AD date is the one stored fact: the server works out the BS date itself, never taking it from the page.
export async function saveWeddingDate(weddingId: string, dateAd: string): Promise<SaveResult> {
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
