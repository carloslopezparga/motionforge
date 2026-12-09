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
import { PRODUCTO_NOTAS, PRODUCTO_NOTA_MAX, PRODUCTOS } from "../formats/producto";
import type { LookPatch } from "../formats/types";
import type { VoiceTrack } from "./lib/voice";

export const NARRADORES = ["epico", "cercano", "energico"] as const;
export type Narrador = (typeof NARRADORES)[number];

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
 *    /galeria copies). Pass it with `--props` or in the script header.
 */
export type VideoExtras = { voz?: VoiceTrack | null; ajustes?: LookPatch | null };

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

export const FPS = 30;
/** Length of a reel that has no voice yet, in seconds. */
export const SILENT_SECONDS = 9;
/** Seconds the picture holds after the voice ends. */
export const VOICE_TAIL_SECONDS = 1.4;
