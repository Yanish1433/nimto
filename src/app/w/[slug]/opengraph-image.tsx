import { ImageResponse } from "next/og";
import { bsDateLatin } from "@/lib/og-text";
import { getWeddingBySlug } from "@/lib/wedding";

export const alt = "A wedding invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share card for one wedding: the couple's names and the date in AD and BS. getWeddingBySlug asks Supabase with
// the anon key, so row-level security decides: only a published wedding comes back. Anything else, or a failure,
// gets the plain Nimto card. Latin text only (the renderer cannot shape Devanagari).
export default async function WeddingOpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  let wedding = null;
  try {
    wedding = await getWeddingBySlug(slug);
  } catch {
    wedding = null;
  }
  const names = wedding ? `${wedding.couple.first.en} & ${wedding.couple.second.en}` : "Nimto";
  const sub = wedding ? "are getting married" : "Wedding invitation websites for Nepal";
  const ad = wedding?.date.ad ?? "";
  const bs = wedding ? bsDateLatin(wedding.date.bs) : "";
  return new ImageResponse(
    (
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
            <div style={{ display: "flex" }}>{bs} BS</div>
          </div>
        ) : null}
      </div>
    ),
    size,
  );
}
