// Browser only: shrink a chosen picture before upload. Longest edge 1600 px, WebP aimed near 200 KB.
// createImageBitmap with imageOrientation "from-image" applies the EXIF rotation, so phone photos stand upright.
import { fitSize, MAX_BYTES, pickQuality, QUALITY_STEPS } from "./photos";

export type Compressed = { blob: Blob; width: number; height: number };

export const UNREADABLE = "That photo can't be read here. Try a JPEG, PNG or WebP picture (iPhone HEIC works only in Safari).";

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function compressPhoto(file: File): Promise<Compressed> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error(UNREADABLE);
  }
  const { width, height } = fitSize(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(UNREADABLE);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  // Safari's toBlob("image/webp") hands back a PNG: if the type is not WebP, use JPEG instead (the server takes both).
  const probe = await toBlob(canvas, "image/webp", 0.8);
  const type = probe?.type === "image/webp" ? "image/webp" : "image/jpeg";
  const cache = new Map<number, Blob>();
  const encode = async (q: number) => {
    const blob = await toBlob(canvas, type, q);
    if (!blob) throw new Error(UNREADABLE);
    cache.set(q, blob);
    return blob.size;
  };
  const quality = await pickQuality(encode);
  const blob = cache.get(quality) ?? (await toBlob(canvas, type, quality ?? QUALITY_STEPS[0]));
  if (!blob || blob.size > MAX_BYTES) throw new Error("That photo is too large to shrink. Try another one.");
  return { blob, width, height };
}
