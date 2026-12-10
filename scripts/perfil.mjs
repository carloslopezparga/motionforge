#!/usr/bin/env node
/**
 * Renders the loops of the GitHub profile (src/remotion/perfil) as PNG
 * sequences, ready to be laid under the profile's own typography and turned
 * into animated WebP by `scripts/motion.py` in carloslopezparga/carloslopezparga.
 *
 *   npm run perfil                 everything
 *   npm run perfil -- hero         only some pieces (names in PIECES below), each in
 *                                  both themes; `reel` renders the formats' clips
 *   npm run perfil -- reel         the Motion Forge showreel: 1.5 s of each format
 *
 * Frames land in out/perfil/<piece>-<dark|light>/ (the reel: out/perfil/reel/<Composition>/).
 * Every piece except the reel is a seamless loop: its last frame leads back
 * into its first.
 *
 * Options
 *   --browser=<path>   a Chrome to render with (default: Remotion's own)
 *   --no-bundle        reuse the bundle of the previous run
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  bundle,
  bundleDir,
  positional,
  readFlag as flag,
  root,
  run,
} from "./lib/cli.mjs";

const out = path.join(root, "out", "perfil");

/**
 * Scale = output pixels / CSS pixels of the card. Wide cards come out 1600 px
 * wide; the 600 px cards at 900 px, reduced to 800 when they are composed (a
 * little supersampling for the thin lines).
 */
const WIDE = 1.3333;
const SMALL = 1.5;
const PIECES = {
  hero: { composition: "PerfilHero", scale: WIDE },
  coolEvolve: { composition: "PerfilCard-coolEvolve", scale: WIDE },
  coolCard: { composition: "PerfilCard-coolCard", scale: WIDE },
  nowRole: { composition: "PerfilCard-nowRole", scale: SMALL },
  nowDegree: { composition: "PerfilCard-nowDegree", scale: SMALL },
  nowLearning: { composition: "PerfilCard-nowLearning", scale: SMALL },
  nowHonours: { composition: "PerfilCard-nowHonours", scale: SMALL },
  jobHunt: { composition: "PerfilCard-jobHunt", scale: SMALL },
  quant: { composition: "PerfilCard-quant", scale: SMALL },
  portfolio: { composition: "PerfilCard-portfolio", scale: SMALL },
  motionLab: { composition: "PerfilCard-motionLab", scale: WIDE },
  stack: { composition: "PerfilCard-stack", scale: WIDE },
  signal: { composition: "PerfilCard-signal", scale: WIDE },
};
const THEMES = ["dark", "light"];

/**
 * The showreel: one moment of each format, in English, 30 frames each
 * (played at 20 fps on the profile, a touch of slow motion).
 */
const REEL = [
  [
    "ReveladoHorizontal",
    150,
    {
      guion: "",
      titulo: "One timeline",
      subtitulo: "Web and video from the same animation.",
    },
  ],
  [
    "ProductoHorizontal",
    200,
    {
      titulo: "Bubbles\nwith character",
      subtitulo: "Sparkling water, real lemon. No sugar.",
      eslogan: "Sparkling · lemon",
      notas: ["100 % recyclable can", "No sugar"],
    },
  ],
  [
    "DatosHorizontal",
    195,
    {
      titulo: "Higher\nevery year",
      subtitulo: "From 2021 to 2025, still climbing.",
      unidad: "clients",
      nota: "×10 in four years",
    },
  ],
  [
    "ExplotadaHorizontal",
    75,
    {
      titulo: "Five layers,\none phone",
      subtitulo: "What sits between the glass and your hand.",
      capas: [
        { nombre: "Glass", detalle: "tempered, 0.6 mm", tipo: "cristal" },
        { nombre: "Display", detalle: "6.1-inch OLED", tipo: "pantalla" },
        { nombre: "Logic board", detalle: "the phone's brain", tipo: "placa" },
        { nombre: "Battery", detalle: "4,500 mAh", tipo: "bateria" },
        { nombre: "Case", detalle: "recycled aluminium", tipo: "tapa" },
      ],
    },
  ],
  [
    "BocetoHorizontal",
    150,
    {
      titulo: "From sketch\nto object",
      subtitulo: "How a product is born: first, a pencil.",
    },
  ],
  [
    "MaquetaHorizontal",
    210,
    {
      titulo: "Open\nlate",
      subtitulo: "The corner café, one step away.",
      antetitulo: "Specialty coffee",
      direccion: "12 Luna Street",
      horario: "every day, 8:00 to 2:00",
    },
  ],
];
/** The reel's window on the profile is 608×342 CSS px, drawn at 1.25×. */
const REEL_SCALE = (608 * 1.25) / 1920;

const browser = flag("browser");
const browserArgs =
  typeof browser === "string" ? [`--browser-executable=${browser}`] : [];
// One tab: with several, a label pinned to the 3D (<Anchor>) now and then lands in the wrong
// place for a frame, which in a loop reads as a flicker.
const common = [
  "--sequence",
  "--image-format=png",
  "--concurrency=1",
  "--log=error",
  ...browserArgs,
];

const wanted = positional();
const pieces = wanted.length ? wanted : [...Object.keys(PIECES), "reel"];
for (const name of pieces) {
  if (name !== "reel" && !PIECES[name]) {
    console.error(
      `No such piece: ${name}. Pieces: ${[...Object.keys(PIECES), "reel"].join(", ")}`,
    );
    process.exit(1);
  }
}

bundle({ reuse: Boolean(flag("no-bundle")) });

for (const name of pieces) {
  if (name === "reel") {
    for (const [composition, from, props] of REEL) {
      const dir = path.join(out, "reel", composition);
      rmSync(dir, { recursive: true, force: true });
      mkdirSync(dir, { recursive: true });
      const file = path.join(out, "reel", `${composition}.json`);
      writeFileSync(file, JSON.stringify(props));
      console.log(`\n${composition}: frames ${from}–${from + 29}`);
      run("npx", [
        "remotion",
        "render",
        bundleDir,
        composition,
        dir,
        `--frames=${from}-${from + 29}`,
        `--scale=${REEL_SCALE.toFixed(4)}`,
        `--props=${file}`,
        ...common,
      ]);
    }
    continue;
  }
  const { composition, scale } = PIECES[name];
  for (const theme of THEMES) {
    const dir = path.join(out, `${name}-${theme}`);
    rmSync(dir, { recursive: true, force: true });
    console.log(`\n${name} (${theme}) at ${scale}×`);
    run("npx", [
      "remotion",
      "render",
      bundleDir,
      `${composition}-${theme}`,
      dir,
      `--scale=${scale}`,
      ...common,
    ]);
  }
}

console.log(
  `\nFrames in ${out}. Next, in the profile repo:\n  python scripts/motion.py <piece> --frames <folder>`,
);
