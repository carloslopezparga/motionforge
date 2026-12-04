#!/usr/bin/env node
/**
 * Renders the thumbnail of every style in src/styles:
 *
 *   public/styles/<id>.jpg        16:9, from the Showcase composition
 *   public/styles/<id>-reel.jpg   9:16, from the Reel composition
 *
 * They are shown in /galeria and copied into the motion-3d skill.
 *
 *   npm run styles:thumbs            every style
 *   npm run styles:thumbs -- pulso   only one
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle, bundleDir, positional, root, run, styleIds, writeProps } from "./lib/cli.mjs";

const wanted = positional();
const ids = styleIds().filter((id) => wanted.length === 0 || wanted.includes(id));
const outDir = path.join(root, "public", "styles");
mkdirSync(outDir, { recursive: true });

bundle();

for (const id of ids) {
  // An empty `guion` keeps voice and captions out of the thumbnail.
  const props = writeProps(`thumb-${id}`, { estilo: id, guion: "" });
  const shots = [
    { composition: "Showcase", file: `${id}.jpg` },
    { composition: "Reel", file: `${id}-reel.jpg` },
  ];
  for (const { composition, file } of shots) {
    run("npx", [
      "remotion",
      "still",
      bundleDir,
      composition,
      path.join(outDir, file),
      "--frame=-1",
      "--scale=0.5",
      "--image-format=jpeg",
      "--jpeg-quality=84",
      `--props=${props}`,
      "--log=error",
    ]);
    console.log(`  public/styles/${file}`);
  }
}
