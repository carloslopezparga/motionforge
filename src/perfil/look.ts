import type { Colors, Look } from "../formats/types";

/**
 * Perfil — the pieces of a GitHub profile README rendered as seamless loops.
 *
 * These are not formats (they never show up in /galeria): they share one dark
 * studio, one palette and one rule that formats don't have — every piece is a
 * LOOP. The state at `LOOP` seconds is the state at 0, so the animated WebP
 * that comes out of `npm run perfil` plays forever without a jump.
 *
 * The colours are the ones of the profile's SVG cards (scripts/svgkit.py in
 * carloslopezparga/carloslopezparga): cyan is the signal, orange the heat.
 */
export const PERFIL_COLORS: Colors = {
  colorPrincipal: "#3FD0E0",
  colorSecundario: "#FF6A2B",
  fondo: "#070B12",
};

/** Text colours of the cards, for the DOM labels drawn over the 3D. */
export const PERFIL_INK = {
  ink: "#E8EEF4",
  ink2: "#A7B4C2",
  dim: "#7F8E9E",
  line: "#1B2735",
} as const;

/** Frames per second of every loop: smooth enough, and light for a README. */
export const PERFIL_FPS = 20;

export const PERFIL_LOOK: Look = {
  lighting: {
    environmentIntensity: 0.75,
    lightformers: [
      // Cool soft key from above-left: what the glass and the steel reflect.
      {
        form: "rect",
        color: "#d6e8ff",
        intensity: 2.6,
        position: [-4, 5, 4],
        scale: [5, 3],
      },
      // The two tubes of the set, as the objects see them.
      {
        form: "rect",
        color: "@principal",
        intensity: 3.2,
        position: [-5, 1.6, -3.5],
        scale: [0.9, 8],
      },
      {
        form: "rect",
        color: "@secundario",
        intensity: 2.6,
        position: [5, 1.6, -3],
        scale: [0.9, 8],
      },
      // A thin white strip behind, for a clean line along rails and rims.
      {
        form: "rect",
        color: "#ffffff",
        intensity: 5,
        position: [0, 4, -6],
        scale: [10, 0.4],
      },
    ],
    lamp: "#ffb27a",
  },
  post: {
    // Only the cores, the pulses and the tubes go over the threshold.
    bloom: { intensity: 0.95, threshold: 1.05, smoothing: 0.3, radius: 0.78 },
    dof: { bokehScale: 3.4, focusRange: 2.2 },
    aberration: 0.6,
    grade: {
      contrast: 1.07,
      saturation: 1.06,
      temperature: -0.03,
      shadows: "#0b2440",
      highlights: "#ffd7b0",
      mix: 0.1,
    },
    // Still grain: a loop in a README is an animated image, and moving
    // noise on every pixel of every frame would multiply its weight.
    grain: 0.022,
    vignette: { offset: 0.3, darkness: 0.62 },
    toneMapping: "aces",
    ao: null,
    motionBlur: null,
  },
  motion: { reveal: "expo.out", camera: "sine.inOut", stagger: 0.06 },
  type: { uppercase: false, weight: 700, tracking: "0" },
};

/** The air of the set: a night-blue room that melts into the card's black. */
export const PERFIL_SET = {
  sky: ["#04070c", "#070d16", "#0b1724", "#122437"],
  ground: "#03060a",
  fog: "#08111b",
  floor: "#0a111a",
  shadow: "#010204",
} as const;

/**
 * Every loop is rendered twice: once for GitHub's dark theme and once for its
 * light one. The README picks the one that matches the visitor's system
 * (`prefers-color-scheme`).
 *
 * The light set is a bright photo studio: pale seamless backdrop, a floor of
 * white lacquer that still mirrors a little, soft shadows and a filmic curve
 * made for bright pictures (AgX). The objects keep their dark metals and
 * glass, which read as instruments on a white table.
 */
export type PerfilTheme = "dark" | "light";

export type PerfilSet = {
  theme: PerfilTheme;
  background: string;
  sky: readonly string[];
  ground: string;
  fog: string;
  floor: string;
  shadow: string;
  /** Sky and ground colours of the hemisphere fill. */
  hemisphere: [string, string, number];
  mirror: number;
  /** Multiplies the glow of halos and motes: on a white set they have to whisper. */
  glow: number;
  /**
   * Multiplies every emissive colour of the subjects. On the dark set lights
   * run hot and bloom; on the white one a value above 1 would only burn to
   * white, so the same lights are kept saturated and below the curve.
   */
  emissive: number;
  /** Fog: where it starts and where it is total. */
  fogRange: [number, number];
  key: number;
  ink: { ink: string; ink2: string; dim: string; line: string; halo: string };
  look: Look;
};

const LIGHT_LOOK: Look = {
  ...PERFIL_LOOK,
  lighting: { ...PERFIL_LOOK.lighting, environmentIntensity: 1.15 },
  post: {
    ...PERFIL_LOOK.post,
    bloom: { intensity: 0.45, threshold: 1.35, smoothing: 0.3, radius: 0.7 },
    toneMapping: "neutral",
    vignette: { offset: 0.35, darkness: 0.22 },
    grade: {
      contrast: 1.05,
      saturation: 1.08,
      temperature: 0.01,
      shadows: "#2a3a52",
      highlights: "#fff3e4",
      mix: 0.06,
    },
    grain: 0.018,
  },
};

export const PERFIL_THEMES: Record<PerfilTheme, PerfilSet> = {
  dark: {
    theme: "dark",
    background: "#070B12",
    ...PERFIL_SET,
    hemisphere: ["#2a4a6a", "#05080c", 0.35],
    mirror: 0.55,
    glow: 1,
    emissive: 1,
    fogRange: [7, 24],
    key: 1.6,
    ink: { ...PERFIL_INK, halo: "#070B12" },
    look: PERFIL_LOOK,
  },
  light: {
    theme: "light",
    background: "#F6F8FA",
    sky: ["#eef2f6", "#f2f5f8", "#f6f8fa", "#fdfdfe"],
    ground: "#e4e8ee",
    fog: "#eef1f5",
    floor: "#eceff3",
    shadow: "#6b7585",
    hemisphere: ["#ffffff", "#c9d1db", 1.1],
    mirror: 0.22,
    glow: 0.45,
    emissive: 0.3,
    fogRange: [14, 48],
    key: 2.4,
    ink: {
      ink: "#1F2328",
      ink2: "#424A53",
      dim: "#6E7781",
      line: "#D0D7DE",
      halo: "#F3F5F8",
    },
    look: LIGHT_LOOK,
  },
};
