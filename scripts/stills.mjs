#!/usr/bin/env node
/**
 * Renders a few key frames of a composition so they can be LOOKED AT before
 * anything is called finished. Wraps `npx remotion still`.
 *
 *   npm run stills -- Reel
 *   npm run stills -- Showcase --estilo=pulso
 *   npm run stills -- Reel --at=0.1,0.5,0.99 --guias
 *   npm run stills -- Reel --seg=2.5,5.8,7.9     (seconds: handy to check voice cues)
 *   npm run stills -- Reel --frames=0,45,-1 --scale=0.5
 *
 * Options
 *   --at=a,b,c       moments as a fraction of the duration (default 0.12,0.3,0.55,0.97)
 *   --seg=a,b,c      moments in seconds instead
 *   --frames=a,b,c   exact frame numbers instead (negative = from the end)
 *   --estilo=<id>    shortcut for the `estilo` prop
 *   --guias          draws the Instagram safe zones on top
 *   --props=<file>   JSON file with input props (merged with the shortcuts)
 *   --scale=<n>      output scale (0.5 = half size)
 *   --tag=<text>     extra text in the file name
 *   --no-bundle      reuse the bundle of the previous run (faster)
 *
 * Images land in out/stills/<Composition>[-tag]-f<frame>.png
 */
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { bundle, bundleDir, positional, readFlag as flag, root, run, writeProps } from "./lib/cli.mjs";

const outDir = path.join(root, "out", "stills");
const [composition] = positional();

if (!composition) {
  console.error("Usage: npm run stills -- <Composition> [--at=0.12,0.3,0.55,0.97] [--estilo=forja]");
  process.exit(1);
}

// 1. Input props
const props = {};
const propsFile = flag("props");
if (typeof propsFile === "string") {
  Object.assign(props, JSON.parse(readFileSync(path.resolve(root, propsFile), "utf8")));
}
const estilo = flag("estilo");
if (typeof estilo === "string") props.estilo = estilo;
if (flag("guias")) props.guias = true;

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
    chromiumOptions: { gl: "angle" },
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
const tag = [typeof estilo === "string" ? estilo : null, flag("tag")]
  .filter((part) => typeof part === "string")
  .join("-");
const scale = flag("scale");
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
    "--log=error",
    ...(typeof scale === "string" ? [`--scale=${scale}`] : []),
  ]);
  written.push(path.relative(root, output));
}

console.log(`\nKey frames of ${composition}:`);
for (const file of written) console.log(`  ${file}`);
console.log("\nOpen them, compare with references/ and fix what is off before rendering the video.");
