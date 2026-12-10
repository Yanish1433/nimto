import type { ReactElement } from "react";
import { bsDateLatin } from "../../lib/og-text";
import type { Wedding } from "../../lib/wedding";
import { FONT_WIDTHS } from "./font-widths";
import { NAME_LINE_HEIGHT, nameLayout } from "./name-layout";

export const OG_SIZE = { width: 1200, height: 630 };

// One template's share card. background and font.file are paths under public/ (see scripts/og-backgrounds.mjs).
export type OgCard = {
  background: string;
  font: { name: string; file: string };
  // Where the text goes and in which colours; scripts/og-static.mjs uses it too.
  style: CardStyle;
  render(wedding: Wedding, backgroundSrc: string): ReactElement;
};

// The dates are set in one plain serif on every card, so they stay readable when WhatsApp shows the card 300px wide.
export const DATE_FONT = { name: "Lora", file: "/og-cards/fonts/lora.ttf" };
const AD_SIZE = 46;
const BS_SIZE = 38;
const DATE_BLOCK = 130;

export type CardStyle = {
  id: string;
  font: keyof typeof FONT_WIDTHS;
  // The flat area of the background that the text may use.
  box: { left: number; top: number; width: number; height: number };
  names: string;
  date: string;
};

// The date lines. A missing date leaves its line out: never "BS" on its own.
export function dateLines(date: Wedding["date"]): { ad: string; bs: string } {
  const bs = bsDateLatin(date.bs).trim();
  return { ad: date.ad.trim(), bs: bs ? `${bs} BS` : "" };
}

// Every card is the template's painted background with the names (Latin: the renderer cannot shape Devanagari)
// and the date over it.
export function makeCard(style: CardStyle): OgCard {
  const { id, font, box, names, date } = style;
  return {
    style,
    background: `/og-cards/${id}.png`,
    font: { name: font, file: `/og-cards/fonts/${font}.ttf` },
    render(wedding, backgroundSrc) {
      const { ad, bs } = dateLines(wedding.date);
      const { lines, size } = nameLayout(wedding.couple.first.en, wedding.couple.second.en, FONT_WIDTHS[font], {
        width: box.width,
        height: box.height - DATE_BLOCK,
      });
      return (
        <div style={{ width: "100%", height: "100%", display: "flex", position: "relative" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a PNG by ImageResponse, not shown in a page */}
          <img src={backgroundSrc} width={OG_SIZE.width} height={OG_SIZE.height} alt="" style={{ position: "absolute", left: 0, top: 0 }} />
          <div style={{ position: "absolute", ...box, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            {lines.map((line, i) => (
              <div key={i} style={{ display: "flex", whiteSpace: "nowrap", fontFamily: font, fontSize: size, lineHeight: NAME_LINE_HEIGHT, color: names }}>
                {line}
              </div>
            ))}
            {ad ? <div style={{ display: "flex", marginTop: 18, fontFamily: DATE_FONT.name, fontSize: AD_SIZE, color: date }}>{ad}</div> : null}
            {bs ? <div style={{ display: "flex", marginTop: ad ? 0 : 18, fontFamily: DATE_FONT.name, fontSize: BS_SIZE, color: date }}>{bs}</div> : null}
          </div>
        </div>
      );
    },
  };
}
