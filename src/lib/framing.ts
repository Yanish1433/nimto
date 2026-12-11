// Photo framing: the couple chooses which part of a photo a slot shows (supabase/migrations/0013_photo_framing.sql).
// The file is never re-cropped. x and y (0..1) are a focal point on the picture: that point is kept at the same
// relative place in the slot, so it stays in view in every slot shape. zoom (1..4) magnifies around it.
// With object-fit: cover and x, y in 0..1 the slot can never show an empty edge.
import type { CSSProperties } from "react";
import { PHOTO_COLUMNS } from "./photos";

export type Framing = { x: number; y: number; zoom: number };
export type FramingColumns = { focus_x?: number | null; focus_y?: number | null; zoom?: number | null };
export type Size = { width: number; height: number };

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const round3 = (n: number) => Math.round(n * 1000) / 1000;

// What a stored row says, or null (no framing: the template's own CSS decides, as before).
export function framingFromRow(row: FramingColumns): Framing | null {
  const { focus_x: x, focus_y: y, zoom } = row;
  if (x == null && y == null && zoom == null) return null;
  return { x: clamp(x ?? 0.5, 0, 1), y: clamp(y ?? 0.5, 0, 1), zoom: clamp(zoom ?? 1, MIN_ZOOM, MAX_ZOOM) };
}

// The request body's framing -> the columns to write. null resets; undefined means the input is not allowed.
export function parseFraming(value: unknown): Required<FramingColumns> | undefined {
  if (value === null) return { focus_x: null, focus_y: null, zoom: null };
  if (!value || typeof value !== "object") return undefined;
  const { x, y, zoom } = value as Record<string, unknown>;
  const within = (n: unknown, min: number, max: number): n is number => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max;
  if (!within(x, 0, 1) || !within(y, 0, 1) || !within(zoom, MIN_ZOOM, MAX_ZOOM)) return undefined;
  return { focus_x: round3(x), focus_y: round3(y), zoom: round3(zoom) };
}

// The style of a framed <img> (object-fit: cover, inside a box that clips). undefined without framing, so an
// unframed photo renders exactly as before. `scale` (not `transform`) leaves the gallery's hover zoom working.
export function framingStyle(framing: Framing | null | undefined): CSSProperties | undefined {
  if (!framing) return undefined;
  const at = `${round3(framing.x * 100)}% ${round3(framing.y * 100)}%`;
  return framing.zoom > 1 ? { objectPosition: at, scale: String(framing.zoom), transformOrigin: at } : { objectPosition: at };
}

// Move the photo by (dx, dy) screen pixels inside a slot of size `box`. The photo follows the finger.
export function panBy(f: Framing, dx: number, dy: number, box: Size, image: Size): Framing {
  const cover = Math.max(box.width / image.width, box.height / image.height);
  const axis = (at: number, delta: number, imageSide: number, boxSide: number) => {
    const spare = imageSide * cover * f.zoom - boxSide; // how far the photo can travel on this axis
    return spare > 0.5 ? clamp(at - delta / spare, 0, 1) : at;
  };
  if (!Number.isFinite(cover) || cover <= 0) return f;
  return { ...f, x: axis(f.x, dx, image.width, box.width), y: axis(f.y, dy, image.height, box.height) };
}

export const zoomTo = (f: Framing, zoom: number): Framing => ({ ...f, zoom: clamp(zoom, MIN_ZOOM, MAX_ZOOM) });

// ---- reading and writing before 0013 has been run

export const FRAMING_COLUMNS = "focus_x, focus_y, zoom";
export const FRAMING_MISSING = "Photo framing needs the 0013 database update";

// 42703: Postgres has no such column (a read). PGRST204: PostgREST has no such column (a write).
export const isFramingMissing = (error: { code?: string } | null | undefined) => error?.code === "42703" || error?.code === "PGRST204";

export const withFramingColumns = (columns: string) =>
  columns.replace(`photos(${PHOTO_COLUMNS})`, `photos(${PHOTO_COLUMNS}, ${FRAMING_COLUMNS})`);

// Run a wedding select with the framing columns; if the database has none yet, once more without them.
// `columns` is the select list without framing; every photo then has the default framing.
export async function selectWithFraming<R extends { error: { code?: string } | null }>(
  columns: string,
  run: (columns: string) => PromiseLike<R>,
): Promise<R> {
  const result = await run(withFramingColumns(columns));
  return isFramingMissing(result.error) ? run(columns) : result;
}
