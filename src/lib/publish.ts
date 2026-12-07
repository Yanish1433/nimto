// What a wedding needs before it can go live. Same rule as set_wedding_status() in
// supabase/migrations/0003_publish.sql: both English names and the AD date. Keep the two in step.
export type PublishFacts = {
  couple_first_en: string | null;
  couple_second_en: string | null;
  date_ad: string | null;
};

// Plain words for the page, in the order the editor shows the fields.
export function missingForPublish(w: PublishFacts): string[] {
  const missing: string[] = [];
  if (!w.couple_first_en?.trim()) missing.push("First name (English)");
  if (!w.couple_second_en?.trim()) missing.push("Second name (English)");
  if (!w.date_ad) missing.push("Wedding date");
  return missing;
}

export function missingMessage(missing: string[]): string {
  return `Fill these in before you publish: ${missing.join(", ")}.`;
}

// Shown on a locked premium design, and when the database refuses one (set_wedding_template, P0001).
export const PREMIUM_LOCKED = "Premium: available after payment";
