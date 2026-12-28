import type { FormatId } from "../../../formats";
import { BOCETO_CUES } from "../../../timelines/boceto";
import { DATOS_CUES } from "../../../timelines/datos";
import { EXPLOTADA_CUES } from "../../../timelines/explotada";
import { MAQUETA_CUES } from "../../../timelines/maqueta";
import { OBJECT_REVEAL_CUES } from "../../../timelines/objectReveal";
import { PASOS_CUES } from "../../../timelines/pasos";
import { PRODUCTO_CUES } from "../../../timelines/producto";

/** When each [[mark]] falls in the silent preview, in seconds. With a voice, the voice decides. */
export type Cues = Record<string, number>;

export const SILENT_CUES: Record<FormatId, Cues> = {
  revelado: { ...OBJECT_REVEAL_CUES },
  producto: { ...PRODUCTO_CUES },
  datos: { ...DATOS_CUES },
  explotada: { ...EXPLOTADA_CUES },
  boceto: { ...BOCETO_CUES },
  maqueta: { ...MAQUETA_CUES },
  pasos: { ...PASOS_CUES },
};
