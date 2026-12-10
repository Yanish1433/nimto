import { toDevanagariDigits } from "../../lib/bs-date";
import type { Bilingual } from "../../lib/wedding";

// Small text helpers for the Mangal card. Pure, so they are tested on their own.

const SUFFIX: Record<number, string> = { 1: "st", 2: "nd", 3: "rd" };

// 1 -> "1st", 2 -> "2nd", 11 -> "11th", 22 -> "22nd".
export function ordinal(n: number): string {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  return `${n}${teen ? "th" : (SUFFIX[n % 10] ?? "th")}`;
}

// "Thu 18 February, 11:30 AM" -> { h: 11, m: "30", pm: false }. Null when the text has no clock time.
export function clockOf(text: string): { h: number; m: string; pm: boolean } | null {
  const m = text.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  return { h: Number(m[1]), m: m[2], pm: m[3].toUpperCase() === "PM" };
}

// "11:30 AM" and "बिहान ११:३० बजे", the same clock in both scripts.
export function clockBoth({ h, m, pm }: { h: number; m: string; pm: boolean }): Bilingual {
  const when = !pm ? "बिहान" : h === 12 || h < 4 ? "दिउँसो" : h < 8 ? "साँझ" : "राति";
  return { en: `${h}:${m} ${pm ? "PM" : "AM"}`, ne: `${when} ${toDevanagariDigits(`${h}:${m}`)} बजे` };
}

// ---- phone links. WhatsApp wants https://wa.me/<country code + number>, digits only.

const digitsOf = (phone: string) => phone.replace(/\D/g, "");

// Digits for wa.me, or null when the number has no country code we can be sure of.
//   "+977 98XXXXXXXX" with real digits, "00977...", "977...": used as written
//   "98xxxxxxxx" / "97xxxxxxxx" (a 10-digit Nepal mobile): 977 is put in front
//   anything shorter, or a number we can't place: no WhatsApp link
export function whatsappDigits(phone: string): string | null {
  const raw = phone.trim();
  let d = digitsOf(raw);
  if (d.length < 7) return null;
  if (!raw.startsWith("+") && d.startsWith("00")) d = d.slice(2);
  else if (!raw.startsWith("+") && d.length === 10 && /^9[78]/.test(d)) d = `977${d}`;
  else if (!raw.startsWith("+") && d.length < 11) return null;
  return d.length >= 11 && d.length <= 15 ? d : null;
}

// tel: keeps the + form. A number with fewer than 7 digits (a placeholder like 98XXXXXXXX) gets no link at all.
export function telHref(phone: string): string | null {
  const d = digitsOf(phone);
  if (d.length < 7) return null;
  const wa = whatsappDigits(phone);
  return wa ? `tel:+${wa}` : `tel:${phone.trim().startsWith("+") ? "+" : ""}${d}`;
}

export function whatsappHref(phone: string): string | null {
  const d = whatsappDigits(phone);
  return d ? `https://wa.me/${d}` : null;
}
