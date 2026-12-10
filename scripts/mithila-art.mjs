// Builds public/templates/mithila/*.webp from the raw Gemini art (painted on pure white) in design/mithila/raw/.
// Run from the repo root: node scripts/mithila-art.mjs [contact-sheet.png]
// The raw files are only read. design/ is not in git, so copy it into the checkout first.
//
//  * white is removed by colour-to-alpha against white, so each piece sits on the paper as ink would;
//  * "-ink" layers keep only the black drawing, on the same canvas as the colour piece (the opening paints them first);
//  * the sun is cut into a ring of rays and a face, the peacock into tail and body, for the intro;
//  * the flower and brush-stroke sheets are cut into numbered sprites.
import assert from "node:assert/strict";
import { mkdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const RAW = "design/mithila/raw";
const OUT = "public/templates/mithila";
mkdirSync(OUT, { recursive: true });

const made = [];
// The drawing layers are flat black: all their detail is in the alpha.
const INK = { quality: 30, alphaQuality: 45 };

async function load(file) {
  const { data, info } = await sharp(`${RAW}/${file}`).removeAlpha().toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
}

// alpha = 1 - min(r,g,b)/255, colour un-premultiplied from white. JPEG grain (min >= 248) becomes fully clear.
function unwhite({ data, w, h }) {
  const out = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const min = Math.min(data[p * 3], data[p * 3 + 1], data[p * 3 + 2]);
    if (min >= 248) continue;
    const a = 1 - min / 255;
    for (let c = 0; c < 3; c++) out[p * 4 + c] = Math.max(0, Math.min(255, Math.round((data[p * 3 + c] - 255 * (1 - a)) / a)));
    out[p * 4 + 3] = Math.round(a * 255);
  }
  return { data: out, w, h };
}

// The drawing only: near-black and unsaturated (so indigo and dark leaf green stay out), as #1A1A1A.
function inkOf({ data, w, h }) {
  const out = Buffer.alloc(w * h * 4);
  for (let p = 0; p < w * h; p++) {
    const r = data[p * 3];
    const g = data[p * 3 + 1];
    const b = data[p * 3 + 2];
    const max = Math.max(r, g, b);
    if (max >= 95) continue;
    const sat = max ? (max - Math.min(r, g, b)) / max : 0;
    if (sat >= 0.35 && max >= 40) continue; // under 40 the saturation of a black pixel is only noise
    out.set([26, 26, 26, Math.round(Math.min(1, (95 - max) / 50) * 255)], p * 4);
  }
  return { data: out, w, h };
}

function bbox({ data, w, h }, floor = 0.06 * 255) {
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
  return { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };
}

const image = ({ data, w, h }) => sharp(data, { raw: { width: w, height: h, channels: 4 } });

function sized(box, max) {
  const s = Math.min(1, max / Math.max(box.width, box.height));
  return { width: Math.round(box.width * s), height: Math.round(box.height * s) };
}

/** One crop, one size: every layer of a piece goes through here, so they line up exactly. */
async function save(layer, name, box, size, { quality = 64, rotate = 0, alphaQuality = 70 } = {}) {
  let png = await image(layer).extract(box).resize(size.width, size.height, { fit: "fill" }).png().toBuffer();
  if (rotate) png = await sharp(png).rotate(rotate).png().toBuffer();
  const info = await sharp(png).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toFile(`${OUT}/${name}.webp`);
  made.push({ name, width: info.width, height: info.height });
  return info;
}

/** A colour piece, trimmed; with `ink`, its drawing layer too. */
async function piece(file, name, max, { ink = false, quality, rgbCrop } = {}) {
  const raw = await load(file);
  if (rgbCrop) {
    const { data } = await sharp(raw.data, { raw: { width: raw.w, height: raw.h, channels: 3 } }).extract(rgbCrop).raw().toBuffer({ resolveWithObject: true });
    Object.assign(raw, { data, w: rgbCrop.width, h: rgbCrop.height });
  }
  const colour = unwhite(raw);
  const box = bbox(colour);
  const size = sized(box, max);
  const a = await save(colour, name, box, size, { quality });
  if (ink) {
    const b = await save(inkOf(raw), `${name}-ink`, box, size, INK);
    assert.deepEqual([b.width, b.height], [a.width, a.height], `${name}: ink layer must match`);
  }
  return { raw, colour, box, size };
}

// ---- single pieces
await piece("arch-frame.png.jpeg", "arch-frame", 600, { ink: true, quality: 62 });
await piece("lotus.png.jpeg", "lotus", 280, { ink: true });
await piece("lotus-leaf.png.jpeg", "lotus-leaf", 220);
await piece("fish-pair.png2.jpeg", "fish-pair", 280, { ink: true }); // the raw one (heads left) goes right of the arch
await piece("bird.jpeg", "bird", 150);
await piece("border-fish.png.jpeg", "border-fish", 150);
await piece("brush.jpeg", "brush", 480);
await piece("vine.jpeg", "vine", 900);
await piece("event-motif.png.jpeg", "event-motif", 200);
await piece("doli.png.jpeg", "doli", 640);
await piece("musicians.png.jpeg", "musicians", 440);
await piece("bamboo-kalash.png.jpeg", "bamboo-kalash", 460);

// The border's repeat: one lotus on a curling vine, as a tile that joins itself. Upright for the top and bottom,
// turned to point inwards for the two sides.
{
  const colour = unwhite(await load("border-lotus.png.jpeg"));
  const lotus = await image(colour).extract(bbox(colour)).resize({ height: 86 }).png().toBuffer();
  const { width } = await sharp(lotus).metadata();
  const leaf = (x, y, turn) => `<path transform="translate(${x} ${y}) rotate(${turn})" d="M0 0C6-10 18-10 24 0C18 10 6 10 0 0Z" fill="#2E7D32" stroke="#1A1A1A" stroke-width="2"/>`;
  const vine = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="92" fill="none" stroke="#1A1A1A" stroke-width="2.4">
    <path d="M0 46C22 14 42 14 62 46S100 80 118 46S158 14 180 46"/>
    <path d="M0 55C22 23 40 23 58 52M122 52C140 23 158 23 180 55" stroke-width="1.4"/>
    <path d="M38 52c10 2 12 18 2 20s-14-10-6-12M142 52c-10 2-12 18-2 20s14-10 6-12"/>
    ${leaf(10, 24, -35)}${leaf(150, 12, 35)}
    <g fill="#C8102E" stroke="none"><circle cx="30" cy="12" r="4"/><circle cx="150" cy="80" r="4"/><circle cx="8" cy="72" r="3"/><circle cx="172" cy="72" r="3"/></g>
  </svg>`;
  const tile = await sharp(Buffer.from(vine))
    .composite([{ input: lotus, left: Math.round(90 - width / 2), top: 3 }])
    .raw()
    .toBuffer();
  const layer = { data: tile, w: 180, h: 92 };
  const all = { left: 0, top: 0, width: 180, height: 92 };
  const size = { width: 180, height: 92 };
  await save(layer, "border-tile", all, size);
  await save(layer, "border-tile-l", all, size, { rotate: 90 });
  await save(layer, "border-tile-r", all, size, { rotate: 270 });
}

// The corner: only the flower inside the art's own square. The square's lines are drawn by the border in code,
// from the same metrics, so they always meet.
await piece("orner.png.jpeg", "corner", 128, { ink: true, rgbCrop: { left: 359, top: 359, width: 300, height: 295 } });

// ---- the sun: a ring of rays that can turn, and the face that does not.
{
  const raw = await load("sun.png.jpeg");
  const colour = unwhite(raw);
  const box = bbox(colour);
  // Centre of the rays and the radius just inside them (the face's cream ring and its outline).
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  const R = 258;
  const side = Math.max(box.width, box.height); // a square centred on the face, so the ring turns about its middle
  const square = { left: Math.round(cx - side / 2), top: Math.round(cy - side / 2), width: side, height: side };
  const cut = (inside) => {
    const data = Buffer.from(colour.data);
    for (let y = 0; y < colour.h; y++) {
      for (let x = 0; x < colour.w; x++) {
        const d = Math.hypot(x - cx, y - cy);
        const f = Math.max(0, Math.min(1, R - d + 0.5)); // 1 inside the disc, 0 outside
        data[(y * colour.w + x) * 4 + 3] *= inside ? f : 1 - f;
      }
    }
    return { data, w: colour.w, h: colour.h };
  };
  const size = sized(square, 400);
  await save(cut(false), "sun-rays", square, size);
  await save(cut(true), "sun-face", square, size);
  await save(inkOf(raw), "sun-ink", square, size, INK);
}

// ---- the peacock: tail and body on one canvas, split along a hand-drawn outline of the body, wing and branch.
{
  const raw = await load("peacock.png.jpeg");
  const colour = unwhite(raw);
  const box = bbox(colour);
  const BODY = [
    [615, 196], [900, 196], [900, 860], [640, 860], [600, 770], [575, 735], [505, 722], [497, 688], [560, 655],
    [556, 598], [505, 592], [452, 565], [420, 545], [428, 510], [455, 498], [425, 440], [420, 405], [440, 372],
    [470, 355], [505, 357], [535, 385], [545, 425], [575, 420], [615, 428], [628, 380], [618, 300], [622, 265], [660, 250], [630, 232],
  ];
  const mask = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${raw.w}" height="${raw.h}"><polygon fill="#fff" points="${BODY.map((p) => p.join(",")).join(" ")}"/></svg>`),
  )
    .ensureAlpha()
    .extractChannel(3)
    .raw()
    .toBuffer();
  // Crumbs the outline leaves in the tail (crest beads, branch curls) go back to the body, so they never move.
  const seen = new Uint8Array(raw.w * raw.h);
  const inTail = (p) => mask[p] < 128 && colour.data[p * 4 + 3] > 15;
  for (let i = 0; i < raw.w * raw.h; i++) {
    if (seen[i] || !inTail(i)) continue;
    const part = [i];
    seen[i] = 1;
    for (let k = 0; k < part.length; k++) {
      for (const j of [part[k] - 1, part[k] + 1, part[k] - raw.w, part[k] + raw.w]) {
        if (j < 0 || j >= raw.w * raw.h || seen[j] || !inTail(j)) continue;
        seen[j] = 1;
        part.push(j);
      }
    }
    if (part.length < 4000) for (const p of part) mask[p] = 255;
  }
  const cut = (body) => {
    const data = Buffer.from(colour.data);
    for (let p = 0; p < raw.w * raw.h; p++) data[p * 4 + 3] = Math.round((data[p * 4 + 3] * (body ? mask[p] : 255 - mask[p])) / 255);
    return { data, w: raw.w, h: raw.h };
  };
  const size = sized(box, 420);
  await save(cut(false), "peacock-tail", box, size, { quality: 58 });
  await save(cut(true), "peacock-body", box, size);
  await save(inkOf(raw), "peacock-ink", box, size, INK);
}

// ---- sheets: every loose flower and every brush stroke becomes its own numbered sprite.
async function sprites(file, prefix, max, { cell, minCells }) {
  const colour = unwhite(await load(file));
  const { data, w, h } = colour;
  // Label on a coarse grid grown by one cell, so the dots and curls of one flower stay together.
  const gw = Math.ceil(w / cell);
  const gh = Math.ceil(h / cell);
  const on = new Uint8Array(gw * gh);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 40) on[Math.floor(y / cell) * gw + Math.floor(x / cell)] = 1;
  const label = new Int32Array(gw * gh);
  const found = [];
  for (let i = 0; i < gw * gh; i++) {
    if (!on[i] || label[i]) continue;
    const id = found.length + 1;
    const stack = [i];
    label[i] = id;
    let n = 0;
    let sx = 0;
    let sy = 0;
    while (stack.length) {
      const j = stack.pop();
      const x = j % gw;
      const y = Math.floor(j / gw);
      n++;
      sx += x;
      sy += y;
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          const k = ny * gw + nx;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh || !on[k] || label[k]) continue;
          label[k] = id;
          stack.push(k);
        }
      }
    }
    found.push({ id, n, x: sx / n, y: sy / n });
  }
  const keep = found.filter((f) => f.n >= minCells).sort((a, b) => a.x - b.x || a.y - b.y);
  let k = 0;
  for (const f of keep) {
    const own = Buffer.alloc(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (label[Math.floor(y / cell) * gw + Math.floor(x / cell)] !== f.id) continue;
        data.copy(own, (y * w + x) * 4, (y * w + x) * 4, (y * w + x) * 4 + 4);
      }
    }
    const layer = { data: own, w, h };
    const box = bbox(layer);
    await save(layer, `${prefix}-${++k}`, box, sized(box, max));
  }
  return k;
}
const flowers = await sprites("flowers.jpeg", "flower", 72, { cell: 6, minCells: 6 });
const strokes = await sprites("strokes.png.jpeg", "stroke", 260, { cell: 10, minCells: 20 });

// ---- report
let total = 0;
for (const m of made) {
  const bytes = statSync(`${OUT}/${m.name}.webp`).size;
  total += bytes;
  console.log(m.name.padEnd(18), `${m.width}x${m.height}`.padEnd(10), (bytes / 1024).toFixed(1), "KB");
}
console.log(`${flowers} flowers, ${strokes} strokes, ${made.length} files, ${(total / 1024).toFixed(0)} KB in all`);

// ---- contact sheet, on the paper colour
const sheetPath = process.argv[2];
if (sheetPath) {
  const COLS = 6;
  const CELL = 260;
  const rows = Math.ceil(made.length / COLS);
  const layers = [];
  for (const [i, m] of made.entries()) {
    const left = (i % COLS) * CELL;
    const top = Math.floor(i / COLS) * CELL;
    const thumb = await sharp(`${OUT}/${m.name}.webp`).resize(CELL - 16, CELL - 40, { fit: "inside", withoutEnlargement: true }).png().toBuffer();
    layers.push({ input: thumb, left: left + 8, top: top + 30 });
    layers.push({
      input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}"><rect width="${CELL}" height="${CELL}" fill="none" stroke="#bbb"/><text x="8" y="18" font-family="sans-serif" font-size="13">${m.name} ${m.width}x${m.height}</text></svg>`),
      left,
      top,
    });
  }
  await sharp({ create: { width: COLS * CELL, height: rows * CELL, channels: 3, background: "#F7F1E3" } })
    .composite(layers)
    .png()
    .toFile(sheetPath);
}
