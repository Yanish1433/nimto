// Server-only: stores and removes photo files. Two back ends behind one small interface:
//   supabase (default, PHOTO_STORAGE unset or "supabase"): Supabase Storage bucket `wedding-photos`, written with the
//     signed-in user's own session client, so storage RLS (0006_photo_bucket.sql) decides who may write.
//   r2: the Cloudflare R2 binding PHOTOS (src/lib/r2.ts), served through /p/[...key].
// Keys are the same in both (w/{wedding_id}/{uuid}.webp|jpg), so moving between them is a file copy.
import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { photoMode, publicPhotoUrl, PHOTO_BUCKET, type PhotoMode } from "./photos";
import { photoBucket } from "./r2";
import { supabaseEnv } from "./supabase/env";

export type PhotoStorage = {
  put(key: string, bytes: ArrayBuffer, contentType: string): Promise<void>; // throws if the file was not stored
  remove(key: string): Promise<void>; // throws on a hard failure; a missing file is fine
  publicUrl(key: string): string;
};

export const serverPhotoMode = (): PhotoMode => photoMode(process.env.PHOTO_STORAGE ?? process.env.NEXT_PUBLIC_PHOTO_STORAGE);

export function supabasePhotoStorage(client: SupabaseClient, supabaseUrl: string | undefined): PhotoStorage {
  const bucket = () => client.storage.from(PHOTO_BUCKET);
  return {
    async put(key, bytes, contentType) {
      // upsert:false means no UPDATE policy is needed and an existing key can never be overwritten.
      const { error } = await bucket().upload(key, bytes, { contentType, upsert: false });
      if (error) throw new Error(`photo upload failed: ${error.message}`);
    },
    async remove(key) {
      const { error } = await bucket().remove([key]); // needs the member SELECT + DELETE policies
      if (error) throw new Error(`photo remove failed: ${error.message}`);
    },
    publicUrl: (key) => publicPhotoUrl(key, "supabase", supabaseUrl),
  };
}

export async function r2PhotoStorage(): Promise<PhotoStorage | null> {
  const bucket = await photoBucket();
  if (!bucket) return null;
  return {
    async put(key, bytes, contentType) {
      await bucket.put(key, bytes, { httpMetadata: { contentType } });
    },
    async remove(key) {
      await bucket.delete(key);
    },
    publicUrl: (key) => publicPhotoUrl(key, "r2", undefined),
  };
}

// null only in r2 mode without a binding (the "not set up" answer); supabase mode always has a storage.
export async function photoStorage(client: SupabaseClient): Promise<PhotoStorage | null> {
  if (serverPhotoMode() === "r2") return r2PhotoStorage();
  return supabasePhotoStorage(client, supabaseEnv()?.url);
}
