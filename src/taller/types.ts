/**
 * The workshop: machines made in Blender with Python, live on the web.
 *
 * Each machine is three files in public/taller/, written by one script
 * (`scripts/blender/web.py` in github.com/carloslopezparga/carloslopezparga):
 *
 *   <id>.glb        geometry, with its ambient occlusion in the vertex colours
 *   <id>.json       finishes, and where every moving part is at each frame
 *   <id>-base.webp  the soft shadow the machine leaves on its base
 *
 * This file is plain data: no three.js, no React.
 */

import type { Lang } from "../i18n/lang";

export type Vec3 = [number, number, number];

/** How a surface looks, in the words of three.js. */
export type Finish = {
  color: string;
  roughness: number;
  metalness?: number;
  clearcoat?: number;
  opacity?: number;
  emissive?: string;
  /** Strength of its light: one number, or one per frame. */
  glow?: number | number[];
};

/**
 * A moving part. Whole numbers: position and scale in thousandths, rotation
 * (a quaternion, xyzw) in ten-thousandths. Three or four numbers mean it never
 * changes; otherwise there is one group per frame. `v` is a string of 0 and 1:
 * whether the part can be seen at each frame.
 */
export type Track = { p?: number[]; q?: number[]; s?: number[]; v?: string };

/** What the page needs to know before the machine arrives. */
export type BakedHead = {
  frames: number;
  seconds: number;
  /** The camera of the still picture (degrees; z is up, as in Blender). */
  view: { target: Vec3; azimuth: number; elevation: number };
  /** Rectangle of the shadow picture on the base: x0, y0, x1, y1. */
  base: [number, number, number, number];
};

export type Baked = BakedHead & {
  materials: Record<string, Finish>;
  parts: Record<string, Track>;
};

/** Something to keep a label on: a moving part, by its name, or a point of the scene (z is up). */
export type Follow = string | Vec3;

/** A place to look from: degrees around the machine and above it; `zoom` 1 = all of it. */
export type View = { azimuth: number; elevation: number; zoom: number; target: Vec3 };

export type MachineId = "racks" | "sorter" | "slices" | "forge" | "kiln" | "sheets";

export type PartMeta = {
  id: string;
  /** Where its number floats, in the units of the scene (z is up). */
  at: Vec3;
  view: View;
  /** The file of the repository that does this job. */
  code?: string;
};

export type MachineMeta = {
  id: MachineId;
  /** The end of its address: /taller/<slug> and /workshop/<slug>. */
  slug: string;
  nombre: string | Record<Lang, string>;
  /** Without one, the machine is about work whose code cannot be shown: `home` says where to read about it. */
  repo?: string;
  home?: string;
  /** A live site, if there is one: ours starts with a slash. */
  web?: Record<Lang, string>;
  /** Height of what is drawn, to frame it. */
  height: number;
  parts: PartMeta[];
};

export type { Lang } from "../i18n/lang";
