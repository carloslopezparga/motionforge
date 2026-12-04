#!/usr/bin/env node
/**
 * Renders a video to out/. Title, style and narrator come from the script's
 * header (guiones/<guion>.md); voice and captions from public/audio/ if they
 * exist (otherwise the video is silent).
 *
 *   npm run reel                 the demo script, vertical 1080x1920
 *   npm run reel -- mi-guion
 *   npm run reel -- demo --formato=16:9
 *   npm run reel -- demo --estilo=pulso --guias
 *   npm run reel -- demo --bitrate=20M     heavier file, finer grain
 *
 * Output: out/<guion>-<estilo>.mp4 (with "-16x9" for the wide version).
 *
 * The file is encoded at a fixed 12 Mbit/s (about 1.5 MB per second), plenty
 * for Instagram, TikTok and YouTube, which re-encode every upload anyway. A
 * quality-based setting (CRF) would not work here: film grain is noise, and
 * noise makes those files ten times bigger for no visible gain.
 */
import { mkdirSync } from "node:fs";
import path from "node:path";
import { positional, readFlag, root, run, writeProps } from "./lib/cli.mjs";
import { readGuion } from "./lib/guion.mjs";

const [name = "demo"] = positional();
const guion = readGuion(name);
if (!guion) {
  console.error(`No existe guiones/${name}.md`);
  process.exit(1);
}

const wide = ["16:9", "16x9", "horizontal", "showcase"].includes(String(readFlag("formato")));
const composition = wide ? "Showcase" : "Reel";

const props = { guion: name };
if (guion.meta.titulo) props.titulo = guion.meta.titulo;
if (guion.meta.subtitulo !== undefined) props.subtitulo = guion.meta.subtitulo;
if (guion.meta.narrador) props.narrador = guion.meta.narrador;
if (guion.meta.estilo) props.estilo = guion.meta.estilo;
if (guion.meta.colorPrincipal) props.colorPrincipal = guion.meta.colorPrincipal;
if (typeof readFlag("estilo") === "string") props.estilo = readFlag("estilo");
if (readFlag("guias")) props.guias = true;

const outDir = path.join(root, "out");
mkdirSync(outDir, { recursive: true });
const file = `${name}-${props.estilo ?? "forja"}${wide ? "-16x9" : ""}.mp4`;
const output = path.join(outDir, file);

const bitrate = typeof readFlag("bitrate") === "string" ? readFlag("bitrate") : "12M";

run("npx", [
  "remotion",
  "render",
  composition,
  output,
  `--props=${writeProps(`reel-${name}`, props)}`,
  "--codec=h264",
  `--video-bitrate=${bitrate}`,
  // Tags the file as standard HD colour so phones and apps show it as rendered.
  "--color-space=bt709",
]);

console.log(`\nVídeo listo: out/${file}`);
