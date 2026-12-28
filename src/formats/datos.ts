import type { Lang } from "../i18n/lang";
import type { FormatMeta } from "./types";

/** What the big counter of the "datos" format counts to. */
export const CONTADORES = ["ultimo", "mayor", "total"] as const;
export type ContadorKind = (typeof CONTADORES)[number];

/** Limits the scene is built for. The zod schema enforces them. */
export const DATOS_MIN = 2;
export const DATOS_MAX = 8;
export const ETIQUETA_MAX = 8;
export const UNIDAD_MAX = 14;
export const NOTA_MAX = 26;

const decimalsOf = (value: number): number => {
  const text = String(value);
  const dot = text.indexOf(".");
  return dot < 0 || text.includes("e") ? 0 : text.length - dot - 1;
};

export type DatosResolved = {
  /** The numbers, cleaned: finite, not negative, between 2 and 8 of them. */
  values: number[];
  /** Height of each tower, 0–1 (1 = the biggest number). */
  heights: number[];
  /** Towers drawn in the main colour: the one the counter ends on, or all of them. */
  highlighted: boolean[];
  /** The tower the camera goes to. */
  hero: number;
  /** What the counter shows once each tower has risen; the last one is its final figure. */
  steps: number[];
  /** Decimals every figure is written with. */
  decimals: number;
};

/**
 * Turns the list of numbers of a video into what the scene, the labels and
 * the counter need. Pure: the same list always gives the same city.
 */
export const resolveDatos = (datos: readonly number[], contador: ContadorKind): DatosResolved => {
  const values = datos
    .slice(0, DATOS_MAX)
    .map((value) => (Number.isFinite(value) ? Math.max(0, value) : 0));
  while (values.length < DATOS_MIN) values.push(0);

  const biggest = Math.max(...values);
  const tallest = values.indexOf(biggest);
  const hero = contador === "ultimo" ? values.length - 1 : tallest;

  let running = 0;
  const steps = values.map((value) => {
    if (contador === "total") running += value;
    else if (contador === "mayor") running = Math.max(running, value);
    else running = value;
    return running;
  });

  return {
    values,
    heights: values.map((value) => (biggest > 0 ? value / biggest : 0)),
    highlighted: values.map((_, index) => contador === "total" || index === hero),
    hero,
    steps,
    decimals: Math.min(2, Math.max(...values.map(decimalsOf))),
  };
};

const formatters = new Map<string, Intl.NumberFormat>();

/** A figure as each language writes it: 12.800 · 3,5 or 12,800 · 3.5 */
export const formatNumber = (value: number, decimals = 0, lang: Lang = "es"): string => {
  const key = `${lang}-${decimals}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(lang === "es" ? "es-ES" : "en-GB", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      // Spanish only groups from five digits on by default; a counter reads
      // better if 1.200 and 12.800 are written alike.
      useGrouping: "always",
    } as Intl.NumberFormatOptions);
    formatters.set(key, formatter);
  }
  return formatter.format(value);
};

/** The same, short enough for the label of a tower: 128 k · 1,3 M or 128k · 1.3M */
export const formatCompact = (value: number, decimals = 0, lang: Lang = "es"): string => {
  const space = lang === "es" ? " " : "";
  if (value >= 1e6) return `${formatNumber(value / 1e6, 1, lang).replace(/[,.]0$/, "")}${space}M`;
  if (value >= 1e5) return `${formatNumber(value / 1e3, 0, lang)}${space}k`;
  return formatNumber(value, decimals, lang);
};

/**
 * Datos en edificios — an avenue at blue hour, seen from the pavement, where
 * a row of towers is a bar chart you look up at: each tower rises to its
 * number, a counter keeps the score and the tower that matters lights up.
 */
export const datos: FormatMeta = {
  id: "datos",
  nombre: "Datos en edificios",
  descripcion:
    "Una avenida al anochecer, vista desde la acera: cada torre es un dato y sube hasta su altura mientras un contador lleva la cuenta. La que importa se enciende y la ciudad le responde.",
  cuando:
    "Contar una cifra o una evolución: crecimiento por años, comparativas, resultados, hitos. De 2 a 8 números.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#ff6a4a",
    colorSecundario: "#4fd6ff",
    fondo: "#0d1440",
  },

  look: {
    lighting: {
      // A street is lit by its own lamps and windows (real lights in the
      // scene); the environment only gives glass and wet ground something to
      // reflect.
      environmentIntensity: 0.55,
      lightformers: [
        // What is left of the sunset, low behind the row: the warm edge of every tower
        { form: "rect", color: "@principal", intensity: 1.3, position: [-6, 1.5, -9], scale: [16, 3] },
        // The sky overhead: a cool wash, so no roof is black
        { form: "rect", color: "#6f86ff", intensity: 1.1, position: [0, 9, 2], scale: [14, 10] },
        // A cool strip on the camera's side: the long highlight down the glass
        { form: "rect", color: "@secundario", intensity: 1.6, position: [7, 4, 6], scale: [1.2, 9] },
        // And a warm one opposite, as if from a lit avenue
        { form: "rect", color: "#ffc98a", intensity: 1.2, position: [-8, 2.5, 5], scale: [1.4, 6] },
      ],
      lamp: "#ffc98a",
    },
    post: {
      // Only real light sources are above the threshold: lamps, LED crowns,
      // car lights. Lit windows glow a little; walls never do.
      bloom: { intensity: 0.62, threshold: 1.25, smoothing: 0.3, radius: 0.72 },
      dof: { bokehScale: 3.6, focusRange: 4.2 },
      ao: { intensity: 2.3, radius: 0.45 },
      aberration: 1,
      grade: {
        contrast: 1.07,
        saturation: 1.08,
        temperature: 0,
        shadows: "#26318a",
        highlights: "#ffb46b",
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
    { nombre: "datos", que: "Las torres empiezan a subir y el contador a contar." },
    { nombre: "destaca", que: "La torre destacada se enciende, la cámara va a ella y sale la nota." },
    { nombre: "titulo", que: "La cámara sube y se aleja, y entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    {
      nombre: "datos",
      que: "Los números, de 2 a 8: uno por torre, de izquierda a derecha. La más alta es el mayor.",
      ejemplo: "[1200, 1900, 3400, 6100, 12800]",
    },
    {
      nombre: "etiquetas",
      que: "Un texto corto bajo la cifra de cada torre (años, nombres), en el mismo orden. Puede ir vacío.",
      ejemplo: '["2021", "2022", "2023", "2024", "2025"]',
    },
    {
      nombre: "unidad",
      que: "Lo que va detrás del contador: %, €, k, o una palabra (clientes).",
      ejemplo: "clientes",
    },
    {
      nombre: "contador",
      que: "A qué cifra llega el contador y qué torre se destaca: ultimo, mayor o total (la suma; se destacan todas).",
      ejemplo: "ultimo",
    },
    {
      nombre: "nota",
      que: "Una frase corta que sale junto a la torre destacada, con su línea guía: lo que significa la cifra. Puede ir vacía.",
      ejemplo: "×10 en cuatro años",
    },
  ],
  ejemplo: {
    titulo: "Cada año,\nmás alto",
    subtitulo: "De 2021 a 2025, sin dejar de crecer.",
    datos: [1200, 1900, 3400, 6100, 12800],
    etiquetas: ["2021", "2022", "2023", "2024", "2025"],
    unidad: "clientes",
    contador: "ultimo",
    nota: "×10 en cuatro años",
  },
};
