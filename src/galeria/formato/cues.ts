import type { FormatId } from "../../formats";
import { BOCETO_CUES, BOCETO_PACE } from "../../timelines/boceto";
import { DATOS_CUES, DATOS_PACE } from "../../timelines/datos";
import { EXPLOTADA_CUES, EXPLOTADA_PACE } from "../../timelines/explotada";
import { MAQUETA_CUES, MAQUETA_PACE } from "../../timelines/maqueta";
import { OBJECT_REVEAL_CUES, OBJECT_REVEAL_PACE } from "../../timelines/objectReveal";
import type { Beats, Pace } from "../../timelines/pace";
import { PASOS_CUES, PASOS_PACE } from "../../timelines/pasos";
import { PRODUCTO_CUES, PRODUCTO_PACE } from "../../timelines/producto";

/** When each [[mark]] falls in the silent preview, in seconds, and how close to each other they can be. */
export type Silent = { cues: Beats; pace: Pace<Beats> };

/** With a voice, the voice decides. */
export const SILENT: Record<FormatId, Silent> = {
  revelado: { cues: OBJECT_REVEAL_CUES, pace: OBJECT_REVEAL_PACE },
  producto: { cues: PRODUCTO_CUES, pace: PRODUCTO_PACE },
  datos: { cues: DATOS_CUES, pace: DATOS_PACE },
  explotada: { cues: EXPLOTADA_CUES, pace: EXPLOTADA_PACE },
  boceto: { cues: BOCETO_CUES, pace: BOCETO_PACE },
  maqueta: { cues: MAQUETA_CUES, pace: MAQUETA_PACE },
  pasos: { cues: PASOS_CUES, pace: PASOS_PACE },
};
