// Builds public/og-cards/<template>.png: the 1200x630 backgrounds of the share cards (art, frame and colours, no text).
// Run from the repo root: node scripts/og-backgrounds.mjs [template ...]
// The art is the templates' own: the pictures in public/templates, and for the free designs their SVG components.
//
// The share image the Worker sends is always a PNG, so its size is decided here: art stays at the edges, the middle
// where the text goes is one flat colour, and every background is reduced to a small palette without dithering.
import { mkdirSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const { build } = require("esbuild");
const React = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

const W = 1200;
const H = 630;
const OUT = "public/og-cards";
const TMP = join("node_modules", ".cache", "og-backgrounds");
mkdirSync(OUT, { recursive: true });
mkdirSync(TMP, { recursive: true });

const svg = (body, w = W, h = H) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`);
const rect = (x, y, w, h, fill, extra = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const frame = (inset, color, width) => rect(inset, inset, W - 2 * inset, H - 2 * inset, "none", `stroke="${color}" stroke-width="${width}"`);

// One picture from public/templates, sized (width or height) and optionally mirrored or flipped, ready to place.
async function art(path, { width, height, flop = false, flip = false, rotate, left, top }) {
  let img = sharp(`public/templates/${path}.webp`).resize({ width, height });
  if (rotate) img = sharp(await img.png().toBuffer()).rotate(rotate);
  if (flop) img = img.flop();
  if (flip) img = img.flip();
  return { input: await img.png().toBuffer(), left, top };
}

// A small picture repeated along a strip.
async function strip(path, { size, from, to, x, y, vertical = false }) {
  const tile = await sharp(`public/templates/${path}.webp`).resize(vertical ? { width: size } : { height: size }).png().toBuffer();
  const meta = await sharp(tile).metadata();
  const step = vertical ? meta.height : meta.width;
  const parts = [];
  for (let at = from; at < to; at += step) {
    const room = Math.min(step, to - at);
    const input = room === step ? tile : await sharp(tile).extract({ left: 0, top: 0, width: vertical ? meta.width : room, height: vertical ? room : meta.height }).png().toBuffer();
    parts.push({ input, left: vertical ? x : at, top: vertical ? at : y });
  }
  return parts;
}

// A repeating pattern over a box.
// soften: a little blur, which costs nothing to the eye on a busy weave and saves a lot of PNG.
async function pattern(path, { tile, left, top, width, height, soften }) {
  const input = await sharp(`public/templates/${path}.webp`).resize(tile).blur(soften).png().toBuffer();
  const filled = await sharp({ create: { width: width + tile, height: height + tile, channels: 4, background: "#0000" } })
    .composite([{ input, tile: true, top: 0, left: 0 }])
    .png()
    .toBuffer();
  return { input: await sharp(filled).extract({ left: 0, top: 0, width, height }).png().toBuffer(), left, top };
}

// The free designs draw their art as React SVG components: bundle the file and render it to markup.
async function component(file) {
  const outfile = join(TMP, `${file.replace(/\W+/g, "-")}.cjs`);
  await build({ entryPoints: [file], bundle: true, platform: "node", format: "cjs", jsx: "automatic", external: ["react", "react-dom"], outfile, logLevel: "error" });
  return require(pathToFileURL(outfile).pathname.replace(/^\/([A-Za-z]:)/, "$1").replace(/%20/g, " "));
}
// The <defs> inside a rendered *Defs component, to be pasted into our own SVG.
function defsOf(Component) {
  const markup = renderToStaticMarkup(React.createElement(Component));
  return markup.slice(markup.indexOf("<defs>"), markup.lastIndexOf("</defs>") + "</defs>".length);
}
const place = (id, x, y, { scale = 1, rotate = 0, flop = false } = {}) =>
  `<use href="#${id}" transform="translate(${x} ${y}) rotate(${rotate}) scale(${flop ? -scale : scale} ${scale})"/>`;

const cards = {
  async mangal() {
    const base = svg(
      `<defs><radialGradient id="g" cx="50%" cy="30%" r="75%"><stop offset="0" stop-color="#8c1424"/><stop offset="1" stop-color="#520813"/></radialGradient></defs>` +
        rect(0, 0, W, H, "url(#g)") + frame(14, "#e2b257", 4) + frame(24, "#a8752a", 2),
    );
    return [base, [
      await art("mangal/corner", { width: 150, left: 18, top: 18 }),
      await art("mangal/corner", { width: 150, flop: true, left: W - 168, top: 18 }),
      await art("mangal/corner", { width: 150, flip: true, left: 18, top: H - 168 }),
      await art("mangal/corner", { width: 150, flip: true, flop: true, left: W - 168, top: H - 168 }),
      await art("mangal/peacock", { height: 400, left: 48, top: 130 }),
      await art("mangal/peacock", { height: 400, flop: true, left: W - 48 - 222, top: 130 }),
      await art("mangal/bell", { height: 170, left: 292, top: 26 }),
      await art("mangal/bell", { height: 170, left: W - 292 - 60, top: 26 }),
      await art("mangal/ganesh", { height: 215, left: 524, top: 30 }),
    ]];
  },

  async lokta() {
    const base = svg(
      `<defs><radialGradient id="g" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#1d4433"/><stop offset="1" stop-color="#0f2a1f"/></radialGradient></defs>` +
        rect(0, 0, W, H, "url(#g)") + rect(0, 600, W, 30, "#4a2d1c") + rect(0, 600, W, 3, "#b8893c"),
    );
    const diyos = [];
    for (const x of [112, 190, 268, 868, 946, 1024]) diyos.push(await art("lokta/diyo", { width: 66, left: x, top: 548 }));
    return [base, [
      await art("lokta/pillar", { height: 630, left: 18, top: 0 }),
      await art("lokta/pillar", { height: 630, flop: true, left: W - 18 - 140, top: 0 }),
      await art("lokta/strand", { height: 400, left: 168, top: 0 }),
      await art("lokta/strand", { height: 400, left: W - 168 - 49, top: 0 }),
      await art("lokta/strand", { height: 270, left: 236, top: 0 }),
      await art("lokta/strand", { height: 270, left: W - 236 - 33, top: 0 }),
      await art("lokta/roof", { width: 440, left: 380, top: 0 }),
      ...diyos,
    ]];
  },

  async mithila() {
    const line = (inset, w) => frame(inset, "#1a1a1a", w);
    const base = svg(rect(0, 0, W, H, "#f7f1e3") + line(8, 3) + line(58, 3) + frame(66, "#c8102e", 3));
    const sunRays = await art("mithila/sun-rays", { width: 190, left: 505, top: 70 });
    const sunFace = await art("mithila/sun-face", { width: 140, left: 530, top: 95 });
    const peacock = async (flop) => {
      const out = [];
      for (const part of ["peacock-tail", "peacock-body"]) out.push(await art(`mithila/${part}`, { height: 270, flop, left: flop ? W - 78 - 189 : 78, top: 72 }));
      return out;
    };
    const corners = [];
    for (const [left, top] of [[9, 9], [W - 59, 9], [9, H - 59], [W - 59, H - 59]]) corners.push(await art("mithila/corner", { width: 50, left, top }));
    return [base, [
      ...(await strip("mithila/border-tile", { size: 48, from: 59, to: W - 59, y: 10 })),
      ...(await strip("mithila/border-tile", { size: 48, from: 59, to: W - 59, y: H - 58 })),
      ...(await strip("mithila/border-tile-l", { size: 48, from: 59, to: H - 59, x: 10, vertical: true })),
      ...(await strip("mithila/border-tile-r", { size: 48, from: 59, to: H - 59, x: W - 58, vertical: true })),
      ...corners,
      sunRays,
      sunFace,
      ...(await peacock(false)),
      ...(await peacock(true)),
      await art("mithila/lotus", { width: 205, left: 76, top: 390 }),
      await art("mithila/lotus", { width: 205, flop: true, left: W - 76 - 205, top: 390 }),
    ]];
  },

  async paubha() {
    const PANEL = { x: 250, w: 700 };
    const base = svg(rect(0, 0, W, H, "#1f3c88"));
    const brocade = [
      await pattern("paubha/brocade-blue", { tile: 190, left: 0, top: 0, width: PANEL.x, height: H, soften: 1.6 }),
      await pattern("paubha/brocade-blue", { tile: 190, left: PANEL.x + PANEL.w, top: 0, width: PANEL.x, height: H, soften: 1.6 }),
    ];
    const panel = {
      input: svg(
        rect(PANEL.x, 0, PANEL.w, H, "#b8322a") + rect(PANEL.x + 14, 0, 4, H, "#d4a43a") + rect(PANEL.x + PANEL.w - 18, 0, 4, H, "#d4a43a") +
          rect(PANEL.x + 28, 14, PANEL.w - 56, H - 28, "#f6eedc", 'stroke="#d4a43a" stroke-width="4"') +
          `<circle cx="600" cy="138" r="132" fill="#1f3c88"/>`,
      ),
      left: 0,
      top: 0,
    };
    return [base, [
      ...brocade,
      panel,
      await art("paubha/mandala-ring", { width: 270, left: 465, top: 3 }),
      await art("paubha/buddha", { width: 196, left: 502, top: 40 }),
      await art("paubha/cloud-blue", { width: 200, left: 25, top: 36 }),
      await art("paubha/cloud-red", { width: 200, left: W - 225, top: 30 }),
      await art("paubha/parasol", { height: 200, left: 38, top: 190 }),
      await art("paubha/conch", { height: 200, left: W - 222, top: 190 }),
      await art("paubha/vase", { height: 190, left: 80, top: 420 }),
      await art("paubha/fish-pair", { width: 190, left: W - 220, top: 425 }),
    ]];
  },

  async chameli() {
    const { ChameliDefs } = await component("src/templates/chameli/ChameliArt.tsx");
    const base = svg(
      defsOf(ChameliDefs) +
        rect(0, 0, W, H, "#0a4a2b") + rect(28, 28, W - 56, H - 56, "#ffffff") + frame(44, "#b8892c", 3) +
        place("ch-spray", 26, 26, { scale: 0.9 }) +
        `<g transform="translate(${W - 26} ${H - 26}) rotate(180) scale(0.9)"><use href="#ch-spray"/></g>` +
        `<g transform="translate(${W - 140} 54) scale(1.5)"><use href="#ch-sprig"/></g>` +
        `<g transform="translate(140 ${H - 54}) rotate(180) scale(1.5)"><use href="#ch-sprig"/></g>` +
        `<path d="M470 150H574M626 150H730" stroke="#b8892c" stroke-width="2"/><use href="#ch-heart-mark" transform="translate(600 150) scale(3)"/>`,
    );
    return [base, []];
  },

  async gulab() {
    const { GulabDefs } = await component("src/templates/gulab/Art.tsx");
    // The template's scalloped double arch, reduced to a landscape card: same curves, drawn for 1200x630.
    const arch = (d, fill, width) => `<path d="${d}" fill="${fill}" stroke="#c9a14a" stroke-width="${width}"/>`;
    const outer = "M230 600V170C230 140 262 136 282 122C306 106 308 78 346 66C390 52 470 54 530 46C560 42 580 40 600 26C620 40 640 42 670 46C730 54 810 52 854 66C892 78 894 106 918 122C938 136 970 140 970 170V600Z";
    const inner = "M244 586V178C244 154 272 148 292 134C318 116 320 90 352 80C394 66 474 68 532 60C564 56 584 52 600 42C616 52 636 56 668 60C726 68 806 66 848 80C880 90 882 116 908 134C928 148 956 154 956 178V586Z";
    const base = svg(
      defsOf(GulabDefs) +
        `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a1233"/><stop offset="1" stop-color="#b3122e"/></linearGradient></defs>` +
        rect(0, 0, W, H, "url(#bg)") +
        place("gl-ribbon", 0, 0, { scale: 1.15 }) +
        `<g transform="translate(${W} ${H}) rotate(180) scale(1.15)"><use href="#gl-ribbon"/></g>` +
        arch(outer, "#ffffff", 5) + arch(inner, "none", 2) +
        // The corner spray is drawn for a top-right corner; mirrored and turned for the others.
        `<g transform="translate(${W - 300} -6) scale(1.12)"><use href="#gl-spray"/></g>` +
        `<g transform="translate(300 ${H + 6}) rotate(180) scale(1.12)"><use href="#gl-spray"/></g>` +
        place("gl-crest", 480, 62, { scale: 1.2 }),
    );
    return [base, []];
  },

  async dabu() {
    const GOLD = "#d4a43a";
    const WOOD = "#4a2c1d";
    // The carved window (ankhijhyal) from the template, in a narrow form for the two sides.
    const lattice = (x, y, w, h) => {
      let d = "";
      for (let a = 0; a <= w + h; a += 26) {
        d += `M${x + Math.min(a, w)} ${y + Math.max(0, a - w)}L${x + Math.max(0, a - h)} ${y + Math.min(a, h)}`;
        d += `M${x + w - Math.min(a, w)} ${y + Math.max(0, a - w)}L${x + w - Math.max(0, a - h)} ${y + Math.min(a, h)}`;
      }
      return `<path d="${d}" stroke="${GOLD}" stroke-width="3" fill="none"/>`;
    };
    const window = (x) =>
      `<path d="M${x + 18} 190A82 60 0 0 1 ${x + 182} 190Z" fill="${WOOD}"/><path d="M${x + 36} 190A64 42 0 0 1 ${x + 164} 190Z" fill="#9c3d25" stroke="${GOLD}" stroke-width="3"/>` +
      `<path d="M${x + 100} 190V150M${x + 100} 190L${x + 64} 160M${x + 100} 190L${x + 136} 160" stroke="${GOLD}" stroke-width="3"/>` +
      rect(x, 190, 200, 24, WOOD) + rect(x + 14, 214, 172, 292, WOOD) + rect(x + 34, 234, 132, 252, "#2c1810") + lattice(x + 34, 234, 132, 252) +
      rect(x + 34, 234, 132, 252, "none", `stroke="${GOLD}" stroke-width="3"`) + rect(x, 506, 200, 20, WOOD) +
      Array.from({ length: 7 }, (_, i) => rect(x + 18 + i * 25, 526, 14, 12, WOOD)).join("");
    const bricks = Array.from({ length: 22 }, (_, i) => rect(i * 56 + 2, 4, 52, 18, "#9c3d25") + rect(i * 56 - 26, 26, 52, 18, "#9c3d25")).join("");
    const base = svg(
      `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f2815"/><stop offset="1" stop-color="#8a3520"/></linearGradient></defs>` +
        rect(0, 0, W, H, "url(#g)") + rect(0, 0, W, 48, WOOD) + bricks + rect(0, 48, W, 8, GOLD) +
        rect(270, 84, 660, 518, "none", `stroke="${GOLD}" stroke-width="3"`) +
        window(42) + window(W - 242) +
        `<path d="M470 150H574M626 150H730" stroke="${GOLD}" stroke-width="2"/><path d="M600 136l14 14-14 14-14-14z" fill="${GOLD}"/>`,
    );
    return [base, []];
  },

  async sindoor() {
    const garland = (y) =>
      Array.from({ length: 21 }, (_, i) => {
        const x = i * 60;
        return `<path d="M${x - 30} ${y - 18}Q${x} ${y + 4} ${x + 30} ${y - 18}" fill="none" stroke="#c8a24a" stroke-width="3"/><circle cx="${x}" cy="${y}" r="23" fill="#f2a007"/><circle cx="${x}" cy="${y}" r="9" fill="#c46a00"/>`;
      }).join("");
    const base = svg(
      rect(0, 0, W, H, "#b3122e") + garland(34) + frame(0, "#c8a24a", 0) + rect(40, 96, W - 80, H - 130, "none", 'stroke="#c8a24a" stroke-width="3"') +
        rect(52, 108, W - 104, H - 154, "none", 'stroke="#c8a24a" stroke-width="1"'),
    );
    return [base, []];
  },
};

// The Paubha brocade needs a smaller palette than the rest to keep its card near 300 KB.
const COLOURS = { paubha: 64 };

const only = process.argv.slice(2);
for (const [id, make] of Object.entries(cards)) {
  if (only.length && !only.includes(id)) continue;
  const [base, layers] = await make();
  const flat = await sharp(base).resize(W, H).composite(layers).removeAlpha().png().toBuffer();
  const file = `${OUT}/${id}.png`;
  // median(3) takes the fine grain out of the paintings, which is invisible at preview size and costly in PNG.
  await sharp(flat).median(3).png({ palette: true, colours: COLOURS[id] ?? 128, dither: 0, compressionLevel: 9, effort: 10 }).toFile(file);
  console.log(`${file}  ${(statSync(file).size / 1024).toFixed(0)} KB`);
}
rmSync(TMP, { recursive: true, force: true });
