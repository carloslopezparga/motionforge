import { boceto } from "./boceto";
import { datos } from "./datos";
import { explotada } from "./explotada";
import { maqueta } from "./maqueta";
import { pasos } from "./pasos";
import { producto } from "./producto";
import { revelado } from "./revelado";
import type { FormatMeta } from "./types";

export type { Colors, FormatMeta, Lightformer, Look, LookPatch, Narrador, Palette } from "./types";
export { contrast, mix, patchLook, resolveLookColor, resolvePalette } from "./palette";

/**
 * Register new formats here. The order is the order shown in /galeria.
 * One file per format in this folder (scripts list the folder to find them).
 */
export const FORMATS = {
  revelado,
  producto,
  datos,
  explotada,
  boceto,
  maqueta,
  pasos,
} as const satisfies Record<string, FormatMeta>;

export type FormatId = keyof typeof FORMATS;

export const FORMAT_IDS = Object.keys(FORMATS) as [FormatId, ...FormatId[]];

export const DEFAULT_FORMAT: FormatId = "revelado";

export const isFormatId = (value: string): value is FormatId => value in FORMATS;

/** "producto" → "Producto": the id of the 9:16 Remotion composition. */
export const compositionId = (id: string, horizontal = false): string =>
  `${id.charAt(0).toUpperCase()}${id.slice(1)}${horizontal ? "Horizontal" : ""}`;
