import { zColor } from "@remotion/zod-types";
import { z } from "zod";
import { STYLE_IDS } from "../styles";
import type { VoiceTrack } from "./lib/voice";

export const NARRADORES = ["epico", "cercano", "energico"] as const;
export type Narrador = (typeof NARRADORES)[number];

/**
 * Everything you can change from the Remotion Studio sidebar (or pass with
 * `--props` when rendering).
 */
export const reelSchema = z.object({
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
  /** Look of the scene. See /galeria on the website. */
  estilo: z.enum(STYLE_IDS),
  /** Main colour. Leave it empty (null) to use the style's own colour. */
  colorPrincipal: zColor().nullable(),
  /** Draws Instagram's safe zones on top. For reviewing, not for the final render. */
  guias: z.boolean(),
});

export type ReelInput = z.infer<typeof reelSchema>;

/** `voz` is filled in by calculateMetadata; it is not editable in the Studio. */
export type ReelProps = ReelInput & { voz?: VoiceTrack | null };

export const reelDefaults: ReelInput = {
  titulo: "Esto es MotionForge",
  subtitulo: "Una sola timeline para la web y para el vídeo.",
  guion: "demo",
  narrador: "epico",
  estilo: "forja",
  colorPrincipal: null,
  guias: false,
};

export const FPS = 30;
/** Length of a reel that has no voice yet, in seconds. */
export const SILENT_SECONDS = 9;
/** Seconds the picture holds after the voice ends. */
export const VOICE_TAIL_SECONDS = 1.4;
