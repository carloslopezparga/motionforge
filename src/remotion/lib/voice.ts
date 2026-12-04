import type { Caption } from "@remotion/captions";
import { staticFile } from "remotion";

/**
 * What `npm run voz` + `npm run subtitulos` leave in public/audio/<guion>.json.
 * Times are milliseconds from the start of the audio file.
 */
export type VoiceTrack = {
  guion: string;
  narrador: string;
  /** Path inside /public, e.g. "audio/demo.wav". */
  audio: string;
  duracionMs: number;
  /** Word-level captions, in @remotion/captions format. */
  captions: Caption[];
  /** `[[nombre]]` marks from the script → start of the next spoken word. */
  cues: Record<string, number>;
};

/** Returns null when the script has no voice yet (the reel then plays silent). */
export const loadVoiceTrack = async (
  guion: string,
  signal?: AbortSignal,
): Promise<VoiceTrack | null> => {
  if (!guion) return null;
  try {
    const response = await fetch(staticFile(`audio/${guion}.json`), { signal });
    if (!response.ok) return null;
    const data = (await response.json()) as VoiceTrack;
    if (!data.audio || !Array.isArray(data.captions)) return null;
    return data;
  } catch (error) {
    if (signal?.aborted) throw error;
    return null;
  }
};
