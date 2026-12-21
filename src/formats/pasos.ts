import type { FormatMeta } from "./types";

/** One step of the process, in order. */
export type Paso = {
  /** What the step is, as its note says it. */
  nombre: string;
  /** A second, smaller line: what happens in it, how long it takes. */
  detalle?: string;
};

/** How many steps a video may have, and how long their texts may be. */
export const PASOS_MIN = 3;
export const PASOS_MAX = 5;
export const PASO_NOMBRE_MAX = 22;
export const PASO_DETALLE_MAX = 30;
/** The small line over the title. */
export const PASOS_ANTETITULO_MAX = 30;

/**
 * Paso a paso — a sculptural floating staircase against a concrete wall: its
 * treads slide out of the wall one by one as each step is named, the LED
 * under each one washes the wall when its turn comes, the camera climbs with
 * them and, at the top, the goal lights up for the title.
 */
export const pasos: FormatMeta = {
  id: "pasos",
  nombre: "Paso a paso",
  descripcion:
    "Una escalera de peldaños flotantes contra un muro de hormigón: cada peldaño sale del muro cuando se nombra su paso, su luz baña la pared, la cámara sube con ellos y arriba se enciende la meta.",
  cuando:
    "Explicar un proceso o cómo funciona algo en pocos pasos: un servicio, una app, un pedido, un onboarding, una hoja de ruta. De 3 a 5 pasos.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#a6ff4d",
    colorSecundario: "#59c3ff",
    fondo: "#0e1117",
  },

  look: {
    lighting: {
      // The lights that matter are in the scene: the LED under every tread,
      // the goal at the top, the lights in the floor. These panels are what
      // the metal edges and the polished floor reflect.
      environmentIntensity: 0.55,
      lightformers: [
        // A skylight high above the wall: the cool wash every top face catches
        {
          form: "rect",
          color: "#9db4ff",
          intensity: 1.1,
          position: [0, 9, 2],
          scale: [14, 6],
        },
        // A tall strip on the camera's side: the line of light along the metal edges
        {
          form: "rect",
          color: "#ffffff",
          intensity: 2.2,
          position: [-6, 2.5, 6],
          scale: [1.2, 8],
        },
        // The goal, as the treads see it from below
        {
          form: "rect",
          color: "@principal",
          intensity: 1.4,
          position: [5, 5, 3],
          scale: [2, 2],
        },
        // And a warm one low on the other side, as if from the floor lights
        {
          form: "rect",
          color: "#ffc98a",
          intensity: 1,
          position: [6, 0.6, 5],
          scale: [6, 1.2],
        },
      ],
      lamp: "#ffcf96",
    },
    post: {
      // Only the LED strips, the floor lights and the goal pass the threshold.
      bloom: { intensity: 0.62, threshold: 1.2, smoothing: 0.3, radius: 0.72 },
      dof: { bokehScale: 4.2, focusRange: 1.8 },
      ao: { intensity: 2, radius: 0.28 },
      aberration: 1,
      grade: {
        contrast: 1.07,
        saturation: 1.06,
        temperature: -0.01,
        shadows: "#1b2a4a",
        highlights: "#ffd3a0",
        mix: 0.12,
      },
      motionBlur: { samples: 8, shutter: 0.5 },
      grain: 0.04,
      vignette: { offset: 0.3, darkness: 0.62 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    {
      nombre: "pasos",
      que: "Los peldaños empiezan a salir del muro; cada uno se enciende con su nota por turno, repartidos hasta «meta», y la cámara sube con ellos.",
    },
    { nombre: "meta", que: "Sale el rellano de arriba y se enciende la meta." },
    {
      nombre: "titulo",
      que: "La cámara se aleja para ver la escalera entera y entra el título.",
    },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    {
      nombre: "pasos",
      que: "De 3 a 5 pasos, en orden. Cada uno: nombre (22 letras) y detalle opcional (30 letras).",
      ejemplo:
        '[{"nombre":"Elige tu plan","detalle":"en menos de un minuto"},{"nombre":"Cuéntanos qué buscas","detalle":"cinco preguntas, nada más"},{"nombre":"Recibe tu propuesta","detalle":"en 24 horas"},{"nombre":"Empieza","detalle":"sin permanencia"}]',
    },
    {
      nombre: "antetitulo",
      que: "Línea pequeña sobre el título: qué es (30 letras). Vacío, no sale.",
      ejemplo: "Cómo funciona",
    },
  ],
  ejemplo: {
    titulo: "Cuatro pasos,\nnada más",
    subtitulo: "De la idea a tu primer pedido, sin sorpresas.",
    pasos: [
      { nombre: "Elige tu plan", detalle: "en menos de un minuto" },
      { nombre: "Cuéntanos qué buscas", detalle: "cinco preguntas, nada más" },
      { nombre: "Recibe tu propuesta", detalle: "en 24 horas" },
      { nombre: "Empieza", detalle: "sin permanencia" },
    ],
    antetitulo: "Cómo funciona",
  },
};
