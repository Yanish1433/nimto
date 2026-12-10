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
  if (!w.couple_first_en?.trim()) missing.push("Groom's name (English)");
  if (!w.couple_second_en?.trim()) missing.push("Bride's name (English)");
  if (!w.date_ad) missing.push("Wedding date");
  return missing;
}

export function missingMessage(missing: string[]): string {
  return `Fill these in before you publish: ${missing.join(", ")}.`;
}

// Shown on a locked premium design, and when the database refuses one (set_wedding_template, P0001).
export const PREMIUM_LOCKED = "Premium: available after payment";

function listed(missing: string[]): string {
  return missing.length < 2 ? missing.join("") : `${missing.slice(0, -1).join(", ")} and ${missing.at(-1)}`;
}

// A save cleared something a live page needs, so the database took the page back to draft.
export function offlineMessage(missing: string[]): string {
  const many = missing.length > 1;
  return `Your page was taken offline because ${listed(missing)} ${many ? "are" : "is"} empty. Fill ${many ? "them" : "it"} in and publish again.`;
}

// Published, yet what was saved is incomplete (the page should already be offline; say so plainly).
export function liveMissingMessage(missing: string[]): string {
  return `Your live page is missing: ${missing.join(", ")}.`;
}
