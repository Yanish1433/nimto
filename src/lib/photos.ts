// Photo rules shared by the browser (compression), the upload route and the editor.
// The database enforces the same cap and key shape (supabase/migrations/0004_photos.sql, cap redone in 0006_photo_bucket.sql);
// keep them in step. The files live in Supabase Storage or R2 (see photo-storage.ts); the column photos.r2_key keeps its
// old name but now means "storage key" in either mode.

export type PhotoKind = "cover" | "gallery";
export type PhotoExt = "webp" | "jpg";

export const MAX_EDGE = 1600; // longest side after compression, in pixels
export const MAX_DIMENSION = 4000; // the server and the database refuse anything larger
export const MAX_BYTES = 1_500_000; // the server refuses a larger file; compression aims near 200 KB
export const TARGET_BYTES = 200_000;
export const FREE_GALLERY_CAP = 1; // a free wedding: cover + one "moment" photo
export const PAID_GALLERY_CAP = 10; // a paid wedding: cover + up to 10 gallery photos

export const galleryCap = (isPaid: boolean) => (isPaid ? PAID_GALLERY_CAP : FREE_GALLERY_CAP);
export const canAddGallery = (count: number, isPaid: boolean) => count < galleryCap(isPaid);

// Scale to fit MAX_EDGE on the longest side; never enlarge. Whole pixels, at least 1.
export function fitSize(width: number, height: number, maxEdge = MAX_EDGE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (!(width > 0) || !(height > 0)) return { width: 1, height: 1 };
  const scale = longest > maxEdge ? maxEdge / longest : 1;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// JPEG quality steps tried until the file is near TARGET_BYTES (highest first).
export const QUALITY_STEPS = [0.85, 0.75, 0.65, 0.55, 0.45] as const;
export function pickQuality(sizeAt: (quality: number) => number | Promise<number>): Promise<number> {
  return (async () => {
    for (const q of QUALITY_STEPS) if ((await sizeAt(q)) <= TARGET_BYTES) return q;
    return QUALITY_STEPS[QUALITY_STEPS.length - 1];
  })();
}

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const KEY_PATTERN = new RegExp(`^w/(${UUID})/(${UUID})\.(webp|jpg)$`);

export const photoKey = (weddingId: string, id: string, ext: PhotoExt) => `w/${weddingId}/${id}.${ext}`;
export const isPhotoKey = (key: string) => KEY_PATTERN.test(key);

// Where the photo files live. Server: PHOTO_STORAGE (falls back to NEXT_PUBLIC_PHOTO_STORAGE). Browser and
// the pages: NEXT_PUBLIC_PHOTO_STORAGE only, inlined at build. Set both to the same value (default: supabase).
export type PhotoMode = "supabase" | "r2";
export const PHOTO_BUCKET = "wedding-photos";
export const photoMode = (value: string | undefined | null): PhotoMode => (value === "r2" ? "r2" : "supabase");

// Pure: the public address of a stored photo. Supabase mode with a project URL points straight at Supabase
// Storage (the Worker never carries the bytes); otherwise the app's own /p/ route (R2 mode, tests, samples).
export function publicPhotoUrl(key: string, mode: PhotoMode, supabaseUrl: string | undefined | null): string {
  if (mode === "supabase" && supabaseUrl) return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/${PHOTO_BUCKET}/${key}`;
  return `/p/${key}`;
}
// The one choke point for photo addresses; imported by the browser, so it reads only NEXT_PUBLIC_ values.
export const photoUrl = (key: string) =>
  publicPhotoUrl(key, photoMode(process.env.NEXT_PUBLIC_PHOTO_STORAGE), process.env.NEXT_PUBLIC_SUPABASE_URL);

// The file's own first bytes, not the Content-Type the client claims.
export function sniffImage(bytes: Uint8Array): { ext: PhotoExt; type: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  return null;
}

export const inRange = (n: unknown): n is number => typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= MAX_DIMENSION;

export type EditorPhoto = {
  id: string;
  kind: PhotoKind;
  r2_key: string;
  width: number;
  height: number;
  sort: number;
  // 0013_photo_framing.sql; absent or null: not framed.
  focus_x?: number | null;
  focus_y?: number | null;
  zoom?: number | null;
};
export const PHOTO_COLUMNS = "id, kind, r2_key, width, height, sort";

export const STORAGE_MISSING = "Photo storage is not set up";
