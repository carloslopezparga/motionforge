#!/usr/bin/env node
/**
 * Renders what slow devices get instead of the home page's live 3D canvas:
 *
 *   public/fallback/hero-wide.mp4 / .jpg   landscape screens
 *   public/fallback/hero-tall.mp4 / .jpg   portrait screens (phones)
 *
 * The MP4 is the web intro (same timeline, same framing); the JPG is its last
 * frame, used for "reduce motion" and data-saver visitors.
 *
 *   npm run web:fallback
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle, bundleDir, root, run, writeProps } from "./lib/cli.mjs";

const outDir = path.join(root, "public", "fallback");
mkdirSync(outDir, { recursive: true });

bundle();

// Poster with grain, video without: grain cannot be compressed, and this
// file is for phones on slow connections (about 1 MB instead of 8).
const posterProps = writeProps("fallback-poster", { grano: true });
const videoProps = writeProps("fallback-video", { grano: false });
const formats = [
  { composition: "FondoHorizontal", name: "hero-wide" },
  { composition: "FondoVertical", name: "hero-tall" },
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
    `--props=${posterProps}`,
    "--log=error",
  ]);
  run("npx", [
    "remotion",
    "render",
    bundleDir,
    composition,
    path.join(outDir, `${name}.mp4`),
    "--image-format=png",
    "--codec=h264",
    "--crf=27",
    "--muted",
    `--props=${videoProps}`,
    "--log=error",
  ]);
  console.log(`  public/fallback/${name}.mp4 + .jpg`);
}
