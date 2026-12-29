import type { Quality } from "../scenes/parts/PostFX";

/**
 * What a visitor gets instead of assuming every device can run the scene:
 *   "3d"     live WebGL canvas
 *   "video"  pre-rendered MP4 of the same timeline (slow phones, no WebGL)
 *   "poster" a still image (reduced motion, data saver)
 */
export type RenderMode = "3d" | "video" | "poster";

export type DeviceTier = {
  mode: RenderMode;
  quality: Quality;
  /** A mouse-like pointer exists: enables the (optional) pointer effect. */
  finePointer: boolean;
  reducedMotion: boolean;
};

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

export const hasWebGL2 = (): boolean => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
};

const MODES: RenderMode[] = ["3d", "video", "poster"];

/** `?modo=3d`: draw it here however long it takes. Without it, a device that cannot keep up gets a recording. */
export const insistsOn3D = () => new URLSearchParams(window.location.search).get("modo") === "3d";

/**
 * Decides once, on the client, before anything heavy is downloaded.
 * Add `?modo=3d`, `?modo=video` or `?modo=poster` to the URL to force a mode
 * (handy for testing the fallbacks on a fast machine).
 */
export const pickDeviceTier = (): DeviceTier => {
  const nav = navigator as NavigatorHints;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 4;
  const phone =
    window.matchMedia("(pointer: coarse)").matches &&
    Math.min(window.screen.width, window.screen.height) < 820;

  const quality: Quality = phone ? "medium" : cores >= 8 ? "high" : "medium";

  const forced = new URLSearchParams(window.location.search).get("modo") as RenderMode | null;
  if (forced && MODES.includes(forced)) {
    return { mode: forced, quality, finePointer, reducedMotion };
  }

  let mode: RenderMode = "3d";
  if (reducedMotion || nav.connection?.saveData) {
    mode = "poster";
  } else if (!hasWebGL2() || (phone && (cores <= 4 || memory <= 3))) {
    mode = "video";
  }

  return { mode, quality, finePointer, reducedMotion };
};

/** One step down when the frame rate drops. `null` = nothing lower left. */
export const lowerQuality = (quality: Quality): Quality | null =>
  quality === "max" || quality === "high" ? "medium" : quality === "medium" ? "low" : null;
