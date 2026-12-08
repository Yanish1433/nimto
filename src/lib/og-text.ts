import { BS_MONTHS } from "./bs-date";

// The share-image renderer (Satori) cannot shape Devanagari: its conjuncts break. Cards therefore carry Latin
// text only; this turns a Nepali BS date such as "९ बैशाख २०८४" into "9 Baisakh 2084".
export function bsDateLatin(bs: string): string {
  let out = bs.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)));
  for (const m of BS_MONTHS) out = out.replace(m.ne, m.en);
  return out;
}
