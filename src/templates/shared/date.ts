import { adToBs, BS_MONTHS, formatBsNepali, toDevanagariDigits } from "../../lib/bs-date";
import type { Wedding } from "@/lib/wedding";

// The wedding date broken into the pieces the date lockups show, in both scripts. Read only from Wedding:
// date.ad ("26 November 2027"), date.bs, and the main ceremony's time. Never throws; a date it can't read
// comes back with ok: false and the plain text in `raw`.
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTHS_NE = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"];
const DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAYS_NE = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];

export type Both = { en: string; ne: string };
export type DateParts = {
  ok: boolean;
  raw: string;
  weekday: Both;
  month: Both;
  day: Both;
  year: Both;
  time: Both | null;
  bs: Both;
};

const MAIN_EVENT = /wedding|janti|swayambar|vivah|bibaha|ceremony|puja/i;

function timeOf(events: Wedding["events"]): Both | null {
  const main = events.find((e) => MAIN_EVENT.test(e.name)) ?? events[Math.floor(events.length / 2)];
  const m = main?.time.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!m) return null;
  const hour = Number(m[1]);
  const pm = m[3].toUpperCase() === "PM";
  const when = !pm ? "बिहान" : hour === 12 || hour < 4 ? "दिउँसो" : hour < 8 ? "साँझ" : "राति";
  return { en: `${hour}:${m[2]} ${m[3].toUpperCase()}`, ne: `${when} ${toDevanagariDigits(`${hour}:${m[2]}`)} बजे` };
}

export function dateParts(w: Wedding): DateParts {
  const raw = w.date.ad;
  const bsRaw = w.date.bs;
  const time = timeOf(w.events);
  const m = raw.match(/^\s*(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})\s*$/);
  const monthIdx = m ? MONTHS_EN.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) : -1;
  if (!m || monthIdx < 0) {
    return { ok: false, raw, weekday: { en: "", ne: "" }, month: { en: "", ne: "" }, day: { en: "", ne: "" }, year: { en: "", ne: "" }, time, bs: { en: bsRaw, ne: bsRaw } };
  }
  const [day, year] = [Number(m[1]), Number(m[3])];
  const when = new Date(Date.UTC(year, monthIdx, day));
  const iso = `${year}-${String(monthIdx + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  // The BS date on the wedding is the source of truth for Nepali. English is the same date in Latin letters,
  // worked out from the AD date with bs-date.ts; if the two disagree, show the stored text in both.
  let bs: Both = { en: bsRaw, ne: bsRaw };
  try {
    const d = adToBs(iso);
    const ne = formatBsNepali(d);
    if (!bsRaw || ne === bsRaw) bs = { en: `${d.day} ${BS_MONTHS[d.month - 1].en} ${d.year} BS`, ne };
  } catch {
    // out of the BS table's range: keep the stored text
  }
  return {
    ok: true,
    raw,
    weekday: { en: DAYS_EN[when.getUTCDay()], ne: DAYS_NE[when.getUTCDay()] },
    month: { en: MONTHS_EN[monthIdx], ne: MONTHS_NE[monthIdx] },
    day: { en: String(day).padStart(2, "0"), ne: toDevanagariDigits(String(day).padStart(2, "0")) },
    year: { en: String(year), ne: toDevanagariDigits(String(year)) },
    time,
    bs,
  };
}

// Interface words used by every template, in both scripts.
export const WORDS = {
  ceremonies: { en: "Ceremonies", ne: "समारोहहरू" },
  gallery: { en: "Moments", ne: "तस्बिरहरू" },
  story: { en: "Our story", ne: "हाम्रो कथा" },
  venue: { en: "Venue", ne: "स्थान" },
  dress: { en: "Dress code", ne: "पहिरन" },
  maps: { en: "Open in maps", ne: "नक्सामा हेर्नुहोस्" },
  info: { en: "Good to know", ne: "जान्न आवश्यक" },
  and: { en: "and", ne: "र" },
} as const;
