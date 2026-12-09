import type { FormatMeta } from "./types";

/** The objects the "boceto" format can draw and build. */
export const OBJETOS = ["botella", "jarron", "lampara"] as const;
export type ObjetoId = (typeof OBJETOS)[number];

/** How the finished object is coated. */
export const ACABADOS = ["mate", "brillo", "metal"] as const;
export type AcabadoId = (typeof ACABADOS)[number];

/** How long the measurements written on the drawing may be. */
export const MEDIDA_MAX = 10;
export const PLANO_MAX = 22;

/**
 * Boceto — a sheet of paper on a desk under a lamp: a pencil draws an object
 * (its side view, its view from above, its measurements); the circles of the
 * drawing lift off the paper and become the object, first in bare clay, then
 * coated in the video's colour as the studio lights come on for the title.
 */
export const boceto: FormatMeta = {
  id: "boceto",
  nombre: "Del boceto al objeto",
  descripcion:
    "Un lápiz dibuja el objeto sobre el papel; los círculos del dibujo se levantan y se convierten en el objeto, primero en barro y después con su color, y las luces de estudio se encienden para el título.",
  cuando:
    "Contar cómo nace algo: un producto en diseño, una idea que se hace realidad, un antes y un después, un lanzamiento que aún no existe.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#17a077",
    colorSecundario: "#f2b441",
    fondo: "#13171c",
  },

  look: {
    lighting: {
      environmentIntensity: 0.9,
      lightformers: [
        // Soft box, front left and above: the broad light on the object
        { form: "rect", color: "#fff1e0", intensity: 2.4, position: [-4, 3.5, 5], scale: [4, 5] },
        // One tall thin strip: the line of light down its side
        { form: "rect", color: "#ffffff", intensity: 4.5, position: [5, 2, 2.5], scale: [0.7, 9] },
        // Two strips behind, one of each colour of the video: its edges
        { form: "rect", color: "@secundario", intensity: 3.2, position: [-5, 1.5, -5], scale: [1.4, 6] },
        { form: "rect", color: "@principal", intensity: 2.6, position: [5, 1.5, -5], scale: [1.4, 6] },
        // A dim top
        { form: "circle", color: "#dfe8ff", intensity: 0.7, position: [0, 7, 0], scale: 6 },
      ],
    },
    post: {
      bloom: { intensity: 0.5, threshold: 1.15, smoothing: 0.3, radius: 0.7 },
      dof: { bokehScale: 4.4, focusRange: 1.4 },
      ao: { intensity: 1.9, radius: 0.24 },
      aberration: 0.8,
      grade: {
        contrast: 1.06,
        saturation: 1.06,
        temperature: 0.02,
        shadows: "#1b2c52",
        highlights: "#ffd9a0",
        mix: 0.12,
      },
      // A short shutter: the pencil moves fast and must stay a pencil.
      motionBlur: { samples: 8, shutter: 0.3 },
      grain: 0.04,
      vignette: { offset: 0.3, darkness: 0.62 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "traza", que: "El lápiz empieza a dibujar; termina justo antes de «levanta»." },
    { nombre: "levanta", que: "Los círculos del dibujo se levantan del papel y el objeto crece en barro." },
    { nombre: "color", que: "El color lo cubre de abajo arriba y se encienden las luces de estudio." },
    { nombre: "titulo", que: "Entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    { nombre: "objeto", que: "Qué se dibuja: botella, jarron o lampara.", ejemplo: "botella" },
    { nombre: "acabado", que: "Cómo queda: mate, brillo o metal.", ejemplo: "mate" },
    {
      nombre: "alto",
      que: "Medida que se escribe junto a la altura del dibujo (10 letras). Puede ir vacía.",
      ejemplo: "24 cm",
    },
    {
      nombre: "ancho",
      que: "Medida que se escribe bajo la vista desde arriba (10 letras). Puede ir vacía.",
      ejemplo: "Ø 7 cm",
    },
    {
      nombre: "plano",
      que: "Lo que pone en el cajetín de la esquina del papel (22 letras): el nombre del proyecto.",
      ejemplo: "TERMO 500 · V3",
    },
  ],
  ejemplo: {
    titulo: "De la idea\na tu mano",
    subtitulo: "Así nace un producto: primero, un lápiz.",
    objeto: "botella",
    acabado: "mate",
    alto: "24 cm",
    ancho: "Ø 7 cm",
    plano: "TERMO 500 · V3",
  },
};
