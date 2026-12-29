/** Under this, it draws fewer pixels. A phone saving battery stays at 30 on purpose. */
const SLOW_FPS = 26;
/** Under this there is nothing to see: a computer that draws 3D with its processor, on a remote desktop for instance. */
const HOPELESS_FPS = 9;
/** How many measures in a row, with as few pixels as possible, before giving up. */
const PATIENCE = 3;

export type Effort = {
  /** Most device pixels per CSS pixel. */
  sharpness: number;
  /** Measures in a row under HOPELESS_FPS that fewer pixels could not help. */
  failures: number;
};

export const FULL_EFFORT: Effort = { sharpness: 2, failures: 0 };

/**
 * What to ask of a device that has just drawn `fps` frames a second on a screen
 * of `density` pixels per CSS pixel. The same object, if nothing changes.
 */
export const keepUp = (effort: Effort, fps: number, density = 2): Effort => {
  const drawn = Math.min(effort.sharpness, Math.max(1, density));
  if (fps < SLOW_FPS && drawn > 1) return { sharpness: Math.max(1, drawn - 0.5), failures: 0 };
  const failures = fps < HOPELESS_FPS ? effort.failures + 1 : 0;
  return failures === effort.failures ? effort : { ...effort, failures };
};

/** Not even with the fewest pixels: better the recording, which any device can play. */
export const givesUp = ({ failures }: Effort) => failures >= PATIENCE;

/** Under this, for a picture that is only there to be looked at, the recording is better at once. */
const SLIDESHOW_FPS = 15;

/** The usual one of these measures is a slideshow. Loading leaves one or two low ones, and they do not count. */
export const isSlideshow = (measures: readonly number[]) =>
  [...measures].sort((a, b) => a - b)[Math.floor(measures.length / 2)] < SLIDESHOW_FPS;
