import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import type { Baked, Follow } from "../types";

/**
 * Reads the kiln as `web.py` wrote it and turns its tracks into a score that
 * can be drawn: one row per family of parts, one line per part (server only).
 */

export type Row = {
  id: "carbon" | "cinta" | "tambor" | "bandas" | "bateria";
  /** One line per part, one value per frame, from 0 to 1. */
  lines: number[][];
  /** Who plays it: moving parts by name, lights by where they are. */
  follow: Follow[];
};

const KILN = path.join(process.cwd(), "public", "taller", "kiln");

/** From 0 to 1, all the lines of a row with the same measure. */
const between = (lines: number[][]) => {
  const low = Math.min(...lines.flat());
  const span = Math.max(...lines.flat()) - low || 1;
  return lines.map((line) => line.map((value) => Math.round(((value - low) / span) * 1000) / 1000));
};

/** Where things are, in the scene: scripts/blender/scenes/kiln.py. */
const TILT = (5 * Math.PI) / 180;
const band = (i: number): Follow => {
  const along = -1 + i * 0.5;
  return [0.35 + along * Math.cos(TILT), -0.52, 1.62 - along * Math.sin(TILT) + 0.52];
};
const cell = (i: number): Follow => [4.75, -1.62, 0.445 + i * 0.225];

export const readScore = (): Row[] => {
  const baked = JSON.parse(fs.readFileSync(`${KILN}.json`, "utf8")) as Baked;
  const axis = (name: string, i: 0 | 1 | 2) =>
    (baked.parts[name].p ?? []).filter((_, k) => k % 3 === i);
  const names = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `part${from + i}`);
  const glow = (from: number, to: number) =>
    between(
      names(from, to).map((name) => {
        const { glow: levels } = baked.materials[name.replace("part", "light")];
        return Array.isArray(levels) ? levels : [];
      }),
    );

  const falling = names(1, 10);
  const climbing = names(11, 16);
  return [
    { id: "cinta", lines: between(climbing.map((name) => axis(name, 0))), follow: climbing },
    {
      id: "tambor",
      lines: [Array.from({ length: baked.frames }, (_, k) => k / baked.frames)],
      follow: ["part17"],
    },
    { id: "bandas", lines: glow(3, 7), follow: [0, 1, 2, 3, 4].map(band) },
    { id: "carbon", lines: between(falling.map((name) => axis(name, 2))), follow: falling },
    { id: "bateria", lines: glow(8, 12), follow: [0, 1, 2, 3, 4].map(cell) },
  ];
};

export type Weights = { raw: number; packed: number; motion: number; motionSent: number; loop: number };

/** In kB. `raw` is what web.py says when it exports the kiln; the rest is measured here. */
export const readWeights = (): Weights => {
  const kb = (bytes: number) => Math.round(bytes / 1000);
  const motion = fs.readFileSync(`${KILN}.json`, "utf8");
  return {
    raw: 2416,
    packed: kb(fs.statSync(`${KILN}.glb`).size),
    motion: kb(motion.length),
    motionSent: kb(gzipSync(motion).length),
    loop: kb(fs.statSync(`${KILN}.avif`).size),
  };
};
