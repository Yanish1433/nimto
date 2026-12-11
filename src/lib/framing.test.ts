import { describe, expect, it, vi } from "vitest";
import {
  framingFromRow,
  framingStyle,
  isFramingMissing,
  panBy,
  parseFraming,
  selectWithFraming,
  withFramingColumns,
  zoomTo,
} from "./framing";
import { EDITOR_COLUMNS } from "../app/dashboard/w/[subdomain]/editor-types";
import { weddingFromRow, WEDDING_COLUMNS, type WeddingRow } from "./wedding-row";

describe("stored framing", () => {
  it("is nothing when the columns are absent or null", () => {
    expect(framingFromRow({})).toBeNull();
    expect(framingFromRow({ focus_x: null, focus_y: null, zoom: null })).toBeNull();
    expect(framingStyle(null)).toBeUndefined();
    expect(framingStyle(undefined)).toBeUndefined();
  });
  it("fills in and clamps what is partly there", () => {
    expect(framingFromRow({ zoom: 2 })).toEqual({ x: 0.5, y: 0.5, zoom: 2 });
    expect(framingFromRow({ focus_x: 9, focus_y: -1, zoom: 0 })).toEqual({ x: 1, y: 0, zoom: 1 });
  });
  it("becomes object-position, and scale only when zoomed", () => {
    expect(framingStyle({ x: 0.25, y: 1, zoom: 1 })).toEqual({ objectPosition: "25% 100%" });
    expect(framingStyle({ x: 0.333, y: 0, zoom: 2.5 })).toEqual({ objectPosition: "33.3% 0%", scale: "2.5", transformOrigin: "33.3% 0%" });
  });
  it("leaves an unframed photo's data as it was", () => {
    const row = { subdomain: "a-b", template: "dabu", photos: [{ kind: "cover", r2_key: "k", width: 10, height: 20, sort: 0 }] } as unknown as WeddingRow;
    expect(Object.keys(weddingFromRow(row).photos!.cover!)).toEqual(["url", "width", "height"]);
    row.photos![0].zoom = 2;
    expect(weddingFromRow(row).photos!.cover!.framing).toEqual({ x: 0.5, y: 0.5, zoom: 2 });
  });
});

describe("parseFraming (the server's check)", () => {
  it("rounds to 3 decimals and takes null as reset", () => {
    expect(parseFraming({ x: 0.123456, y: 1, zoom: 3.99999 })).toEqual({ focus_x: 0.123, focus_y: 1, zoom: 4 });
    expect(parseFraming(null)).toEqual({ focus_x: null, focus_y: null, zoom: null });
  });
  it("refuses everything else", () => {
    const bad = [undefined, 1, "x", {}, { x: 0.5, y: 0.5 }, { x: "0.5", y: 0.5, zoom: 1 }, { x: 2, y: 0, zoom: 1 }, { x: 0, y: -0.001, zoom: 1 }, { x: 0, y: 0, zoom: 0.5 }, { x: 0, y: 0, zoom: 4.01 }, { x: NaN, y: 0, zoom: 1 }, { x: 0, y: 0, zoom: Infinity }];
    for (const value of bad) expect(parseFraming(value)).toBeUndefined();
  });
});

describe("dragging and zooming", () => {
  const box = { width: 300, height: 400 };
  const wide = { width: 1600, height: 400 }; // shown 1600x400: 1300 px to spare sideways, none up and down
  const centre = { x: 0.5, y: 0.5, zoom: 1 };
  it("moves the photo with the finger", () => {
    expect(panBy(centre, 130, 50, box, wide)).toEqual({ x: 0.4, y: 0.5, zoom: 1 });
    expect(panBy(centre, -130, 0, box, wide).x).toBeCloseTo(0.6);
  });
  it("stops at the edges, so the slot is always covered", () => {
    expect(panBy(centre, 99999, 99999, box, wide)).toEqual({ x: 0, y: 0.5, zoom: 1 });
    expect(panBy({ ...centre, zoom: 2 }, -99999, -99999, box, wide)).toEqual({ x: 1, y: 1, zoom: 2 });
  });
  it("gives room on both axes once zoomed", () => {
    expect(panBy({ ...centre, zoom: 2 }, 0, 40, box, wide).y).toBeCloseTo(0.4);
  });
  it("does nothing with a size it cannot use", () => {
    expect(panBy(centre, 10, 10, box, { width: 0, height: 0 })).toEqual(centre);
  });
  it("keeps zoom within 1 and 4", () => {
    expect(zoomTo(centre, 9).zoom).toBe(4);
    expect(zoomTo(centre, 0).zoom).toBe(1);
  });
});

describe("before 0013 is run", () => {
  it("adds the columns to both select lists", () => {
    for (const columns of [WEDDING_COLUMNS, EDITOR_COLUMNS])
      expect(withFramingColumns(columns)).toContain("photos(id, kind, r2_key, width, height, sort, focus_x, focus_y, zoom)");
  });
  it.each(["42703", "PGRST204"])("reads again without them on %s", async (code) => {
    const run = vi.fn(async (columns: string) =>
      columns.includes("focus_x") ? { data: null, error: { code, message: "column photos_1.focus_x does not exist" } } : { data: "row", error: null },
    );
    await expect(selectWithFraming(WEDDING_COLUMNS, run)).resolves.toEqual({ data: "row", error: null });
    expect(run).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenLastCalledWith(WEDDING_COLUMNS);
  });
  it("reads once when the columns are there, and reports other errors", async () => {
    const run = vi.fn(async () => ({ error: { code: "08006" } }));
    await expect(selectWithFraming(WEDDING_COLUMNS, run)).resolves.toEqual({ error: { code: "08006" } });
    expect(run).toHaveBeenCalledTimes(1);
    expect(isFramingMissing(null)).toBe(false);
  });
});
