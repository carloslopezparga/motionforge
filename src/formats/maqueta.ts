import type { FormatMeta } from "./types";

/** What the shop on the corner sells: it changes its window and its sign. */
export const LOCALES = ["cafe", "bar", "tienda"] as const;
export type LocalId = (typeof LOCALES)[number];

/** How long the name on the roof sign may be. */
export const ROTULO_MAX = 12;
/** The fine print: the line over the title and the two lines of the label. */
export const ANTETITULO_MAX = 30;
export const DIRECCION_MAX = 22;
export const HORARIO_MAX = 30;

/**
 * Maqueta — a neighbourhood at night seen as a scale model: from high up,
 * with the narrow focus of a miniature, the camera comes down in one move to
 * the pavement in front of a corner shop, whose neon sign comes on with the
 * name of the video.
 */
export const maqueta: FormatMeta = {
  id: "maqueta",
  nombre: "Barrio en miniatura",
  descripcion:
    "Un barrio de noche visto como una maqueta: la cámara baja de una sola vez desde las azoteas hasta la acera, delante del local de la esquina, y su rótulo de neón se enciende con el nombre.",
  cuando:
    "Presentar un sitio: un local, un negocio de barrio, una apertura, una dirección, un evento en un lugar concreto.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#ff3d7f",
    colorSecundario: "#35d6c4",
    fondo: "#0c1028",
  },

  look: {
    lighting: {
      // A street lights itself (lamps, windows, the sign: real lights in the
      // scene). The environment is only what glass and wet ground reflect.
      environmentIntensity: 0.5,
      lightformers: [
        // The night sky overhead: a cool wash, so no roof is black
        { form: "rect", color: "#6f86ff", intensity: 1, position: [0, 9, 2], scale: [14, 10] },
        // One strip of each colour of the video: the long reflections
        { form: "rect", color: "@secundario", intensity: 1.5, position: [7, 3, 6], scale: [1.2, 8] },
        { form: "rect", color: "@principal", intensity: 1.2, position: [-7, 2, -6], scale: [10, 2.5] },
        // And a warm one, as if from a lit avenue
        { form: "rect", color: "#ffc98a", intensity: 1.1, position: [-8, 2.5, 5], scale: [1.4, 6] },
      ],
      lamp: "#ffc98a",
    },
    post: {
      // Only light sources are above the threshold: the sign, lamps, car
      // lights. Lit windows glow a little; walls never do.
      bloom: { intensity: 0.7, threshold: 1.2, smoothing: 0.3, radius: 0.74 },
      dof: { bokehScale: 4.2, focusRange: 2 },
      // The lens of a miniature: only a band of the picture is sharp. The
      // timeline takes it away as the camera reaches the street.
      tiltShift: { focus: 0, band: 0.14, feather: 0.55, blur: 0.9 },
      ao: { intensity: 2.2, radius: 0.2 },
      aberration: 1,
      grade: {
        contrast: 1.07,
        saturation: 1.1,
        temperature: -0.01,
        shadows: "#141c4a",
        highlights: "#ffd2a8",
        mix: 0.14,
      },
      motionBlur: { samples: 8, shutter: 0.5 },
      grain: 0.042,
      vignette: { offset: 0.3, darkness: 0.66 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "barrio", que: "El barrio desde arriba: se encienden ventanas y farolas." },
    { nombre: "baja", que: "La cámara empieza a bajar hacia la esquina." },
    { nombre: "rotulo", que: "Se enciende el rótulo de neón del local." },
    { nombre: "titulo", que: "Entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    {
      nombre: "rotulo",
      que: "El nombre del rótulo de neón de la azotea (12 letras; mejor una sola palabra).",
      ejemplo: "NOVA",
    },
    { nombre: "local", que: "Qué es: cafe, bar o tienda. Cambia el escaparate y el icono.", ejemplo: "cafe" },
    { nombre: "lluvia", que: "true o false: si llueve sobre el barrio.", ejemplo: "true" },
    {
      nombre: "antetitulo",
      que: "Línea pequeña sobre el título: qué es el sitio (30 letras). Vacío, no sale.",
      ejemplo: "Café de especialidad",
    },
    {
      nombre: "direccion",
      que: "Etiqueta que señala el local mientras la cámara baja: dónde está (22 letras). Vacío, no sale.",
      ejemplo: "Calle Luna, 12",
    },
    {
      nombre: "horario",
      que: "Segunda línea de esa etiqueta: cuándo abre (30 letras).",
      ejemplo: "cada día, de 8:00 a 2:00",
    },
  ],
  ejemplo: {
    titulo: "Abierto\nhasta tarde",
    subtitulo: "El café de la esquina, a un paso.",
    rotulo: "NOVA",
    local: "cafe",
    lluvia: true,
    antetitulo: "Café de especialidad",
    direccion: "Calle Luna, 12",
    horario: "cada día, de 8:00 a 2:00",
  },
};
