import type { Lang, MachineId, MachineMeta, View } from "./types";

/**
 * The machines of the workshop, in the order they are shown: where to look at
 * each part and which file of its repository does that job. The words are in
 * content.ts. Coordinates are those of the Blender scene (z is up).
 */

const USER = "https://github.com/carloslopezparga";

/** In front of the screen of the PropHero machine, at the height of one of its rows. */
const row = (z: number): View => ({ azimuth: -13, elevation: 8, zoom: 2.2, target: [3.1, 0.1, z] });

export const MACHINES: Record<MachineId, MachineMeta> = {
  racks: {
    id: "racks",
    slug: "coolevolve",
    nombre: "CoolEvolve",
    repo: `${USER}/coolevolve`,
    height: 3.1,
    parts: [
      {
        id: "codigo",
        at: [-0.3, -2.95, 1.95],
        view: { azimuth: -16, elevation: 16, zoom: 2.3, target: [-0.2, -2.6, 0.85] },
        code: "engine/results/first-run/winner.py",
      },
      {
        id: "sala",
        at: [1.86, -1.2, 2.0],
        view: { azimuth: -52, elevation: 20, zoom: 2.1, target: [2.0, -0.4, 1.35] },
        code: "engine/coolevolve/plant.py",
      },
      {
        id: "aire",
        at: [-0.9, -1.75, 0.55],
        view: { azimuth: -8, elevation: 34, zoom: 1.9, target: [-0.3, -0.6, 0.9] },
        code: "docs/PROJECT.md",
      },
      {
        id: "unidad",
        at: [-3.75, 0, 2.95],
        view: { azimuth: -38, elevation: 44, zoom: 2.1, target: [-3.6, 0, 2.0] },
        code: "engine/coolevolve/controller.py",
      },
      {
        id: "nota",
        at: [-3.75, -2.45, 1.65],
        view: { azimuth: -8, elevation: 14, zoom: 2.9, target: [-3.7, -2.2, 1.3] },
        code: "engine/coolevolve/evaluate.py",
      },
    ],
  },
  sorter: {
    id: "sorter",
    slug: "job-hunt-copilot",
    nombre: "Job Hunt Copilot",
    repo: `${USER}/job-hunt-copilot`,
    height: 3.05,
    parts: [
      {
        id: "tablones",
        at: [-4.2, -0.85, 2.35],
        view: { azimuth: -24, elevation: 16, zoom: 2.3, target: [-3.7, 0, 1.4] },
        code: "src/jobhunt/sources",
      },
      {
        id: "anillo",
        at: [-0.35, 0.25, 2.95],
        view: { azimuth: -56, elevation: 14, zoom: 2.1, target: [-0.4, 0.1, 1.5] },
        code: "src/jobhunt/scoring.py",
      },
      {
        id: "porque",
        at: [-0.45, -1.4, 1.95],
        view: { azimuth: -62, elevation: 12, zoom: 3, target: [-0.3, -1.2, 1.0] },
        code: "src/jobhunt/shortlist.py",
      },
      {
        id: "descartes",
        at: [1.55, -1.95, 0.75],
        view: { azimuth: -14, elevation: 38, zoom: 2.5, target: [1.5, -1.1, 0.5] },
        code: "src/jobhunt/tracker.py",
      },
      {
        id: "borradores",
        at: [4.25, -0.1, 2.55],
        view: { azimuth: -40, elevation: 18, zoom: 2.3, target: [4.0, 0.2, 1.4] },
        code: "src/jobhunt/generator",
      },
    ],
  },
  slices: {
    id: "slices",
    slug: "quant-vol-stack",
    nombre: "Quant Vol Stack",
    repo: `${USER}/quant-vol-stack`,
    height: 3.7,
    parts: [
      {
        id: "ahora",
        at: [-3.75, 0, 1.55],
        view: { azimuth: -84, elevation: 12, zoom: 2.4, target: [-3.0, 0, 1.0] },
        code: "volstack/feeds.py",
      },
      {
        id: "laminas",
        at: [-2.35, 0, 3.85],
        view: { azimuth: -66, elevation: 14, zoom: 1.7, target: [-1.2, 0, 1.6] },
        code: "volstack/pricing.py",
      },
      {
        id: "colas",
        at: [1.15, -3.3, 0.55],
        view: { azimuth: -38, elevation: 16, zoom: 2.3, target: [0.8, -2.4, 0.6] },
        code: "models/model.json",
      },
      {
        id: "precio",
        at: [3.85, 0, 0.5],
        view: { azimuth: -118, elevation: 40, zoom: 1.9, target: [1.6, 0, 0.6] },
        code: "volstack/strategy.py",
      },
      {
        id: "caminos",
        at: [-0.35, 1.2, 1.75],
        view: { azimuth: -96, elevation: 34, zoom: 1.8, target: [-0.6, 0.4, 1.0] },
        code: "volstack/har.py",
      },
    ],
  },
  forge: {
    id: "forge",
    slug: "motionforge",
    nombre: "MotionForge",
    repo: `${USER}/motionforge`,
    web: { es: "/galeria", en: "/gallery" },
    height: 3.3,
    parts: [
      {
        id: "escena",
        at: [0, 0.55, 3.45],
        view: { azimuth: -14, elevation: 12, zoom: 2.3, target: [0, 0.5, 1.7] },
        code: "src/scenes/ObjectReveal.tsx",
      },
      {
        id: "linea",
        at: [-2.7, -2.5, 0.55],
        view: { azimuth: -8, elevation: 30, zoom: 1.9, target: [-0.9, -1.9, 0.35] },
        code: "src/timelines/objectReveal.ts",
      },
      {
        id: "marcas",
        at: [1.23, -2.3, 0.7],
        view: { azimuth: 12, elevation: 34, zoom: 2.9, target: [1.5, -2.0, 0.4] },
        code: "guiones/demo.md",
      },
      {
        id: "web",
        at: [-3.7, 0.2, 2.95],
        view: { azimuth: 14, elevation: 10, zoom: 2.4, target: [-3.3, 0.1, 1.5] },
        code: "src/app/_components/SceneStage.tsx",
      },
      {
        id: "reel",
        at: [3.5, 0.1, 3.4],
        view: { azimuth: -20, elevation: 10, zoom: 2.3, target: [3.4, 0.1, 1.7] },
        code: "src/remotion/ObjectRevealVideo.tsx",
      },
    ],
  },
  kiln: {
    id: "kiln",
    slug: "oleacarb",
    nombre: "Oleacarb",
    repo: `${USER}/oleacarb-project`,
    web: { es: "https://oleacarb.vercel.app", en: "https://oleacarb.vercel.app/en" },
    height: 3.2,
    parts: [
      {
        id: "hueso",
        at: [-4.55, 0, 1.35],
        view: { azimuth: -26, elevation: 24, zoom: 2.4, target: [-3.9, 0, 0.9] },
        code: "src/data/process.json",
      },
      {
        id: "horno",
        at: [0.35, -0.3, 2.65],
        view: { azimuth: -14, elevation: 16, zoom: 1.9, target: [0.3, 0, 1.5] },
        code: "src/data/process.json",
      },
      {
        id: "carbon",
        at: [3.3, -0.55, 0.95],
        view: { azimuth: -26, elevation: 34, zoom: 2.7, target: [3.3, 0, 0.5] },
        code: "src/data/process.json",
      },
      {
        id: "bateria",
        at: [4.75, -1.15, 2.05],
        view: { azimuth: -30, elevation: 16, zoom: 2.9, target: [4.6, -1.0, 1.0] },
        code: "src/data/key-figures.json",
      },
      {
        id: "cuentas",
        at: [0.35, -1.75, 0.3],
        view: { azimuth: -20, elevation: 30, zoom: 1, target: [0, -0.1, 1.1] },
        code: "src/lib/model.ts",
      },
    ],
  },
  sheets: {
id: "sheets",
    slug: "prophero",
    nombre: { es: "En PropHero", en: "At PropHero" },
    home: `${USER}#at-prophero`,
    height: 3.95,
    parts: [
      {
        id: "hojas",
        at: [-4.35, 0.75, 2.75],
        view: { azimuth: -10, elevation: 14, zoom: 2, target: [-2.7, 0, 1.25] },
      },
      // The nine rows of the screen, from top to bottom. Their numbers go in three columns, one on its left and two on
      // its right, so that they do not touch on a phone.
      { id: "informe", at: [0.73, 1.19, 3.15], view: row(2.54) },
      { id: "cola", at: [5.0, 0.15, 2.84], view: row(2.39) },
      { id: "lanzamientos", at: [5.79, -0.08, 2.52], view: row(2.24) },
      { id: "ingresos", at: [0.69, 1.04, 2.21], view: row(2.08) },
      { id: "contrato", at: [4.97, 0.01, 1.89], view: row(1.93) },
      { id: "captacion", at: [5.76, -0.23, 1.58], view: row(1.78) },
      { id: "plazos", at: [0.66, 0.9, 1.27], view: row(1.62) },
      { id: "direccion", at: [4.93, -0.14, 0.95], view: row(1.47) },
      { id: "factura", at: [5.72, -0.37, 0.64], view: row(1.32) },
      {
        id: "persona",
        at: [2.44, 0.45, 1.92],
        view: { azimuth: -24, elevation: 10, zoom: 2.6, target: [2.5, 0.1, 1.95] },
      },
    ],
  },
};

export const MACHINE_IDS: MachineId[] = ["racks", "sorter", "slices", "forge", "kiln", "sheets"];

export const nameOf = (machine: MachineMeta, lang: Lang): string =>
  typeof machine.nombre === "string" ? machine.nombre : machine.nombre[lang];

export const machineBySlug = (slug: string): MachineMeta | undefined =>
  MACHINE_IDS.map((id) => MACHINES[id]).find((machine) => machine.slug === slug);

/** A file or a folder of the machine's repository, on GitHub. */
export const codeUrl = (machine: MachineMeta, path: string): string =>
  `${machine.repo ?? USER}/${/\.\w+$/.test(path) ? "blob" : "tree"}/main/${path}`;
