// The shape of each design's photo slots, as plain data, so the editor's "Adjust" sheet can show the photo in the
// real shape without loading the templates. Taken from each template's CSS at a 390px phone; keep them in step.
import type { TemplateId } from "../lib/wedding";
import { areaName, galleryLayout } from "./shared/gallery-layout";

type CoverSlot = {
  aspect: number | null; // width / height; null: the photo's own ratio, kept within OWN_RATIO
  y: number; // the CSS object-position of an unframed photo (x is always 0.5)
  radius?: string;
};
// A gallery grid on the phone, in any one unit (px or cqw): width, row height, gap, and the mat around a photo.
type GridSlot = { width: number; row: number; gap: number; inset: number; radius?: string };
export type TemplatePhotoSlots = { cover: CoverSlot; gallery: GridSlot };

const ARCH = "999px 999px 0 0";

export const PHOTO_SLOTS: Record<TemplateId, TemplatePhotoSlots> = {
  sindoor: { cover: { aspect: 3 / 4, y: 0.5 }, gallery: { width: 350, row: 192, gap: 10, inset: 0 } }, // shows no photos
  dabu: { cover: { aspect: 3 / 4, y: 0.5 }, gallery: { width: 350, row: 192, gap: 12, inset: 0 } },
  chameli: { cover: { aspect: 3 / 4, y: 0.3, radius: ARCH }, gallery: { width: 302, row: 192, gap: 10, inset: 6 } },
  gulab: { cover: { aspect: 600 / 760, y: 0.5, radius: ARCH }, gallery: { width: 350, row: 192, gap: 11, inset: 5 } },
  mangal: { cover: { aspect: 4 / 5, y: 0.3, radius: ARCH }, gallery: { width: 70, row: 38, gap: 2.4, inset: 1.7, radius: "3rem 3rem 4px 4px" } },
  lokta: { cover: { aspect: 4 / 5, y: 0.3 }, gallery: { width: 84, row: 38, gap: 3, inset: 1.7 } },
  mithila: { cover: { aspect: null, y: 0.5 }, gallery: { width: 73, row: 32, gap: 2.6, inset: 1.5 } },
  paubha: { cover: { aspect: null, y: 0.5 }, gallery: { width: 76, row: 32, gap: 2.4, inset: 1.4 } },
};

// Designs that show a cover at its own ratio (Mithila, Paubha) still stop at these, so a panorama is not a thin
// strip and a very tall picture is not five screens long.
export const OWN_RATIO = { min: 9 / 16, max: 2 };
export const ownRatio = (width: number, height: number) =>
  Math.min(OWN_RATIO.max, Math.max(OWN_RATIO.min, width > 0 && height > 0 ? width / height : 1));

const slotsFor = (template: string) => PHOTO_SLOTS[Object.hasOwn(PHOTO_SLOTS, template) ? (template as TemplateId) : "sindoor"];

export type Slot = { aspect: number; x: number; y: number; radius?: string };

export function coverSlot(template: string, photo: { width: number; height: number }): Slot {
  const { aspect, y, radius } = slotsFor(template).cover;
  return { aspect: aspect ?? ownRatio(photo.width, photo.height), x: 0.5, y, radius };
}

// The tile of gallery photo `index` of `count`: its shape depends on both (shared/gallery-layout.ts).
export function gallerySlot(template: string, index: number, count: number): Slot {
  const g = slotsFor(template).gallery;
  const rows = (galleryLayout(count)?.mobile ?? ["a a", "a a"]).map((r) => r.split(" "));
  const name = areaName(index);
  const spanY = rows.filter((r) => r.includes(name)).length || 1;
  const spanX = rows.find((r) => r.includes(name))?.filter((c) => c === name).length || 1;
  const column = (g.width - g.gap) / 2;
  const width = spanX * column + (spanX - 1) * g.gap - 2 * g.inset;
  const height = spanY * g.row + (spanY - 1) * g.gap - 2 * g.inset;
  return { aspect: width / height, x: 0.5, y: 0.35, radius: g.radius }; // 0.35: shared.css
}
