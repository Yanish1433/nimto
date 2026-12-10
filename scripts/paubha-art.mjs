// Builds public/templates/paubha/*.webp from the raw Gemini art in design/paubha/raw/.
// Run from the repo root: node scripts/paubha-art.mjs [report-folder]
// The raw files are only read. design/ is not in git, so copy it into the checkout first.
//
//  * the pieces are painted on pure green (#00FF00); each pixel is keyed on its own greenness (never a flood fill),
//    so the ring centres and the holes in the endless knot clear by themselves; only the soft edge is despilled;
//  * the mandala ring has its own flame band, which is cut off: the flame ring is the only flame band on the card;
//  * both rings are the same square about the same centre, so they turn without wobble;
//  * the pattern tiles are not keyed. A tile that does not wrap cleanly can be mirror-tiled.
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const RAW = "design/paubha/raw";
const OUT = "public/templates/paubha";
mkdirSync(OUT, { recursive: true });

const SOLID = 90; // greenness <= SOLID: fully solid
const CLEAR = 170; // greenness >= CLEAR: fully clear
const CENTRE = { x: 511, y: 514 }; // true centre of both rings, in source pixels
const RING_SIDE = 900;
const MANDALA_R = 404; // outer edge of the blue rim; the mandala's own flames lie beyond it

async function key(name) {
  const { data, info } = await sharp(`${RAW}/${name}.jpg`).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const out = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const r = data[p * 3];
    let g = data[p * 3 + 1];
    const b = data[p * 3 + 2];
    const gn = g - Math.max(r, b);
    const a = gn <= SOLID ? 255 : gn >= CLEAR ? 0 : Math.round(((CLEAR - gn) * 255) / (CLEAR - SOLID));
    if (a < 255 && gn > 0) g = Math.max(r, b); // despill the soft edge only: solid leaves keep their green
    out[p * 4] = r;
    out[p * 4 + 1] = g;
    out[p * 4 + 2] = b;
    out[p * 4 + 3] = a;
  }
  assert.equal(out[3], 0, `${name}: pixel (0,0) is not clear`);
  return { data: out, w, h };
}

const alphaAt = ({ data, w }, x, y) => data[(y * w + x) * 4 + 3];
const image = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } });

function bbox({ data, w, h }, floor = 24) {
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] <= floor) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  assert(x1 >= 0, "empty piece");
  return { x0, y0, x1: x1 + 1, y1: y1 + 1 };
}

const made = [];
async function save(img, name, opts) {
  const info = await img.webp({ alphaQuality: 90, effort: 6, ...opts }).toFile(`${OUT}/${name}.webp`);
  made.push({ name, w: info.width, h: info.height, size: info.size });
}

/** Trimmed to its content with 6px of air, longest side at most `max`. */
async function piece(name, max, opts = { quality: 74, alphaQuality: 80 }) {
  const art = await key(name);
  const b = bbox(art);
  const left = Math.max(b.x0 - 6, 0);
  const top = Math.max(b.y0 - 6, 0);
  const width = Math.min(b.x1 + 6, art.w) - left;
  const height = Math.min(b.y1 + 6, art.h) - top;
  const s = Math.min(1, max / Math.max(width, height));
  const cut = await image(art).extract({ left, top, width, height }).png().toBuffer();
  await save(sharp(cut).resize(Math.round(width * s), Math.round(height * s)), name, opts);
}

async function ring(name, cutAt) {
  const art = await key(name);
  assert.equal(alphaAt(art, CENTRE.x, CENTRE.y), 0, `${name}: the centre is not clear`);
  if (cutAt) {
    for (let y = 0; y < art.h; y++) {
      for (let x = 0; x < art.w; x++) {
        const d = Math.hypot(x - CENTRE.x, y - CENTRE.y);
        if (d <= cutAt - 1.5) continue;
        const i = (y * art.w + x) * 4 + 3;
        art.data[i] = Math.round(art.data[i] * Math.max(0, (cutAt + 1.5 - d) / 3));
      }
    }
  }
  const box = { left: CENTRE.x - RING_SIDE / 2, top: CENTRE.y - RING_SIDE / 2, width: RING_SIDE, height: RING_SIDE };
  const cut = await image(art).extract(box).png().toBuffer();
  await save(sharp(cut).resize(960, 960), name, { quality: 74, alphaQuality: 80 });
}

await ring("mandala-ring", MANDALA_R);
await ring("flame-ring");

// The Buddha stays on a centred square, so it sits in the ring's hole by its canvas centre.
{
  const art = await key("buddha");
  const b = bbox(art);
  const cx = art.w / 2;
  const cy = art.h / 2;
  const half = Math.ceil(Math.max(cx - b.x0, b.x1 - cx, cy - b.y0, b.y1 - cy)) + 6;
  const side = Math.min(half * 2, art.w, art.h);
  const cut = await image(art)
    .extract({ left: Math.round(cx - side / 2), top: Math.round(cy - side / 2), width: side, height: side })
    .png()
    .toBuffer();
  await save(sharp(cut).resize(Math.min(768, side)), "buddha", { quality: 80, alphaQuality: 85 });
}

await piece("cloud-blue", 560);
await piece("cloud-red", 560);
for (const n of ["endless-knot", "conch", "vase", "lotus", "parasol", "fish-pair"]) await piece(n, 360);
await piece("corner", 240);
await piece("lotus-divider", 640);
await piece("rod", 1220, { quality: 80 });

// The painted ground of the top panel is one picture, not a tile.
await save(sharp(`${RAW}/sky-blue.jpg`).resize(756), "sky-blue", { quality: 44 });

// Pattern tiles. Mirroring (the tile and its flips on a 2x canvas) makes the wrap exact.
async function tile(name, { mirror, quality = 64, size = 384 }) {
  let src = await sharp(`${RAW}/${name}.jpg`).removeAlpha().png().toBuffer();
  if (mirror) {
    const { width: w, height: h } = await sharp(src).metadata();
    const flipX = await sharp(src).flop().toBuffer();
    const flipY = await sharp(src).flip().toBuffer();
    const both = await sharp(src).flip().flop().toBuffer();
    src = await sharp({ create: { width: w * 2, height: h * 2, channels: 3, background: "#000" } })
      .composite([
        { input: src, left: 0, top: 0 },
        { input: flipX, left: w, top: 0 },
        { input: flipY, left: 0, top: h },
        { input: both, left: w, top: h },
      ])
      .png()
      .toBuffer();
  }
  await save(sharp(src).resize(size, size), name, { quality });
}
// None of the three shows a seam in the 2x2 check (tile-check.png), so none is mirrored: sharper and smaller.
const MIRROR = { "brocade-blue": false, "border-red": false, "ivory-paper": false };
for (const [name, mirror] of Object.entries(MIRROR)) await tile(name, { mirror });

for (const m of made) console.log(m.name.padEnd(14), `${m.w}x${m.h}`.padEnd(10), `${(statSync(`${OUT}/${m.name}.webp`).size / 1024).toFixed(1)} KB`);

// ---- report sheets
const report = process.argv[2];
if (report) {
  mkdirSync(report, { recursive: true });
  const pieces = made.filter((m) => !["sky-blue", ...Object.keys(MIRROR)].includes(m.name));
  const cell = 260;
  const cols = 4;
  const rows = Math.ceil(pieces.length / cols);
  const half = async (bg) => {
    const comps = [];
    for (let i = 0; i < pieces.length; i++) {
      const input = await sharp(`${OUT}/${pieces[i].name}.webp`).resize(240, 240, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      comps.push({ input, left: (i % cols) * cell + 10, top: Math.floor(i / cols) * cell + 10 });
    }
    return sharp({ create: { width: cols * cell, height: rows * cell, channels: 3, background: bg } }).composite(comps).png().toBuffer();
  };
  await sharp({ create: { width: cols * cell * 2 + 20, height: rows * cell, channels: 3, background: "#ffffff" } })
    .composite([
      { input: await half("#1F3C88"), left: 0, top: 0 },
      { input: await half("#F6EEDC"), left: cols * cell + 20, top: 0 },
    ])
    .png()
    .toFile(`${report}/art-contact-sheet.png`);

  // Each tile 2x2 at the size the CSS draws it on a 640px card.
  const css = { "brocade-blue": 27, "border-red": 20, "ivory-paper": 40 };
  const comps = [];
  let x = 0;
  for (const [name, cqw] of Object.entries(css)) {
    const px = Math.round(6.4 * cqw * (MIRROR[name] ? 2 : 1));
    const one = await sharp(`${OUT}/${name}.webp`).resize(px, px).png().toBuffer();
    for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) comps.push({ input: one, left: x + i * px, top: j * px });
    x += px * 2 + 20;
  }
  await sharp({ create: { width: x, height: 2 * Math.round(6.4 * 40), channels: 3, background: "#ffffff" } }).composite(comps).png().toFile(`${report}/tile-check.png`);
}
