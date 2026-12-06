// Bikram Sambat (BS) <-> Gregorian (AD) dates, from a table of BS month lengths. No dependency,
// no Node API: it runs the same in the browser, in Node and on Cloudflare Workers.
//
// Source of the table: the month lengths of @sbmdkl/nepali-date-converter 2.0.5 (src/config.ts, MIT).
// BS 2000–2090 also matches, year by year, nepali-date-converter 3.4.2 (dist/lib/date-config.js) and
// bikram-sambat 1.8.1 (ENCODED_MONTH_LENGTHS), checked in N7. BS 2091–2099 comes from the first source
// only: those years are projections, like every published calendar that far ahead.
// No source found has BS 2100, so it is out of range (a clear error, never a guessed date).
// Spot checks against news and government sources are in bs-date.test.ts.

export const BS_MIN_YEAR = 2000;
export const BS_MAX_YEAR = 2099;

// One string per BS year from 2000: twelve digits, each a month length minus 29 (Baisakh first).
const MONTH_LENGTHS: readonly string[] = [
  "132321110102", "223222101011", "223321101011", "232321110012", "132321110102", // 2000–2004
  "223222101011", "223321101011", "232321110012", "222322011002", "223222101011", // 2005–2009
  "223321101011", "232321110012", "222322011011", "223222101011", "223321101011", // 2010–2014
  "232321110012", "222322011011", "223222101011", "232321101011", "232321110102", // 2015–2019
  "222322101011", "223222101011", "232321110011", "232321110102", "222322101011", // 2020–2024
  "223222101011", "232321110012", "132321110102", "223222101011", "223231101011", // 2025–2029
  "232321110012", "132321110102", "223222101011", "223321101011", "232321110012", // 2030–2034
  "132322011002", "223222101011", "223321101011", "232321110012", "222322011011", // 2035–2039
  "223222101011", "223321101011", "232321110012", "222322011011", "223222101011", // 2040–2044
  "232321101011", "232321110012", "222322101011", "223222101011", "232321110011", // 2045–2049
  "232321110102", "222322101011", "223222101011", "232321110011", "232321110102", // 2050–2054
  "223222101011", "223231101011", "232321110012", "132321110102", "223222101011", // 2055–2059
  "223321101011", "232321110012", "132322010102", "223222101011", "223321101011", // 2060–2064
  "232321110012", "222322011002", "223222101011", "223321101011", "232321110012", // 2065–2069
  "222322011011", "223222101011", "232321101011", "232321110012", "222322101011", // 2070–2074
  "223222101011", "232321110011", "232321110102", "222322101011", "223222101011", // 2075–2079
  "232321110011", "232321110102", "223222101011", "223222101011", "223221110111", // 2080–2084
  "232312110111", "132321110111", "223222110111", "123312110111", "132321110111", // 2085–2089
  "132321110111", "223222110111", "123321110111", "132321110111", "223221110111", // 2090–2094
  "223222101111", "123321101011", "232321110111", "223222010102", "232321110012", // 2095–2099
];

// 1 Baisakh 2000 BS is 14 April 1943 AD.
const EPOCH_UTC = Date.UTC(1943, 3, 14);
const DAY_MS = 86_400_000;

export const BS_MONTHS: readonly { en: string; ne: string }[] = [
  { en: "Baisakh", ne: "बैशाख" },
  { en: "Jestha", ne: "जेठ" },
  { en: "Asar", ne: "असार" },
  { en: "Shrawan", ne: "साउन" },
  { en: "Bhadra", ne: "भदौ" },
  { en: "Asoj", ne: "असोज" },
  { en: "Kartik", ne: "कार्तिक" },
  { en: "Mangsir", ne: "मंसिर" },
  { en: "Poush", ne: "पुष" },
  { en: "Magh", ne: "माघ" },
  { en: "Falgun", ne: "फागुन" },
  { en: "Chaitra", ne: "चैत" },
];

export type BsDate = { year: number; month: number; day: number }; // month 1–12

export class BsDateError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BsDateError";
  }
}

const RANGE = `Dates from ${BS_MIN_YEAR} to ${BS_MAX_YEAR} BS only`;

export function bsMonthLength(year: number, month: number): number {
  if (!Number.isInteger(year) || year < BS_MIN_YEAR || year > BS_MAX_YEAR) throw new BsDateError(RANGE);
  if (!Number.isInteger(month) || month < 1 || month > 12) throw new BsDateError("The month must be 1 to 12");
  return 29 + Number(MONTH_LENGTHS[year - BS_MIN_YEAR][month - 1]);
}

function yearLength(year: number): number {
  let days = 0;
  for (let m = 1; m <= 12; m++) days += bsMonthLength(year, m);
  return days;
}

const pad = (n: number, width = 2) => String(n).padStart(width, "0");

// 9 Baisakh 2084 -> "2027-04-22".
export function bsToAd({ year, month, day }: BsDate): string {
  const length = bsMonthLength(year, month);
  if (!Number.isInteger(day) || day < 1 || day > length) {
    throw new BsDateError(`${BS_MONTHS[month - 1].en} ${year} has ${length} days`);
  }
  let days = day - 1;
  for (let y = BS_MIN_YEAR; y < year; y++) days += yearLength(y);
  for (let m = 1; m < month; m++) days += bsMonthLength(year, m);
  return new Date(EPOCH_UTC + days * DAY_MS).toISOString().slice(0, 10);
}

// "2027-04-22" -> 9 Baisakh 2084.
export function adToBs(ad: string): BsDate {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ad);
  const utc = match ? Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : NaN;
  // Date.UTC rolls 31 February over to March: only a date that prints back the same is real.
  if (!match || new Date(utc).toISOString().slice(0, 10) !== ad) throw new BsDateError("Enter a real date");
  let days = Math.round((utc - EPOCH_UTC) / DAY_MS);
  if (days < 0) throw new BsDateError(RANGE);
  for (let year = BS_MIN_YEAR; year <= BS_MAX_YEAR; year++) {
    const length = yearLength(year);
    if (days < length) {
      for (let month = 1; ; month++) {
        const m = bsMonthLength(year, month);
        if (days < m) return { year, month, day: days + 1 };
        days -= m;
      }
    }
    days -= length;
  }
  throw new BsDateError(RANGE);
}

// The stored form: "2084-01-09".
export function formatBsIso({ year, month, day }: BsDate): string {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

export function parseBsIso(value: string): BsDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  try {
    bsToAd(date);
  } catch (err) {
    if (err instanceof BsDateError) return null;
    throw err;
  }
  return date;
}

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
export const toDevanagariDigits = (value: string | number) =>
  String(value).replace(/\d/g, (d) => DEVANAGARI_DIGITS[Number(d)]);

// The guest page's form: "९ बैशाख २०८४".
export function formatBsNepali({ year, month, day }: BsDate): string {
  return `${toDevanagariDigits(day)} ${BS_MONTHS[month - 1].ne} ${toDevanagariDigits(year)}`;
}
