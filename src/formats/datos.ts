import type { FormatMeta } from "./types";

/** What the big counter of the "datos" format counts to. */
export const CONTADORES = ["ultimo", "mayor", "total"] as const;
export type ContadorKind = (typeof CONTADORES)[number];

/** Limits the scene is built for. The zod schema enforces them. */
export const DATOS_MIN = 2;
export const DATOS_MAX = 8;
export const ETIQUETA_MAX = 8;
export const UNIDAD_MAX = 14;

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

const formatters = new Map<number, Intl.NumberFormat>();

/** A figure the Spanish way: 12.800 · 3,5 */
export const formatNumber = (value: number, decimals = 0): string => {
  let formatter = formatters.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat("es-ES", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      // Spanish only groups from five digits on by default; a counter reads
      // better if 1.200 and 12.800 are written alike.
      useGrouping: "always",
    } as Intl.NumberFormatOptions);
    formatters.set(decimals, formatter);
  }
  return formatter.format(value);
};

/** The same, short enough for the label of a tower: 128 k · 1,3 M */
export const formatCompact = (value: number, decimals = 0): string => {
  if (value >= 1e6) return `${formatNumber(value / 1e6, 1).replace(/,0$/, "")} M`;
  if (value >= 1e5) return `${formatNumber(value / 1e3, 0)} k`;
  return formatNumber(value, decimals);
};

/**
 * Datos en edificios — a district at night where a row of towers is a bar
 * chart: each tower rises to its number, a counter keeps the score and the
 * tower that matters lights up.
 */
export const datos: FormatMeta = {
  id: "datos",
  nombre: "Datos en edificios",
  descripcion:
    "Una ciudad donde cada torre es un dato: suben una a una hasta su altura mientras un contador lleva la cuenta, y la que importa se enciende.",
  cuando:
    "Contar una cifra o una evolución: crecimiento por años, comparativas, resultados, hitos. De 2 a 8 números.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#d6ff3f",
    colorSecundario: "#2c8c74",
    fondo: "#07120e",
  },

  look: {
    lighting: {
      environmentIntensity: 1,
      lightformers: [
        // Key: a big soft box above the camera's side of the row
        { form: "rect", color: "#ffffff", intensity: 3, position: [5, 6, 5], scale: [8, 6] },
        // Cool fill from the other side, so the side walls are not flat
        { form: "rect", color: "#dfe9ff", intensity: 1.1, position: [-6, 3, 4], scale: [5, 6] },
        // Rim from behind in the main colour: the edge of every roof
        { form: "rect", color: "@principal", intensity: 2.2, position: [-2, 3, -7], scale: [10, 3] },
        // Top light: roofs read lighter than walls
        { form: "circle", color: "#ffffff", intensity: 1.6, position: [0, 8, 0], scale: 7 },
      ],
    },
    post: {
      bloom: { intensity: 0.9, threshold: 0.95, smoothing: 0.25, radius: 0.72 },
      dof: { bokehScale: 2.2, focusRange: 3 },
      grain: 0.04,
      vignette: { offset: 0.32, darkness: 0.6 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "datos", que: "Las torres empiezan a subir y el contador a contar." },
    { nombre: "destaca", que: "La torre destacada se enciende y la cámara se acerca a ella." },
    { nombre: "titulo", que: "La cámara se aleja y entra el título." },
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
      que: "Un texto corto al pie de cada torre (años, nombres), en el mismo orden. Puede ir vacío.",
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
  ],
  ejemplo: {
    titulo: "Cada año,\nmás alto",
    subtitulo: "De 2021 a 2025, sin dejar de crecer.",
    datos: [1200, 1900, 3400, 6100, 12800],
    etiquetas: ["2021", "2022", "2023", "2024", "2025"],
    unidad: "clientes",
    contador: "ultimo",
  },
};
