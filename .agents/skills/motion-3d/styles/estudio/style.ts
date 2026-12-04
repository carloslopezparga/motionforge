// Copy of src/styles/estudio.ts — do not edit here. Edit the original and run `npm run skills:sync`.
import type { SceneStyle } from "./types";

/** Product-photography look: pale seamless backdrop, lacquered object. */
export const estudio: SceneStyle = {
  id: "estudio",
  nombre: "Estudio",
  descripcion:
    "Fondo claro de plató, pieza lacada en azul cobalto y luz suave. Limpio y cercano.",
  narradorSugerido: "cercano",

  palette: {
    background: "#d9dde0",
    accent: "#1746e0",
    text: "#101418",
    textMuted: "#3d464f",
  },

  material: {
    core: {
      color: "#1746e0",
      roughness: 0.32,
      metalness: 0.05,
      clearcoat: 1,
      emissivePeak: 0.5,
      emissiveRest: 0.12,
    },
    rings: { color: "#262b33", roughness: 0.42, metalness: 0.35 },
    sparks: { intensity: 0.9, count: 46 },
    innerLight: 2,
  },

  lighting: {
    environmentIntensity: 1.15,
    lightformers: [
      // Big overhead softbox
      { form: "rect", color: "#ffffff", intensity: 4.5, position: [0, 6, 2], scale: [9, 6] },
      // Side fill
      { form: "rect", color: "#eef3ff", intensity: 2.4, position: [-6, 1, 2], scale: [4, 6] },
      { form: "rect", color: "#fff6ea", intensity: 2, position: [6, 0, 3], scale: [4, 6] },
      // Floor bounce keeps the underside from going black
      { form: "circle", color: "#ffffff", intensity: 1.4, position: [0, -5, 0], scale: 8 },
    ],
  },

  post: {
    bloom: { intensity: 0.25, threshold: 1.1, smoothing: 0.2, radius: 0.6 },
    dof: { bokehScale: 2.2, focusRange: 3.4 },
    grain: 0.035,
    vignette: { offset: 0.2, darkness: 0.35 },
    toneMapping: "agx",
  },

  motion: {
    reveal: "power3.out",
    camera: "sine.inOut",
    stagger: 0.07,
    bloomHit: 1.3,
    turns: 0.45,
  },

  type: { uppercase: false, weight: 700, tracking: "-0.015em" },
};
