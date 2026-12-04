#!/usr/bin/env node
/**
 * Proposes the three colours of a video from a reference picture.
 *
 *   npm run colores -- references/lata-verano.jpg
 *
 * Prints `colorPrincipal`, `colorSecundario` and `fondo` ready to paste in the
 * header of a script, and saves a swatch sheet in out/colores/ to LOOK at:
 * the picture next to the three colours picked and the rest of its palette.
 *
 * How it chooses
 *   fondo            the colour that fills the edges of the picture
 *   colorPrincipal   the most vivid colour that stands out against it
 *   colorSecundario  the colour most different from both
 *
 * It is a starting point: the person who commissions the video has the last
 * word, and the format's defaults fill whatever is left out.
 */
import path from "node:path";
import { positional, root } from "./lib/cli.mjs";
import { createCanvas, probe, readPixels, writePng } from "./lib/pixels.mjs";

const [source] = positional();
if (!source) {
  console.error("Uso: npm run colores -- references/<imagen>");
  process.exit(1);
}

// --- Pixels, small -------------------------------------------------------------
const own = probe(source);
const scale = 160 / Math.max(own.width, own.height);
const width = Math.max(8, Math.round(own.width * scale));
const height = Math.max(8, Math.round(own.height * scale));
const image = readPixels(source, { width, height, flags: "area" });

// --- OKLab: distances there match what the eye calls "a different colour" ------
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toOklab = (r, g, b) => {
  const lr = toLinear(r / 255);
  const lg = toLinear(g / 255);
  const lb = toLinear(b / 255);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const hex = ([r, g, b]) =>
  `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const luminance = ([r, g, b]) =>
  0.2126 * toLinear(r / 255) + 0.7152 * toLinear(g / 255) + 0.0722 * toLinear(b / 255);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

const pixels = [];
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 3;
    const rgb = [image.data[i], image.data[i + 1], image.data[i + 2]];
    const edge = Math.min(x, y, width - 1 - x, height - 1 - y) < Math.max(2, width * 0.08);
    pixels.push({ rgb, lab: toOklab(...rgb), edge });
  }
}

// --- k-means, deterministic (no random start: same picture, same answer) ----------
const K = 8;
// Start from colours as far apart as possible, so a small accent (a logo, a
// label) gets its own group instead of dissolving into its neighbours.
const mean = [0, 1, 2].map((axis) => pixels.reduce((sum, p) => sum + p.lab[axis], 0) / pixels.length);
let centres = [mean];
while (centres.length < K) {
  let farthest = pixels[0];
  let reach = -1;
  for (const pixel of pixels) {
    const nearest = Math.min(...centres.map((centre) => distance(pixel.lab, centre)));
    if (nearest > reach) {
      reach = nearest;
      farthest = pixel;
    }
  }
  centres.push(farthest.lab);
}
let groups = [];
for (let pass = 0; pass < 16; pass++) {
  groups = centres.map(() => []);
  for (const pixel of pixels) {
    let best = 0;
    for (let c = 1; c < K; c++) {
      if (distance(pixel.lab, centres[c]) < distance(pixel.lab, centres[best])) best = c;
    }
    groups[best].push(pixel);
  }
  centres = groups.map((group, c) =>
    group.length === 0
      ? centres[c]
      : [0, 1, 2].map((axis) => group.reduce((sum, p) => sum + p.lab[axis], 0) / group.length),
  );
}

const edgeTotal = pixels.filter((pixel) => pixel.edge).length;
const clusters = groups
  .filter((group) => group.length > 0)
  .map((group) => {
    const rgb = [0, 1, 2].map((axis) => group.reduce((sum, p) => sum + p.rgb[axis], 0) / group.length);
    const lab = toOklab(...rgb);
    return {
      rgb,
      lab,
      hex: hex(rgb),
      share: group.length / pixels.length,
      edgeShare: group.filter((p) => p.edge).length / edgeTotal,
      chroma: Math.hypot(lab[1], lab[2]),
    };
  })
  // Two clusters the eye cannot tell apart count as one.
  .reduce((merged, cluster) => {
    const twin = merged.find((other) => distance(other.lab, cluster.lab) < 0.045);
    if (!twin) return [...merged, cluster];
    const total = twin.share + cluster.share;
    twin.rgb = twin.rgb.map((c, i) => (c * twin.share + cluster.rgb[i] * cluster.share) / total);
    twin.lab = toOklab(...twin.rgb);
    twin.hex = hex(twin.rgb);
    twin.chroma = Math.hypot(twin.lab[1], twin.lab[2]);
    twin.edgeShare += cluster.edgeShare;
    twin.share = total;
    return merged;
  }, [])
  .sort((a, b) => b.share - a.share);

// --- The three roles ---------------------------------------------------------------
const background = [...clusters].sort((a, b) => b.edgeShare - a.edgeShare)[0];
const others = clusters.filter((cluster) => cluster !== background);

const primary =
  [...others].sort(
    (a, b) =>
      b.chroma * Math.sqrt(b.share) * Math.min(1, contrast(b.rgb, background.rgb) / 3) -
      a.chroma * Math.sqrt(a.share) * Math.min(1, contrast(a.rgb, background.rgb) / 3),
  )[0] ?? background;

// Glows, shadows and soft edges are blends of the other two: they sit on the
// line between them. The secondary is the colour farthest from that line.
const offLine = (lab) => {
  const ab = [0, 1, 2].map((i) => primary.lab[i] - background.lab[i]);
  const ap = [0, 1, 2].map((i) => lab[i] - background.lab[i]);
  const length = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2 || 1;
  const t = Math.max(0, Math.min(1, (ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / length));
  return distance(lab, [0, 1, 2].map((i) => background.lab[i] + ab[i] * t));
};
const rest = others.filter((cluster) => cluster !== primary && offLine(cluster.lab) > 0.06);
const secondary =
  [...rest].sort(
    (a, b) => offLine(b.lab) * Math.sqrt(b.share) - offLine(a.lab) * Math.sqrt(a.share),
  )[0] ?? null;

// A picture with a single colour besides its background: a neutral that reads on it.
const secondaryHex =
  secondary?.hex ?? (luminance(background.rgb) < 0.2 ? "#d9d4cc" : "#2a2a2e");
const secondaryRgb = secondary?.rgb ?? (luminance(background.rgb) < 0.2 ? [217, 212, 204] : [42, 42, 46]);

// --- Swatch sheet --------------------------------------------------------------------
const zoom = 3;
const pad = 24;
const swatch = 150;
const sheetWidth = pad * 2 + Math.max(width * zoom, swatch * 3 + pad * 2);
const sheet = createCanvas(sheetWidth, pad * 4 + height * zoom + swatch + 80, [30, 30, 30]);
sheet.paste(image, { x: pad, y: pad, zoom });

const picked = [
  ["PRINCIPAL", primary.rgb, primary.hex],
  ["SECUNDARIO", secondaryRgb, secondaryHex],
  ["FONDO", background.rgb, background.hex],
];
let y = pad * 2 + height * zoom;
picked.forEach(([label, rgb, value], i) => {
  const x = pad + i * (swatch + pad);
  sheet.fill(x - 2, y - 2, swatch + 4, swatch + 4, [90, 90, 90]);
  sheet.fill(x, y, swatch, swatch, rgb);
  sheet.text(label, x, y + swatch + 10, { size: 2 });
  sheet.text(value, x, y + swatch + 30, { size: 2, color: [170, 170, 170] });
});
y += swatch + 60;
// The whole palette found, widths by how much of the picture each one fills.
let x = pad;
const barWidth = sheetWidth - pad * 2;
for (const cluster of clusters) {
  const w = Math.max(2, Math.round(cluster.share * barWidth));
  sheet.fill(x, y, w, 28, cluster.rgb);
  x += w;
}

const name = path.basename(source).replace(/\.[a-z0-9]+$/i, "");
const output = path.join(root, "out", "colores", `${name}.png`);
writePng(output, sheet);

// --- Report ----------------------------------------------------------------------------
console.log(`Colores de ${source}:\n`);
console.log(`colorPrincipal: "${primary.hex}"`);
console.log(`colorSecundario: "${secondaryHex}"`);
console.log(`fondo: "${background.hex}"`);
console.log(`\nContraste principal / fondo: ${contrast(primary.rgb, background.rgb).toFixed(1)} : 1`);
console.log("\nPaleta completa (parte de la imagen que ocupa cada color):");
for (const cluster of clusters) {
  console.log(`  ${cluster.hex}  ${String(Math.round(cluster.share * 100)).padStart(3)} %`);
}
console.log(`\nMuestra para mirar: ${path.relative(root, output)}`);
