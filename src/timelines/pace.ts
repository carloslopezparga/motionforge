/**
 * The beats of a video: the seconds everything in its timeline hangs from. The
 * voice marks them, or somebody moves them by hand; a format says how much
 * time each one needs, and this keeps them in order.
 */
export type Pace<Cues> = {
  /** The least each beat needs after the one before; the first, after the start. In the order of the video. */
  gaps: Cues;
  /** The least the picture holds after the last one. */
  hold: number;
  /** How long it holds when nobody says how long the video is. */
  tail: number;
};

/** The second at which each one falls. */
export type Beats = Record<string, number>;

/** The beats a timeline is built with: in order even if a word of the voice lands oddly. */
export const resolveTiming = <Cues extends Beats>(
  defaults: Cues,
  pace: Pace<Cues>,
  options: { cues?: Partial<Cues>; duration?: number },
): { cues: Cues; duration: number } => {
  const cues: Beats = { ...defaults, ...options.cues };
  let last = 0;
  for (const [name, gap] of Object.entries(pace.gaps)) {
    last = Math.max(last + gap, cues[name]);
    cues[name] = last;
  }
  return { cues: cues as Cues, duration: Math.max(options.duration ?? last + pace.tail, last + pace.hold) };
};

/**
 * Where a beat can go in a video that long, from the earliest to the latest:
 * it waits for the one before, and leaves time for the ones after it, which
 * make way.
 */
export const roomFor = (
  name: string,
  cues: Beats,
  { gaps, hold }: Pace<Beats>,
  duration: number,
): [earliest: number, latest: number] => {
  const names = Object.keys(gaps);
  const index = names.indexOf(name);
  const before = index > 0 ? cues[names[index - 1]] : 0;
  const after = names.slice(index + 1).reduce((total, next) => total + gaps[next], 0);
  // Some formats hold their last picture a little less: where it is now is always good.
  const end = Math.max(duration - hold, cues[names[names.length - 1]]);
  return [before + gaps[name], Math.max(before + gaps[name], end - after)];
};
