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

/** Under this, a picture that is only there to be looked at is better recorded, and at once. */
const SLIDESHOW_FPS = 12;
/** How long it has to last, and in how many frames: the first ones, while it loads, are slow everywhere. */
const LONG_ENOUGH_MS = 2500;
const FRAMES_ENOUGH = 6;

/** With the moments in which the last frames were drawn, in ms: is most of it a slideshow? */
export const isSlideshow = (times: readonly number[]) => {
  const last = times.length - 1;
  const long = times.findLastIndex((time) => times[last] - time >= LONG_ENOUGH_MS);
  const from = Math.min(long, last - FRAMES_ENOUGH);
  if (from < 0) return false;
  const gaps = times.slice(from + 1).map((time, i) => time - times[from + i]);
  return gaps.sort((a, b) => a - b)[Math.floor((gaps.length - 1) / 2)] > 1000 / SLIDESHOW_FPS;
};
