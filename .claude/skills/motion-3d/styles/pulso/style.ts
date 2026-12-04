// Copy of src/styles/pulso.ts — do not edit here. Edit the original and run `npm run skills:sync`.
import type { SceneStyle } from "./types";

/** High-energy night look: black, chrome and acid lime. */
export const pulso: SceneStyle = {
  id: "pulso",
  nombre: "Pulso",
  descripcion:
    "Negro, cromo y lima ácida. Cortes secos, destellos fuertes y ritmo de directo.",
  narradorSugerido: "energico",

  palette: {
    background: "#050607",
    accent: "#c8ff2e",
    text: "#f5f7f2",
    textMuted: "#aeb5a6",
  },

  material: {
    core: {
      color: "#4a5240",
      roughness: 0.14,
      metalness: 1,
      clearcoat: 0.6,
      emissivePeak: 4.2,
      emissiveRest: 0.5,
    },
    rings: { color: "#e9ecee", roughness: 0.08, metalness: 1 },
    sparks: { intensity: 6, count: 130 },
    innerLight: 14,
  },

  lighting: {
    environmentIntensity: 1,
    lightformers: [
      // Hard strips: chrome wants sharp, contrasty reflections
      { form: "rect", color: "#ffffff", intensity: 10, position: [3, 4, 4], scale: [0.6, 8] },
      { form: "rect", color: "#ffffff", intensity: 7, position: [-4, -1, 3], scale: [0.4, 9] },
      { form: "ring", color: "#c8ff2e", intensity: 3, position: [0, 0, -7], scale: 6 },
      { form: "rect", color: "#5f7dff", intensity: 2.5, position: [-5, 4, -4], scale: [5, 2] },
    ],
  },

  post: {
    bloom: { intensity: 1.5, threshold: 0.95, smoothing: 0.2, radius: 0.74 },
    dof: { bokehScale: 4, focusRange: 2.2 },
    grain: 0.05,
    vignette: { offset: 0.3, darkness: 0.8 },
    toneMapping: "aces",
  },

  motion: {
    reveal: "back.out(1.6)",
    camera: "power3.inOut",
    stagger: 0.055,
    bloomHit: 3,
    turns: 0.9,
  },

  type: { uppercase: true, weight: 900, tracking: "-0.02em" },
};
