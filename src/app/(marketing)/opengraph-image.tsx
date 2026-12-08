import { ImageResponse } from "next/og";

export const alt = "Nimto: your wedding invitation, every ceremony on one link";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The share card. Latin text only (the renderer cannot shape Devanagari).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #1c0f1f 0%, #4a1f45 60%, #b3122e 130%)",
          color: "white",
          fontFamily: "serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 40, background: "#b3122e", borderRadius: 8, border: "3px solid #f2a20c" }} />
          <div style={{ fontSize: 56, fontWeight: 700 }}>Nimto</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 112, fontWeight: 700, lineHeight: 1, display: "flex" }}>Every ceremony.</div>
          <div style={{ fontSize: 112, fontWeight: 700, lineHeight: 1, color: "#f2a20c", display: "flex" }}>One link.</div>
        </div>
        <div style={{ fontSize: 34, color: "rgba(255,255,255,0.85)", display: "flex" }}>
          Wedding invitation websites for Nepal. Dates in BS and AD.
        </div>
      </div>
    ),
    size,
  );
}
