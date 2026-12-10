// How big to draw the couple's names. The share-image renderer cannot shrink text to fit, so the lines and the
// size are worked out here from the names font's own advance widths.
export const NAME_LINE_HEIGHT = 1.15;
const MAX_SIZE = 124;
// Below this a single "A & B" line is smaller than it needs to be: the names go on two lines instead.
const ONE_LINE_MIN = 84;
// Kept free at the sides: script swashes reach past their advance width.
const SAFE = 0.94;

export type NameLayout = { lines: string[]; size: number };

// widths: thousandths of an em for ASCII 32..126. An accented letter counts as its base letter.
export function textWidth(text: string, widths: readonly number[], size: number): number {
  let total = 0;
  for (const char of text) {
    const code = char.normalize("NFD").charCodeAt(0);
    total += widths[code - 32] ?? 800;
  }
  return (total * size) / 1000;
}

// Greedy word wrap; a word wider than the line is cut between letters.
function wrap(text: string, widths: readonly number[], size: number, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const joined = line ? `${line} ${word}` : word;
    if (textWidth(joined, widths, size) <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const char of word) {
      if (line && textWidth(line + char, widths, size) > width) {
        lines.push(line);
        line = "";
      }
      line += char;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// The largest size at which the names fit the box: "A & B" on one line if that can stay large, else "A &" over "B",
// each wrapping further when a name is very long.
export function nameLayout(first: string, second: string, widths: readonly number[], box: { width: number; height: number }): NameLayout {
  const clean = (s: string) => s.replace(/\s+/g, " ").trim();
  const a = clean(first);
  const b = clean(second);
  const width = box.width * SAFE;
  const one = `${a} & ${b}`;
  for (let size = MAX_SIZE; ; size -= 2) {
    if (size >= ONE_LINE_MIN && size * NAME_LINE_HEIGHT <= box.height && textWidth(one, widths, size) <= width) {
      return { lines: [one], size };
    }
    const lines = [...wrap(`${a} &`, widths, size, width), ...wrap(b, widths, size, width)];
    if (lines.length * size * NAME_LINE_HEIGHT <= box.height || size <= 18) return { lines, size };
  }
}
