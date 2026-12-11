import { cache } from "react";
import { isValidSlug } from "./host";
import { sampleWeddings } from "./sample-wedding";
import { supabaseEnv } from "./supabase/env";
import { createSupabasePublicClient } from "./supabase/server";
import { selectWithFraming } from "./framing";
import { WEDDING_COLUMNS, weddingFromRow, type WeddingRow } from "./wedding-row";
import type { Framing } from "./framing";

// Text in both scripts. Nepali is shown with lang="ne" so Devanagari renders with the right font.
export type Bilingual = { en: string; ne: string };

export type WeddingEvent = {
  id: string;
  name: string;
  time: string;
  venue: string;
  dressCode: string;
};

export type TemplateId = "sindoor" | "dabu" | "chameli" | "gulab" | "mangal" | "lokta" | "mithila" | "paubha";

// A phone number a guest may call or message. Shown on the public page.
export type Contact = { name: string; phone: string };

// framing: how the couple placed the picture in its slot (src/lib/framing.ts). Absent: the template's default.
export type WeddingPhoto = { url: string; width: number; height: number; framing?: Framing };

export type Wedding = {
  slug: string;
  template: TemplateId;
  couple: { first: Bilingual; second: Bilingual };
  // Plain text for now: AD and Bikram Sambat. No date library yet.
  date: { ad: string; bs: string };
  city: string;
  venue: string;
  mapUrl: string;
  events: WeddingEvent[];
  story: Bilingual;
  info: { title: string; body: string };
  // Absent on the built-in samples. An empty slot (cover null, gallery []) is hidden on the guest page.
  photos?: { cover: WeddingPhoto | null; gallery: WeddingPhoto[] };
  // Used by the Mangal, Lokta, Mithila and Paubha templates only; every other template ignores them. Absent or empty means "hide".
  groomParents?: Bilingual;
  brideParents?: Bilingual;
  families?: Bilingual;
  contacts?: Contact[];
  // When the wedding row last changed. Absent on the built-in samples. Used to version the share image URL.
  updatedAt?: string;
};

// The built-in samples first, then a published wedding from Supabase.
// Without the Supabase env values (tests, the gate, the boot check) it serves the samples only and
// never touches the network. cache() shares one lookup between generateMetadata and the page.
export const getWeddingBySlug = cache(async (slug: string): Promise<Wedding | null> => {
  const sample = sampleWeddings.find((w) => w.slug === slug);
  if (sample) return sample;
  if (!supabaseEnv() || !isValidSlug(slug)) return null;

  const client = createSupabasePublicClient();
  const { data, error } = await selectWithFraming(WEDDING_COLUMNS, (columns) =>
    client.from("weddings").select(columns).eq("subdomain", slug).eq("status", "published").maybeSingle<WeddingRow>(),
  );
  if (error) throw new Error(`Could not load wedding "${slug}": ${error.message}`);
  return data ? weddingFromRow(data) : null;
});
