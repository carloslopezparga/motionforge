import type { FormatMeta } from "./types";

/**
 * Revelado — the original MotionForge scene: a faceted core heats up, three
 * steel rings assemble around it and the title lands. Hot metal in a dark
 * workshop. It is also the hero of the website's home page.
 */
export const revelado: FormatMeta = {
  id: "revelado",
  nombre: "Revelado",
  descripcion:
    "Un núcleo al rojo, tres anillos de acero que se montan a su alrededor y el título encima.",
  cuando:
    "Presentar una marca, un nombre o una idea sin enseñar un producto concreto: lanzamientos, cabeceras, anuncios.",
  narradorSugerido: "epico",

  colores: {
    colorPrincipal: "#ff5a1f",
    colorSecundario: "#c9c4bd",
    fondo: "#0b0a09",
  },

  look: {
    lighting: {
      environmentIntensity: 0.9,
      lightformers: [
        // Soft key from above-right
        { form: "rect", color: "#fff1e0", intensity: 5, position: [4, 5, 3], scale: [6, 4] },
        // Cold rim from behind-left so the steel separates from the background
        { form: "rect", color: "#9fc3ff", intensity: 3.2, position: [-6, 1.5, -4], scale: [3, 7] },
        // Bounce from below, tinted by the glow
        { form: "circle", color: "@principal", intensity: 1.2, position: [0, -5, 1], scale: 5 },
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
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.09 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "forma", que: "Los anillos salen disparados del núcleo." },
    { nombre: "titulo", que: "Entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final de la cámara." },
  ],
  parametros: [],
  ejemplo: {
    titulo: "Esto es MotionForge",
    subtitulo: "Una sola timeline para la web y para el vídeo.",
  },
};
