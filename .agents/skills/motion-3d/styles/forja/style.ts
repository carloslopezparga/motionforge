// Copy of src/styles/forja.ts — do not edit here. Edit the original and run `npm run skills:sync`.
import type { SceneStyle } from "./types";

/** Hot metal in a dark workshop. The default look. */
export const forja: SceneStyle = {
  id: "forja",
  nombre: "Forja",
  descripcion:
    "Metal incandescente en un taller a oscuras. Núcleo al rojo, acero pulido y mucho resplandor.",
  narradorSugerido: "epico",

  palette: {
    background: "#0b0a09",
    accent: "#ff5a1f",
    text: "#f4efe9",
    textMuted: "#b9b0a6",
  },

  material: {
    core: {
      color: "#8a6f60",
      roughness: 0.3,
      metalness: 1,
      clearcoat: 0,
      emissivePeak: 5.5,
      emissiveRest: 0.75,
    },
    rings: { color: "#c9c4bd", roughness: 0.22, metalness: 1 },
    sparks: { intensity: 5, count: 90 },
    innerLight: 26,
  },

  lighting: {
    environmentIntensity: 0.9,
    lightformers: [
      // Soft key from above-right
      { form: "rect", color: "#fff1e0", intensity: 5, position: [4, 5, 3], scale: [6, 4] },
      // Cold rim from behind-left so the steel separates from the background
      { form: "rect", color: "#9fc3ff", intensity: 3.2, position: [-6, 1.5, -4], scale: [3, 7] },
      // Warm bounce from below
      { form: "circle", color: "#ff7a3c", intensity: 1.2, position: [0, -5, 1], scale: 5 },
      // Thin strip that draws a clean highlight along the rings
      { form: "rect", color: "#ffffff", intensity: 8, position: [0, 3, -6], scale: [10, 0.5] },
    ],
  },

  post: {
    bloom: { intensity: 1.15, threshold: 1, smoothing: 0.25, radius: 0.82 },
    dof: { bokehScale: 3.2, focusRange: 2.6 },
    grain: 0.045,
    vignette: { offset: 0.28, darkness: 0.72 },
    toneMapping: "aces",
  },

  motion: {
    reveal: "expo.out",
    camera: "power2.inOut",
    stagger: 0.09,
    bloomHit: 2.4,
    turns: 0.6,
  },

  type: { uppercase: true, weight: 800, tracking: "-0.01em" },
};
