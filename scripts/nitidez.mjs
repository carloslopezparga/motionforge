#!/usr/bin/env node
/**
 * Sharpness check: the same frame before and after a change, side by side at
 * 100 %, so it can be LOOKED AT. No smoothing anywhere: every pixel of the
 * delivered picture is drawn as a square.
 *
 *   npm run nitidez -- <antes> <después>
 *   npm run nitidez -- out/nitidez/antes/mp4-f0150.png out/demo-instagram.mp4@150
 *   npm run nitidez -- antes.png despues.png --zonas=540,960,240,160;80,300,240,160
 *
 * A source is an image, or a video followed by `@<frame number>`.
 *
 * Both sides are compared at the DELIVERY size: if one is bigger (a 2160 px
 * still against a 1080 px one) it is reduced first with the same Lanczos
 * filter `npm run reel` uses, because that is what the audience gets.
 *
 * Options
 *   --zonas=x,y,w,h;…   areas to compare, in delivery pixels (default: the
 *                       three busiest areas of the frame, picked by contrast)
 *   --zoom=<n>          size of each pixel in the result (default 4)
 *   --nombre=<text>     file name of the result (default: from the sources)
 *
 * The result lands in out/nitidez/<nombre>.png: left = before, right = after.
 */
import path from "node:path";
import { positional, readFlag, root } from "./lib/cli.mjs";
import { createCanvas, probe, readPixels, writePng } from "./lib/pixels.mjs";

const [before, after] = positional();
if (!before || !after) {
  console.error("Uso: npm run nitidez -- <antes> <después> [--zonas=x,y,w,h;…] [--zoom=4]");
  process.exit(1);
}

const sizes = [probe(before), probe(after)];
const width = Math.min(sizes[0].width, sizes[1].width);
const height = Math.min(sizes[0].height, sizes[1].height);
if (Math.abs(sizes[0].width / sizes[0].height - sizes[1].width / sizes[1].height) > 0.01) {
  console.error("Las dos imágenes no tienen la misma proporción: no son el mismo fotograma.");
  process.exit(1);
}

const images = [before, after].map((source) => readPixels(source, { width, height }));

// --- Zones -------------------------------------------------------------------
const ZONE = { w: 240, h: 160 };

/** The busiest areas (edges, type) of a picture, far enough from each other. */
const busiest = (image, count) => {
  const luma = (x, y) => {
    const i = (y * image.width + x) * 3;
    return 0.2126 * image.data[i] + 0.7152 * image.data[i + 1] + 0.0722 * image.data[i + 2];
  };
  const tiles = [];
  for (let y = 0; y + ZONE.h <= image.height; y += ZONE.h / 2) {
    for (let x = 0; x + ZONE.w <= image.width; x += ZONE.w / 2) {
      let energy = 0;
      for (let j = y; j < y + ZONE.h - 1; j += 2) {
        for (let i = x; i < x + ZONE.w - 1; i += 2) {
          const here = luma(i, j);
          energy += Math.abs(here - luma(i + 1, j)) + Math.abs(here - luma(i, j + 1));
        }
      }
      tiles.push({ x, y, w: ZONE.w, h: ZONE.h, energy });
    }
  }
  tiles.sort((a, b) => b.energy - a.energy);
  const picked = [];
  for (const tile of tiles) {
    if (picked.every((other) => Math.hypot(tile.x - other.x, tile.y - other.y) > ZONE.w * 1.5)) {
      picked.push(tile);
    }
    if (picked.length === count) break;
  }
  return picked.sort((a, b) => a.y - b.y);
};

const requested = readFlag("zonas");
const zones =
  typeof requested === "string"
    ? requested.split(";").map((text) => {
        const [x, y, w = ZONE.w, h = ZONE.h] = text.split(",").map(Number);
        return {
          x: Math.max(0, Math.min(width - w, x)),
          y: Math.max(0, Math.min(height - h, y)),
          w,
          h,
        };
      })
    : busiest(images[1], 3);

// --- Sheet -------------------------------------------------------------------
const zoom = Number(readFlag("zoom")) || 4;
const gap = 12;
const header = 44;
const columnWidth = Math.max(...zones.map((zone) => zone.w)) * zoom;
const sheet = createCanvas(
  columnWidth * 2 + gap * 3,
  header + zones.reduce((sum, zone) => sum + zone.h * zoom + gap, 0),
  [38, 38, 38],
);
sheet.text("ANTES", gap, 12, { size: 3 });
sheet.text("DESPUES", columnWidth + gap * 2, 12, { size: 3 });
sheet.text(`${width}x${height} - 1 PIXEL = ${zoom}x${zoom}`, columnWidth * 2 + gap * 2 - 6 * 2 * 26, 16, {
  size: 2,
  color: [160, 160, 160],
});

let top = header;
for (const zone of zones) {
  images.forEach((image, column) => {
    sheet.paste(image, {
      sx: zone.x,
      sy: zone.y,
      sw: zone.w,
      sh: zone.h,
      x: gap + column * (columnWidth + gap),
      y: top,
      zoom,
    });
  });
  top += zone.h * zoom + gap;
}

const slug = (source) => path.basename(source).replace(/\.[a-z0-9]+(@\d+)?$/i, "$1").replace("@", "-f");
const name = typeof readFlag("nombre") === "string" ? readFlag("nombre") : `${slug(before)}--${slug(after)}`;
const output = path.join(root, "out", "nitidez", `${name}.png`);
writePng(output, sheet);

console.log(`Comparación a 100 % (${width}×${height}, cada píxel ampliado ×${zoom}):`);
console.log(`  ${path.relative(root, output)}`);
console.log("  izquierda = antes · derecha = después");
for (const zone of zones) console.log(`  zona ${zone.x},${zone.y},${zone.w},${zone.h}`);
console.log("\nÁbrela y mira los bordes, el texto y los degradados antes de sacar conclusiones.");
