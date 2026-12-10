// Builds the small and cut-up versions of the Lokta art from the ten originals in public/templates/lokta/.
// Nothing is repainted from scratch: resizes, crops, and the painted flame lifted off the lamp and the diyo so
// they can be shown unlit and then lit. Run from the repo root: node scripts/lokta-art.mjs
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const dir = "public/templates/lokta";
const out = (name) => `${dir}/${name}.webp`;
const save = (img, name, q = 82) => img.webp({ quality: q, alphaQuality: 90, effort: 6 }).toFile(out(name));

async function rgba(name) {
  const { data, info } = await sharp(out(name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}
const image = (data, w, h) => sharp(data, { raw: { width: w, height: h, channels: 4 } });
const lum = (d, i) => 0.3 * d[i] + 0.6 * d[i + 1] + 0.1 * d[i + 2];

// Paints the flame out of a lit lamp.
//   half(y): half width of the flame at row y; rows above `rim` have nothing behind the flame (transparent),
//   rows below it are filled from the pixels left and right of the flame. keep(): wick pixels that stay.
async function unlight(name, { cx, top, bottom, half, rim, keep }) {
  const { data, w, h } = await rgba(name);
  const unlit = Buffer.from(data);
    for (let y = top; y <= bottom; y++) {
    const hw = half(y);
    const x0 = Math.round(cx - hw);
    const x1 = Math.round(cx + hw);
    const edge = (from, c) => (data[(y * w + from) * 4 + c] + data[(y * w + from - 1) * 4 + c] + data[(y * w + from + 1) * 4 + c]) / 3;
    for (let x = x0 - 4; x <= x1 + 4; x++) {
      const i = (y * w + x) * 4;
      if (keep(x, y, lum(data, i))) continue;
      const mix = x < x0 ? (x - (x0 - 4)) / 4 : x > x1 ? (x1 + 4 - x) / 4 : 1; // feathered edge
      const t = (x - (x0 - 4)) / (x1 - x0 + 8);
      for (let c = 0; c < 4; c++) {
        const fill = y < rim ? (c === 3 ? 0 : data[i + c]) : edge(x0 - 6, c) * (1 - t) + edge(x1 + 6, c) * t;
        unlit[i + c] = Math.round(data[i + c] * (1 - mix) + fill * mix);
      }
    }
  }
  return { unlit, w, h };
}

// ---- Sukunda: 435x800, the flame is the teardrop over its small dish.
const lamp = await unlight("lamp", {
  cx: 217,
  top: 536,
  bottom: 612,
  rim: 0,
  half: (y) => (y < 566 ? 3 + ((y - 536) / 30) * 12 : y > 600 ? 15 - (y - 600) / 3 : 15),
  keep: (x, y, l) => y > 596 && Math.abs(x - 216) < 8 && l < 150,
});
await save(image(lamp.unlit, lamp.w, lamp.h), "lamp-unlit", 86);
// The flame on its own: the original pixels inside a soft teardrop. Its box is left 45.52%, top 66.75%,
// width 9.2%, height 10% of the lamp (lokta.css .lkp-lampflame).
async function teardrop(name, box, w, h) {
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${box.width}" height="${box.height}" viewBox="0 0 40 80" preserveAspectRatio="none"><filter id="b"><feGaussianBlur stdDeviation="1.6"/></filter><path filter="url(#b)" fill="#fff" d="M20 5 C23 20 33 34 33 52 C33 66 27 73 20 73 C13 73 7 66 7 52 C7 34 17 20 20 5Z"/></svg>`,
  );
  const cut = await sharp(out(name)).extract(box).composite([{ input: mask, blend: "dest-in" }]).png().toBuffer();
  return sharp(cut).resize(w, h);
}
await save(await teardrop("lamp", { left: 198, top: 534, width: 40, height: 80 }, 40, 80), "lamp-flame", 92);

// ---- diyo: 558x478, the flame stands above the bowl.
const diyo = await unlight("diyo", {
  cx: 280,
  top: 4,
  bottom: 240,
  rim: 178,
  half: (y) => (y < 90 ? 12 + (y / 90) * 28 : y > 196 ? Math.max(14, 40 - (y - 196)) : 40),
  keep: (x, y, l) => y > 168 && x > 264 && x < 294 && l < 165,
});
await save(image(diyo.unlit, diyo.w, diyo.h).resize(200), "diyo-unlit");
// Box: left 42.7%, top 0, width 15.1%, height 48.1% of the diyo (lokta.css .lkp-diyoflame).
await save(await teardrop("diyo", { left: 238, top: 0, width: 84, height: 230 }, 40, 110), "diyo-flame", 90);

// ---- marigold heads, cut from the swag, and the long straight strand made of them.
async function head(cx, cy, r) {
  const mask = Buffer.from(`<svg width="${r * 2}" height="${r * 2}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`);
  return sharp(out("marigold"))
    .extract({ left: cx - r, top: cy - r, width: r * 2, height: r * 2 })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
}
const orange = await head(494, 236, 33);
const yellow = await sharp(await head(435, 233, 29)).resize(66, 66).png().toBuffer();
await save(sharp(orange), "flower", 85);

const swag = await rgba("marigold");
const leafBox = { x: 468, y: 262, w: 44, h: 100 };
const leaf = Buffer.alloc(leafBox.w * leafBox.h * 4);
for (let y = 0; y < leafBox.h; y++) {
  for (let x = 0; x < leafBox.w; x++) {
    const s = ((y + leafBox.y) * swag.w + x + leafBox.x) * 4;
    const d = (y * leafBox.w + x) * 4;
    const green = swag.data[s + 1] > swag.data[s] * 0.92;
    swag.data.copy(leaf, d, s, s + 4);
    if (!green) leaf[d + 3] = 0;
  }
}
const leafPng = await image(leaf, leafBox.w, leafBox.h).png().toBuffer();
const leafL = await sharp(leafPng).rotate(16, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const leafR = await sharp(leafPng).rotate(-16, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
const COUNT = 11;
const STEP = 50;
const layers = [
  { input: leafL, left: 0, top: (COUNT - 1) * STEP + 40 },
  { input: leafR, left: 80 - 71, top: (COUNT - 1) * STEP + 40 },
];
for (let i = COUNT - 1; i >= 0; i--) layers.push({ input: i % 2 ? yellow : orange, left: 7, top: i * STEP });
const strandH = (COUNT - 1) * STEP + 40 + 110;
const strand = await sharp({ create: { width: 80, height: strandH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite(layers)
  .png()
  .toBuffer();
await save(sharp(strand), "strand", 82);

// ---- the pillar without its wide capital, narrowed to the slim shaft of the reference card.
await save(sharp(out("pillar")).extract({ left: 65, top: 262, width: 180, height: 1138 }).resize(130, 1100, { fit: "fill" }), "pillar-slim", 80);

// ---- plain smaller copies.
await save(sharp(out("roof")).resize(820), "roof-sm", 80);
await save(sharp(out("corner")).resize(128), "corner-sm", 80);
await save(sharp(out("bracket")).resize(320), "bracket-sm", 80);
await save(sharp(out("lotus")).resize(200), "lotus-sm", 80);
await save(sharp(out("bell")).resize(160), "bell-sm", 80);
await save(sharp(out("kalash")).resize(240), "kalash-sm", 80);
await save(sharp(out("marigold")).resize(640), "marigold-sm", 80);

for (const n of ["lamp-unlit", "lamp-flame", "diyo-unlit", "diyo-flame", "flower", "strand", "pillar-slim", "roof-sm", "corner-sm", "bracket-sm", "lotus-sm", "bell-sm", "kalash-sm", "marigold-sm"]) {
  const m = await sharp(out(n)).metadata();
  console.log(n, m.width, m.height, m.size);
}
