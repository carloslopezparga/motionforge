#!/usr/bin/env node
/**
 * Renders a video to out/. Format, texts and colours come from the script's
 * header (guiones/<guion>.md); voice and captions from public/audio/ if they
 * exist (otherwise the video is silent).
 *
 *   npm run reel                    the demo script
 *   npm run reel -- mi-guion
 *   npm run reel -- demo --horizontal
 *   npm run reel -- demo --borrador      quick 1080 px check, one file
 *
 * FINAL QUALITY IS THE DEFAULT. Every frame is drawn at twice the size
 * (2160×3840) and saved as PNG; both files are encoded from those same frames:
 *
 *   out/<guion>-master.mp4      2160×3840, H.264 at 100 Mbit/s: the keeper,
 *                               also what you upload to YouTube or TikTok
 *   out/<guion>-instagram.mp4   1080×1920, reduced with Lanczos, H.264 High
 *                               at 20 Mbit/s: what you upload to Instagram
 *
 * (16:9: 3840×2160 master and a 1920×1080 file, named "-horizontal".)
 *
 * Why fixed bitrates and not a quality setting (CRF): film grain is noise, and
 * noise makes CRF files many times bigger for no visible gain.
 *
 * Options
 *   --horizontal        the 16:9 composition
 *   --borrador          1080 px straight to out/<guion>-borrador.mp4 (minutes
 *                       faster; for checking timing, never for publishing)
 *   --master=prores     master as ProRes 422 HQ .mov (for editing software;
 *                       ~1 GB per 15 s, and Windows needs VLC to play it)
 *   --guias             safe-zone overlay (forces --borrador)
 *   --props=<file>      JSON with extra input props
 *   --prop.<x>=<value>  one field changed: --prop.titulo="Hola\nmundo"
 *   --concurrency=<n>   browser tabs rendering at once (default: Remotion's).
 *                       If the graphics card runs out of memory, the render
 *                       starts again by itself with half as many
 *   --conservar         keep the PNG frames in out/.frames/<guion>/
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import path from "node:path";
import {
  CONTEXT_LOST,
  MASTER_SCALE,
  bundle,
  bundleDir,
  compositionId,
  failure,
  ffmpeg,
  flatName,
  formatIds,
  positional,
  readFlag,
  rendererOptions,
  root,
  run,
  runCaptured,
  writeProps,
} from "./lib/cli.mjs";
import { propsFromFlags, propsFromGuion, readGuion } from "./lib/guion.mjs";

const [name = "demo"] = positional();
const guion = readGuion(name);
if (!guion) {
  console.error(`No existe guiones/${name}.md`);
  process.exit(1);
}

const { formato, props } = propsFromGuion(name, guion);
if (!formatIds().includes(formato)) {
  console.error(`El guion pide el formato «${formato}», que no existe. Formatos: ${formatIds().join(", ")}`);
  process.exit(1);
}
const propsFile = readFlag("props");
if (typeof propsFile === "string") {
  Object.assign(props, JSON.parse(readFileSync(path.resolve(root, propsFile), "utf8")));
}
Object.assign(props, propsFromFlags());
if (readFlag("guias")) props.guias = true;

const horizontal =
  Boolean(readFlag("horizontal")) ||
  ["16:9", "16x9", "horizontal"].includes(String(readFlag("formato")));
const composition = compositionId(formato, horizontal);
const draft = Boolean(readFlag("borrador")) || props.guias === true;
const base = `${flatName(name)}${horizontal ? "-horizontal" : ""}`;

const outDir = path.join(root, "out");
mkdirSync(outDir, { recursive: true });
const propsPath = writeProps(`reel-${name}`, props);
const concurrency = readFlag("concurrency");
/** Browser tabs drawing at once; undefined = Remotion decides. */
let tabs = typeof concurrency === "string" ? Number(concurrency) : undefined;
const common = () => [
  `--props=${propsPath}`,
  ...(tabs ? [`--concurrency=${tabs}`] : []),
];

bundle();

// --- Draft: one pass, 1080 px ------------------------------------------------
if (draft) {
  const output = path.join(outDir, `${base}-borrador.mp4`);
  run("npx", [
    "remotion",
    "render",
    bundleDir,
    composition,
    output,
    ...common(),
    "--image-format=png",
    "--codec=h264",
    "--video-bitrate=12M",
    "--color-space=bt709",
  ]);
  console.log(`\nBorrador listo: out/${base}-borrador.mp4 (1080 px; no es para publicar)`);
  process.exit(0);
}

// --- Final quality -------------------------------------------------------------
const started = Date.now();
const work = path.join(outDir, ".frames", base);
const framesDir = path.join(work, "frames");

// 1. Every frame, twice the size, lossless.
//
// Several tabs draw at once, each with its own multisampled buffers at
// 2160×3840. The graphics card can drop the WebGL context under that load
// (out of memory, or a driver reset) and the frames would come out empty.
// <ContextGuard> stops the render when that happens, and it starts again here
// with half the tabs: the picture is the same, it only takes longer.
for (;;) {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(framesDir, { recursive: true });
  const { status, output, line } = await runCaptured("npx", [
    "remotion",
    "render",
    bundleDir,
    composition,
    framesDir,
    ...common(),
    "--sequence",
    "--image-format=png",
    `--scale=${MASTER_SCALE}`,
    "--image-sequence-pattern=f[frame].[ext]",
  ]);
  const lost = CONTEXT_LOST.test(output);
  if (status === 0 && !lost) break;
  if (!lost) {
    console.error(failure(line, ["remotion"]));
    process.exit(status || 1);
  }
  const used = tabs ?? Number(output.match(/Concurrency\s+(\d+)x/)?.[1] ?? 2);
  if (used <= 1) {
    console.error(
      "\nLa tarjeta gráfica pierde el contexto WebGL incluso dibujando en una sola pestaña." +
        "\nBaja MSAA.max de 8 a 4 en src/scenes/parts/PostFX.tsx y vuelve a lanzarlo.",
    );
    process.exit(1);
  }
  tabs = Math.max(1, Math.floor(used / 2));
  console.log(
    `\nLa tarjeta gráfica perdió el contexto WebGL con ${used} pestañas a la vez ` +
      `(suele ser falta de memoria). Empiezo de nuevo con ${tabs}: la misma calidad, algo más lento.\n`,
  );
}

// 2. The sound, exactly as the composition mixes it.
const audio = path.join(work, "audio.wav");
run("npx", [
  "remotion",
  "render",
  bundleDir,
  composition,
  audio,
  ...common(),
  "--codec=wav",
  "--log=error",
]);
const withAudio = existsSync(audio);

// 3. Encode both files from the same PNG frames.
const { selectComposition } = await import("@remotion/renderer");
const { fps, width, height } = await selectComposition({
  serveUrl: bundleDir,
  id: composition,
  inputProps: props,
  ...rendererOptions(),
  logLevel: "error",
});

const first = readdirSync(framesDir).filter((file) => file.endsWith(".png")).sort()[0];
if (!first) {
  console.error("El render no dejó fotogramas.");
  process.exit(1);
}
const digits = first.match(/^f(\d+)\.png$/)[1].length;
const startNumber = Number(first.match(/^f(\d+)\.png$/)[1]);
const input = [
  "-y",
  "-framerate",
  String(fps),
  "-start_number",
  String(startNumber),
  "-i",
  path.join(framesDir, `f%0${digits}d.png`),
  ...(withAudio ? ["-i", audio] : []),
];
// sRGB frames to standard HD video colour, tagged so every player agrees.
const colour = "in_range=pc:out_range=tv:out_color_matrix=bt709";
const tags = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
const h264 = (bitrate, maxrate, bufsize) => [
  "-c:v",
  "libx264",
  "-preset",
  "slow",
  "-profile:v",
  "high",
  "-pix_fmt",
  "yuv420p",
  "-b:v",
  bitrate,
  "-maxrate",
  maxrate,
  "-bufsize",
  bufsize,
  ...tags,
];
const sound = (bitrate) => (withAudio ? ["-c:a", "aac", "-b:a", bitrate, "-ar", "48000"] : ["-an"]);

const prores = readFlag("master") === "prores";
const masterFile = `${base}-master.${prores ? "mov" : "mp4"}`;
ffmpeg([
  ...input,
  "-vf",
  prores
    ? `scale=${colour}:flags=accurate_rnd+full_chroma_int,format=yuv422p10le`
    : `scale=${colour}:flags=accurate_rnd+full_chroma_int,format=yuv420p`,
  ...(prores
    ? ["-c:v", "prores_ks", "-profile:v", "3", "-vendor", "apl0", ...tags]
    : h264("100M", "120M", "200M")),
  ...(prores ? (withAudio ? ["-c:a", "pcm_s16le"] : ["-an"]) : sound("320k")),
  ...(prores ? [] : ["-movflags", "+faststart"]),
  path.join(outDir, masterFile),
]);

const deliveryFile = horizontal ? `${base}-1080p.mp4` : `${base}-instagram.mp4`;
ffmpeg([
  ...input,
  "-vf",
  `scale=${width}:${height}:flags=lanczos+accurate_rnd+full_chroma_int:${colour},format=yuv420p`,
  ...h264("20M", "25M", "40M"),
  ...sound("256k"),
  "-movflags",
  "+faststart",
  path.join(outDir, deliveryFile),
]);

if (!readFlag("conservar")) rmSync(work, { recursive: true, force: true });

const minutes = ((Date.now() - started) / 60000).toFixed(1);
console.log(`\nVídeo listo en ${minutes} min:`);
console.log(`  out/${masterFile}      ${width * MASTER_SCALE}×${height * MASTER_SCALE}  (máster)`);
console.log(`  out/${deliveryFile}   ${width}×${height}  (${horizontal ? "entrega" : "Instagram"})`);
