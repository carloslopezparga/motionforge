import { zColor } from "@remotion/zod-types";
import { z } from "zod";
import {
  CONTADORES,
  DATOS_MAX,
  DATOS_MIN,
  ETIQUETA_MAX,
  NOTA_MAX,
  UNIDAD_MAX,
} from "../formats/datos";
import {
  CAPAS_MAX,
  CAPAS_MIN,
  CAPA_DETALLE_MAX,
  CAPA_NOMBRE_MAX,
  CAPA_TIPOS,
  MARCA_MAX,
} from "../formats/explotada";
import { ACABADOS, MEDIDA_MAX, OBJETOS, PLANO_MAX } from "../formats/boceto";
import { ANTETITULO_MAX, DIRECCION_MAX, HORARIO_MAX, LOCALES, ROTULO_MAX } from "../formats/maqueta";
import {
  PASOS_ANTETITULO_MAX,
  PASOS_MAX,
  PASOS_MIN,
  PASO_DETALLE_MAX,
  PASO_NOMBRE_MAX,
} from "../formats/pasos";
import { PRODUCTO_NOTAS, PRODUCTO_NOTA_MAX, PRODUCTOS } from "../formats/producto";
import type { LookPatch } from "../formats/types";
import type { Lang } from "../i18n/lang";
import type { VoiceTrack } from "./lib/voice";

export const NARRADORES = ["epico", "cercano", "energico"] as const;
export type Narrador = (typeof NARRADORES)[number];

/** Languages a scene can write in by itself. */
export const IDIOMAS = ["es", "en"] as const satisfies readonly Lang[];

/**
 * What every format lets you change from the Remotion Studio sidebar (or pass
 * with `--props` when rendering). Each format adds its own fields on top.
 */
export const baseFields = {
  /** Big text. Use "\n" to force a line break. */
  titulo: z.string(),
  /** Line under the title. Leave empty to hide it. */
  subtitulo: z.string(),
  /**
   * Name of the script in guiones/ (without ".md"). Its voice and captions
   * are read from public/audio/<guion>.wav and .json when they exist.
   */
  guion: z.string(),
  /** Voice used by `npm run voz`. Changing it here does not re-record. */
  narrador: z.enum(NARRADORES),
  /**
   * Language of what the scene writes by itself: how a figure is written
   * (12.800 or 12,800), the date on a screen, the word on a button. The texts
   * above and those of each format are shown as they come.
   */
  idioma: z.enum(IDIOMAS),
  /** Main colour: the hero object, the glow, the caption word being spoken. */
  colorPrincipal: zColor(),
  /** Second colour: supporting pieces and lights. */
  colorSecundario: zColor(),
  /** Background colour. The text colour is worked out from it. */
  fondo: zColor(),
  /** Draws Instagram's safe zones on top. For reviewing, not for the final render. */
  guias: z.boolean(),
};

export const baseSchema = z.object(baseFields);
export type BaseInput = z.infer<typeof baseSchema>;

/**
 * Not editable in the Studio:
 *  - `voz` is filled in by calculateMetadata;
 *  - `ajustes` overrides parts of the format's look (what the live tuner in
 *    /galeria copies). Pass it with `--props` or in the script header;
 *  - `golpes` says when the beats of a silent video fall, in seconds:
 *    `{ "titulo": 4.5 }`. With a voice, its words decide.
 */
export type VideoExtras = {
  voz?: VoiceTrack | null;
  ajustes?: LookPatch | null;
  golpes?: Record<string, number> | null;
};

/** Props of the "revelado" format: nothing beyond the common fields. */
export const reveladoSchema = baseSchema;
export type ReveladoProps = BaseInput & VideoExtras;

/** Props of the "producto" format. */
export const productoSchema = z.object({
  ...baseFields,
  /** Which object: a can, a box or a phone. */
  producto: z.enum(PRODUCTOS),
  /** Brand name, printed on the label or shown on the screen. */
  nombre: z.string(),
  /** Small line under the name. */
  eslogan: z.string(),
  /** Small print at the foot of the label (quantity, edition…). */
  detalle: z.string(),
  /** gota | rayo | hoja | estrella | onda | ninguno, or an image in public/. */
  logo: z.string(),
  /** Phones only: inicio | tarjetas | panel, or a screenshot in public/. */
  pantalla: z.string(),
  /** Up to two short notes with a leader line: the close-up's and the last shot's. */
  notas: z.array(z.string().max(PRODUCTO_NOTA_MAX)).max(PRODUCTO_NOTAS),
});
export type ProductoProps = z.infer<typeof productoSchema> & VideoExtras;

/** Props of the "datos" format. */
export const datosSchema = z.object({
  ...baseFields,
  /** One number per tower, left to right. The tallest tower is the biggest number. */
  datos: z.array(z.number().min(0)).min(DATOS_MIN).max(DATOS_MAX),
  /** A short text at the foot of each tower (years, names). May be empty. */
  etiquetas: z.array(z.string().max(ETIQUETA_MAX)).max(DATOS_MAX),
  /** What follows the counter: %, €, k, or a word ("clientes"). */
  unidad: z.string().max(UNIDAD_MAX),
  /** The figure the counter ends on, and the tower that is highlighted. */
  contador: z.enum(CONTADORES),
  /** A short line next to the highlighted tower, with a leader line. May be empty. */
  nota: z.string().max(NOTA_MAX),
});
export type DatosProps = z.infer<typeof datosSchema> & VideoExtras;

/** Props of the "explotada" format. */
export const explotadaSchema = z.object({
  ...baseFields,
  /** The layers of the device, top first. */
  capas: z
    .array(
      z.object({
        /** Its name, as the note next to it says. */
        nombre: z.string().max(CAPA_NOMBRE_MAX),
        /** A second, smaller line. May be left out. */
        detalle: z.string().max(CAPA_DETALLE_MAX).optional(),
        /** What it looks like. */
        tipo: z.enum(CAPA_TIPOS),
      }),
    )
    .min(CAPAS_MIN)
    .max(CAPAS_MAX),
  /** Name on the display and on the battery. May be empty. */
  marca: z.string().max(MARCA_MAX),
});
export type ExplotadaProps = z.infer<typeof explotadaSchema> & VideoExtras;

/** Props of the "boceto" format. */
export const bocetoSchema = z.object({
  ...baseFields,
  /** What is drawn and built. */
  objeto: z.enum(OBJETOS),
  /** How the finished object is coated. */
  acabado: z.enum(ACABADOS),
  /** Lettering next to the height of the drawing. May be empty. */
  alto: z.string().max(MEDIDA_MAX),
  /** Lettering under the view from above. May be empty. */
  ancho: z.string().max(MEDIDA_MAX),
  /** Lettering in the title block of the sheet. May be empty. */
  plano: z.string().max(PLANO_MAX),
});
export type BocetoProps = z.infer<typeof bocetoSchema> & VideoExtras;

/** Props of the "maqueta" format. */
export const maquetaSchema = z.object({
  ...baseFields,
  /** The name on the neon sign of the roof. */
  rotulo: z.string().min(1).max(ROTULO_MAX),
  /** What the shop is: its window and its round sign. */
  local: z.enum(LOCALES),
  /** Whether it rains. */
  lluvia: z.boolean(),
  /** A small line over the title: what the place is. Empty: none. */
  antetitulo: z.string().max(ANTETITULO_MAX),
  /** The label that points at the shop on the way down: where it is. Empty: none. */
  direccion: z.string().max(DIRECCION_MAX),
  /** The second line of that label: when it opens. */
  horario: z.string().max(HORARIO_MAX),
});
export type MaquetaProps = z.infer<typeof maquetaSchema> & VideoExtras;

/** Props of the "pasos" format. */
export const pasosSchema = z.object({
  ...baseFields,
  /** The steps, in order: one tread each. */
  pasos: z
    .array(
      z.object({
        /** What the step is, as its note says it. */
        nombre: z.string().min(1).max(PASO_NOMBRE_MAX),
        /** A second, smaller line. May be left out. */
        detalle: z.string().max(PASO_DETALLE_MAX).optional(),
      }),
    )
    .min(PASOS_MIN)
    .max(PASOS_MAX),
  /** A small line over the title. Empty: none. */
  antetitulo: z.string().max(PASOS_ANTETITULO_MAX),
});
export type PasosProps = z.infer<typeof pasosSchema> & VideoExtras;

export const FPS = 30;
/** Length of a reel that has no voice yet, in seconds. */
export const SILENT_SECONDS = 9;
/** Seconds the picture holds after the voice ends. */
export const VOICE_TAIL_SECONDS = 1.4;
