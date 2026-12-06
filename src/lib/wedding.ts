import { sampleWeddings } from "./sample-wedding";

// Text in both scripts. Nepali is shown with lang="ne" so Devanagari renders with the right font.
export type Bilingual = { en: string; ne: string };

export type WeddingEvent = {
  id: string;
  name: string;
  time: string;
  venue: string;
  dressCode: string;
};

export type TemplateId = "sindoor" | "dabu";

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
};

// N3 swaps this for Supabase; callers only depend on the signature.
export function getWeddingBySlug(slug: string): Wedding | null {
  return sampleWeddings.find((w) => w.slug === slug) ?? null;
}
