import { bsDateLatin } from "../../lib/og-text";
import type { Wedding } from "../../lib/wedding";

// The card for a template without one of its own, and (with null) the plain Nimto card for a wedding that is
// missing or not published.
export function genericCard(wedding: Wedding | null) {
  const names = wedding ? `${wedding.couple.first.en} & ${wedding.couple.second.en}` : "Nimto";
  const sub = wedding ? "are getting married" : "Wedding invitation websites for Nepal";
  const ad = wedding?.date.ad ?? "";
  const bs = wedding ? bsDateLatin(wedding.date.bs) : "";
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        background: "linear-gradient(135deg, #1c0f1f 0%, #4a1f45 65%, #b3122e 140%)",
        color: "white",
        fontFamily: "serif",
        border: "14px solid #f2a20c",
      }}
    >
      <div style={{ fontSize: 112, fontWeight: 700, display: "flex", textAlign: "center" }}>{names}</div>
      <div style={{ fontSize: 44, color: "rgba(255,255,255,0.88)", display: "flex" }}>{sub}</div>
      {wedding ? (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginTop: 16, fontSize: 40, color: "#f2a20c" }}>
          <div style={{ display: "flex" }}>{ad}</div>
          {bs ? <div style={{ display: "flex" }}>{bs} BS</div> : null}
        </div>
      ) : null}
    </div>
  );
}
