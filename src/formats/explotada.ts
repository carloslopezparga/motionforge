import type { FormatMeta } from "./types";

/** What a layer of the "explotada" format can be made of. */
export const CAPA_TIPOS = ["cristal", "pantalla", "marco", "placa", "bateria", "bobina", "tapa"] as const;
export type CapaTipo = (typeof CAPA_TIPOS)[number];

/** One layer of the device, top first. */
export type Capa = {
  /** Its name, as the note next to it says. */
  nombre: string;
  /** A second, smaller line: what it is for, a figure. */
  detalle?: string;
  /** What it looks like. */
  tipo: CapaTipo;
};

/** How many layers a video may have, and how long their texts may be. */
export const CAPAS_MIN = 3;
export const CAPAS_MAX = 6;
export const CAPA_NOMBRE_MAX = 18;
export const CAPA_DETALLE_MAX = 28;
export const MARCA_MAX = 12;

/**
 * Vista explotada — a device lies on the table with its screen on; its
 * layers lift apart into a stack, the camera glides down it from close by
 * while a note names each one, pulls back to show them all, and the device
 * snaps shut and stands up for the title.
 */
export const explotada: FormatMeta = {
  id: "explotada",
  nombre: "Vista explotada",
  descripcion:
    "Un dispositivo se abre en capas apiladas; la cámara baja de cerca por ellas mientras una nota nombra cada una, las enseña todas juntas y el dispositivo se cierra para el título.",
  cuando:
    "Explicar cómo está hecho algo por dentro o de qué partes se compone: un móvil, un wearable, las capas de un producto o de un servicio.",
  narradorSugerido: "cercano",

  colores: {
    colorPrincipal: "#3d5afe",
    colorSecundario: "#1b2230",
    fondo: "#e4e8ee",
  },

  look: {
    lighting: {
      environmentIntensity: 0.95,
      lightformers: [
        // Big soft box, front left and above: the broad light on every layer
        { form: "rect", color: "#ffffff", intensity: 2.6, position: [-4, 4, 5], scale: [5, 6] },
        // One tall thin strip on the right: the line of light along glass and metal
        { form: "rect", color: "#ffffff", intensity: 4.2, position: [5.5, 2, 2], scale: [0.8, 9] },
        // A wide panel behind: the far edge of every slab. Only tinted with the
        // main colour — glossy parts mirror it, and it must not paint them all.
        { form: "rect", color: "#ffffff", intensity: 1.7, position: [0, 2.5, -6], scale: [9, 2] },
        { form: "rect", color: "@principal", intensity: 1.2, position: [-6, 1.2, -2], scale: [1.2, 3] },
        // Top light: the faces that look up
        { form: "circle", color: "#ffffff", intensity: 1.3, position: [0, 7, 0], scale: 7 },
      ],
    },
    post: {
      bloom: { intensity: 0.4, threshold: 1.25, smoothing: 0.3, radius: 0.7 },
      dof: { bokehScale: 4.2, focusRange: 1.3 },
      ao: { intensity: 2, radius: 0.2 },
      aberration: 0.8,
      grade: {
        contrast: 1.05,
        saturation: 1.05,
        temperature: 0,
        shadows: "#2a3a6a",
        highlights: "#fff0d8",
        mix: 0.08,
      },
      motionBlur: { samples: 8, shutter: 0.5 },
      grain: 0.035,
      vignette: { offset: 0.3, darkness: 0.5 },
      toneMapping: "aces",
    },
    motion: { reveal: "expo.out", camera: "power2.inOut", stagger: 0.08 },
    type: { uppercase: true, weight: 800, tracking: "-0.01em" },
  },

  marcas: [
    { nombre: "abre", que: "Las capas se separan y la cámara se aleja para ver la pila." },
    {
      nombre: "capas",
      que: "La cámara empieza a bajar de cerca por la pila; cada capa recibe su nota por turno, repartidas hasta «cierra».",
    },
    { nombre: "cierra", que: "Se ven todas las capas con sus notas; después se cierran de golpe." },
    { nombre: "titulo", que: "El dispositivo se levanta y entra el título." },
    { nombre: "cierre", que: "Empieza el acercamiento final." },
  ],
  parametros: [
    {
      nombre: "capas",
      que: "De 3 a 6 capas, de arriba abajo. Cada una: nombre (18 letras), detalle opcional (28 letras) y tipo: cristal, pantalla, marco, placa, bateria, bobina o tapa.",
      ejemplo:
        '[{"nombre":"Cristal","detalle":"templado, 0,6 mm","tipo":"cristal"},{"nombre":"Pantalla","detalle":"OLED de 6,1 pulgadas","tipo":"pantalla"},{"nombre":"Placa base","detalle":"el cerebro del móvil","tipo":"placa"},{"nombre":"Batería","detalle":"4 500 mAh","tipo":"bateria"},{"nombre":"Carcasa","detalle":"aluminio reciclado","tipo":"tapa"}]',
    },
    {
      nombre: "marca",
      que: "Nombre que se lee en la pantalla y grabado en la carcasa. Puede ir vacío.",
      ejemplo: "ORBE",
    },
  ],
  ejemplo: {
    titulo: "Cinco capas,\nun móvil",
    subtitulo: "Lo que hay entre el cristal y tu mano.",
    capas: [
      { nombre: "Cristal", detalle: "templado, 0,6 mm", tipo: "cristal" },
      { nombre: "Pantalla", detalle: "OLED de 6,1 pulgadas", tipo: "pantalla" },
      { nombre: "Placa base", detalle: "el cerebro del móvil", tipo: "placa" },
      { nombre: "Batería", detalle: "4 500 mAh", tipo: "bateria" },
      { nombre: "Carcasa", detalle: "aluminio reciclado", tipo: "tapa" },
    ],
    marca: "ORBE",
  },
};
