#!/usr/bin/env node
/**
 * Renders what slow devices get instead of the live 3D canvas:
 *
 *   public/fallback/<id>-wide.mp4 / .jpg   landscape screens
 *   public/fallback/<id>-tall.mp4 / .jpg   portrait screens (phones)
 *
 * The MP4 is the web intro (same timeline, same framing); the JPG is its last
 * frame, used for "reduce motion" and data-saver visitors.
 *
 *   npm run web:fallback            every style
 *   npm run web:fallback -- forja   only one
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle, bundleDir, positional, root, run, styleIds, writeProps } from "./lib/cli.mjs";

const wanted = positional();
const ids = styleIds().filter((id) => wanted.length === 0 || wanted.includes(id));
const outDir = path.join(root, "public", "fallback");
mkdirSync(outDir, { recursive: true });

bundle();

for (const id of ids) {
  const props = writeProps(`fallback-${id}`, { estilo: id });
  const formats = [
    { composition: "FondoHorizontal", name: `${id}-wide` },
    { composition: "FondoVertical", name: `${id}-tall` },
  ];
  for (const { composition, name } of formats) {
    run("npx", [
      "remotion",
      "still",
      bundleDir,
      composition,
      path.join(outDir, `${name}.jpg`),
      "--frame=-1",
      "--image-format=jpeg",
      "--jpeg-quality=80",
      `--props=${props}`,
      "--log=error",
    ]);
    run("npx", [
      "remotion",
      "render",
      bundleDir,
      composition,
      path.join(outDir, `${name}.mp4`),
      "--codec=h264",
      "--crf=25",
      "--muted",
      `--props=${props}`,
      "--log=error",
    ]);
    console.log(`  public/fallback/${name}.mp4 + .jpg`);
  }
}
