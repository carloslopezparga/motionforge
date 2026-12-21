#!/usr/bin/env node
/**
 * Renders a few key frames of a composition so they can be LOOKED AT before
 * anything is called finished. Wraps `npx remotion still`.
 *
 *   npm run stills -- Revelado                  a format, with its default content
 *   npm run stills -- producto --horizontal     format ids work too; 16:9 version
 *   npm run stills -- --guion=demo              the video of guiones/demo.md
 *   npm run stills -- Revelado --at=0.1,0.5,0.99 --guias
 *   npm run stills -- --guion=demo --seg=2.5,5.8,7.9   (seconds: handy to check voice cues)
 *   npm run stills -- Revelado --frames=0,45,-1 --borrador
 *
 * Review stills are rendered at FINAL QUALITY: twice the size (2160×3840), the
 * same pixels the master video gets. `--borrador` renders them at 1080 px for
 * quick checks while you are still moving things around.
 *
 * Options
 *   --guion=<name>   content and format come from guiones/<name>.md
 *   --horizontal     the 16:9 composition instead of the 9:16 one
 *   --at=a,b,c       moments as a fraction of the duration (default 0.12,0.3,0.55,0.97)
 *   --seg=a,b,c      moments in seconds instead
 *   --frames=a,b,c   exact frame numbers instead (negative = from the end)
 *   --guias          draws the Instagram safe zones on top
 *   --props=<file>   JSON file with input props (merged with the script's)
 *   --prop.<name>=<value>   one input prop, e.g. --prop.producto=caja
 *   --borrador       1080 px instead of final quality
 *   --scale=<n>      explicit output scale (overrides the two above)
 *   --tag=<text>     extra text in the file name
 *   --no-bundle      reuse the bundle of the previous run (faster)
 *
 * Images land in out/stills/<Composition>[-tag]-f<frame>.png
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  MASTER_SCALE,
  bundle,
  bundleDir,
  compositionId,
  formatIds,
  positional,
  readFlag as flag,
  rendererOptions,
  root,
  run,
  writeProps,
} from "./lib/cli.mjs";
import { propValue, propsFromGuion, readGuion } from "./lib/guion.mjs";

const outDir = path.join(root, "out", "stills");
const horizontal = Boolean(flag("horizontal"));
let [composition] = positional();

// 1. Input props
const props = {};
const guionName = flag("guion");
if (typeof guionName === "string") {
  const guion = readGuion(guionName);
  if (!guion) {
    console.error(`No existe guiones/${guionName}.md`);
    process.exit(1);
  }
  const fromGuion = propsFromGuion(guionName, guion);
  Object.assign(props, fromGuion.props);
  composition ??= fromGuion.formato;
}
const propsFile = flag("props");
if (typeof propsFile === "string") {
  Object.assign(props, JSON.parse(readFileSync(path.resolve(root, propsFile), "utf8")));
}
for (const arg of process.argv.slice(2)) {
  const single = arg.match(/^--prop\.([\w-]+)=(.*)$/);
  if (single) props[single[1]] = propValue(single[1], single[2]);
}
if (flag("guias")) props.guias = true;

if (!composition) {
  console.error(
    `Usage: npm run stills -- <Composición|formato> [--horizontal] [--guion=demo] [--at=0.12,0.3,0.55,0.97]\nFormatos: ${formatIds().join(", ")}`,
  );
  process.exit(1);
}
// "producto" → "Producto" / "ProductoHorizontal". Other ids pass through.
if (formatIds().includes(composition.toLowerCase())) {
  composition = compositionId(composition.toLowerCase(), horizontal);
}

mkdirSync(outDir, { recursive: true });
const propsPath = writeProps("stills", props);

// 2. Bundle once, render many
bundle({ reuse: Boolean(flag("no-bundle")) });

// 3. Which frames
let frames;
const explicit = flag("frames");
if (typeof explicit === "string") {
  frames = explicit.split(",").map((value) => Number.parseInt(value, 10));
} else {
  const { selectComposition } = await import("@remotion/renderer");
  const { durationInFrames, fps } = await selectComposition({
    serveUrl: bundleDir,
    id: composition,
    inputProps: props,
    ...rendererOptions(),
    logLevel: "error",
  });
  const last = durationInFrames - 1;
  const seconds = flag("seg");
  if (typeof seconds === "string") {
    frames = seconds.split(",").map((value) => Math.min(last, Math.round(Number(value) * fps)));
  } else {
    const at = typeof flag("at") === "string" ? flag("at") : "0.12,0.3,0.55,0.97";
    frames = at.split(",").map((value) => Math.min(last, Math.round(Number(value) * durationInFrames)));
  }
}

// 4. One `remotion still` per frame
const draft = Boolean(flag("borrador"));
const scale = typeof flag("scale") === "string" ? flag("scale") : String(draft ? 1 : MASTER_SCALE);
const tag = [draft ? "borrador" : null, flag("tag")]
  .filter((part) => typeof part === "string")
  .join("-");
const written = [];
for (const frame of frames) {
  const label = frame < 0 ? `end${-frame}` : String(frame).padStart(4, "0");
  const output = path.join(outDir, `${composition}${tag ? `-${tag}` : ""}-f${label}.png`);
  run("npx", [
    "remotion",
    "still",
    bundleDir,
    composition,
    output,
    `--frame=${frame}`,
    `--props=${propsPath}`,
    `--scale=${scale}`,
    "--image-format=png",
    "--log=error",
  ]);
  written.push(path.relative(root, output));
}

console.log(`\nKey frames of ${composition} (scale ${scale}):`);
for (const file of written) console.log(`  ${file}`);
console.log("\nOpen them, compare with references/ and fix what is off before rendering the video.");
