// Event times are typed in Nepal time (Asia/Kathmandu, UTC+05:45, no daylight saving since 1986)
// and stored as timestamptz. Fixed offset, so this needs no time-zone database.
const OFFSET_MS = (5 * 60 + 45) * 60_000;

// "2027-04-21T16:00" (Nepal) -> "2027-04-21T10:15:00.000Z". null for anything else.
export function nepalLocalToUtc(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  const asUtc = Date.UTC(year, month - 1, day, hour, minute);
  const back = new Date(asUtc);
  // Rejects 31 February, 25:00 and the like instead of rolling them over.
  if (back.getUTCMonth() !== month - 1 || back.getUTCDate() !== day || back.getUTCHours() !== hour) return null;
  return new Date(asUtc - OFFSET_MS).toISOString();
}

// "2027-04-21T10:15:00+00:00" -> "2027-04-21T16:00", the value of an <input type="datetime-local">.
export function utcToNepalLocal(iso: string | null): string {
  if (!iso) return "";
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return "";
  return new Date(time + OFFSET_MS).toISOString().slice(0, 16);
}
