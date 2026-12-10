// Builds public/og-cards/static/<template>.png and generic.png: the share images used while the Worker cannot draw
// one per couple (Cloudflare's free plan allows 10 ms of CPU a request; see src/lib/share-metadata.ts).
// Run from the repo root, after og-backgrounds.mjs: node scripts/og-static.mjs
//
// Each card is the template's background with "Wedding invitation" and the same in Nepali, placed and coloured as
// its src/templates/<id>/og.ts says. The text is set by sharp (Pango), which shapes Devanagari correctly; the
// next/og renderer does not. The Nepali fonts are fetched from google/fonts on first run and not committed.
import { existsSync, mkdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

const require = createRequire(import.meta.url);
const sharp = require(require.resolve("sharp", { paths: [require.resolve("next/package.json")] }));
const { build } = require("esbuild");
const { ImageResponse } = require("next/og");

const OUT = "public/og-cards/static";
const CACHE = join("node_modules", ".cache", "og-static");
const TITLE = "Wedding invitation";
const SUBTITLE = "विवाहको निम्तो";
mkdirSync(OUT, { recursive: true });
mkdirSync(CACHE, { recursive: true });

// The family name of each names font in public/og-cards/fonts.
const NAMES = {
  parisienne: "Parisienne",
  greatvibes: "Great Vibes",
  allura: "Allura",
  kaushanscript: "Kaushan Script",
  alexbrush: "Alex Brush",
  yatraone: "Yatra One",
  rozhaone: "Rozha One",
};
// The Devanagari face each template's page uses.
const NEPALI = {
  tiro: ["Tiro Devanagari Hindi", "tirodevanagarihindi/TiroDevanagariHindi-Regular.ttf"],
  kalam: ["Kalam", "kalam/Kalam-Regular.ttf"],
  noto: ["Noto Serif Devanagari", "notoserifdevanagari/NotoSerifDevanagari%5Bwdth%2Cwght%5D.ttf"],
  mukta: ["Mukta", "mukta/Mukta-Regular.ttf"],
  yatra: ["Yatra One", "yatraone/YatraOne-Regular.ttf"],
  rozha: ["Rozha One", "rozhaone/RozhaOne-Regular.ttf"],
};
const NEPALI_FOR = { mangal: "tiro", lokta: "tiro", chameli: "tiro", mithila: "kalam", paubha: "noto", gulab: "mukta", dabu: "yatra", sindoor: "rozha" };

async function nepaliFont(key) {
  const [family, path] = NEPALI[key];
  const file = resolve(CACHE, `${key}.ttf`);
  if (!existsSync(file)) {
    const res = await fetch(`https://github.com/google/fonts/raw/main/ofl/${path}`);
    if (!res.ok) throw new Error(`Font ${path}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return { family, file };
}

// The templates' own card styles, bundled from the TypeScript sources.
async function load(entry) {
  const outfile = resolve(CACHE, `${entry.replace(/\W+/g, "-")}.cjs`);
  await build({ entryPoints: [entry], bundle: true, platform: "node", format: "cjs", jsx: "automatic", external: ["react", "react-dom"], outfile, logLevel: "error" });
  return require(outfile);
}

// One line of text, as large as fits the room.
async function line(text, { family, file }, color, width, height) {
  const { data, info } = await sharp({ text: { text: `<span foreground="${color}">${text}</span>`, font: family, fontfile: file, width, height, rgba: true } })
    .png()
    .toBuffer({ resolveWithObject: true });
  return { input: data, width: info.width, height: info.height };
}

function report(file) {
  const bytes = statSync(file).size;
  console.log(`${file}  ${bytes} bytes`);
  if (bytes > 300_000) throw new Error(`${file} is over 300 KB`);
}

const { ogCards } = await load("src/templates/og/index.ts");
const GAP = 34;
for (const [id, card] of Object.entries(ogCards)) {
  const { box, names, date, font } = card.style;
  const nepali = await nepaliFont(NEPALI_FOR[id]);
  // Where the names font also has the Nepali, use that one full file for both lines: two files of one family clash.
  const title = nepali.family === NAMES[font] ? nepali : { family: NAMES[font], file: resolve(`public/og-cards/fonts/${font}.ttf`) };
  const room = Math.round(box.width * 0.92);
  const top = await line(TITLE, title, names, room, 140);
  const bottom = await line(SUBTITLE, nepali, date, Math.round(room * 0.8), 80);
  const y = box.top + Math.round((box.height - top.height - GAP - bottom.height) / 2);
  const centre = (part, at) => ({ input: part.input, left: box.left + Math.round((box.width - part.width) / 2), top: at });
  const file = `${OUT}/${id}.png`;
  await sharp(`public${card.background}`)
    .composite([centre(top, y), centre(bottom, y + top.height + GAP)])
    .removeAlpha()
    .png({ palette: true, colours: 192, dither: 0, compressionLevel: 9, effort: 10 })
    .toFile(file);
  report(file);
}

// The plain Nimto card, for a wedding that is missing or not published and for a template without a card.
const { genericCard } = await load("src/templates/og/generic.tsx");
const generic = Buffer.from(await new ImageResponse(genericCard(null), { width: 1200, height: 630 }).arrayBuffer());
writeFileSync(`${OUT}/generic.png`, generic);
report(`${OUT}/generic.png`);
rmSync(join(CACHE, "src-templates-og-index-ts.cjs"), { force: true });
