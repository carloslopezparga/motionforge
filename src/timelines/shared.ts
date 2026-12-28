import type { Look, Palette } from "../formats/types";

/**
 * Pieces every `buildX(tl, refs, options)` in this folder shares.
 *
 * Rules for every builder (they are what keeps web and video identical):
 *   1. Only add tweens to the `tl` you receive. Never call gsap.to() on its own,
 *      never play/seek/kill the timeline — the caller owns the clock.
 *   2. No randomness, no Date, no callbacks with side effects: the state at
 *      time T must depend on T alone.
 *   3. Tolerate missing refs. On slow phones the canvas is replaced by a
 *      poster, so `refs.three` is null and only the text is animated.
 *   4. Position tweens with labels/cues, not with magic numbers, so the voice
 *      track can move them.
 */

// Structural types on purpose: a timeline only cares that the property it
// tweens exists, not which three.js class owns it.
export type Vec3 = { x: number; y: number; z: number };
export type Transform = { position: Vec3; rotation: Vec3; scale: Vec3 };

/** The lens and the film: what every scene publishes, whatever moves its camera. */
export type SceneLens = {
  bloom: { intensity: number } | null;
  /**
   * Blur size (it reaches the same distance on screen at any render size) and
   * the point of the world the lens is focused on.
   */
  dof: {
    bokehScale: number;
    target?: Vec3 | null;
    /** Tilt-shift band: its centre (-1 bottom … 1 top) and its strength (0–1). */
    tilt?: { focus: number; blur: number } | null;
  } | null;
  /** Film grain. `seed` picks the noise pattern; it is floored in the shader. */
  grain: { seed: number } | null;
};

/** A scene whose camera orbits its subject (<CameraRig>). */
export type SceneRig = SceneLens & {
  /** Rotating it orbits the camera around the subject. */
  cameraOrbit: Transform;
  /** Its position.z is ADDED to the camera distance (0 = framed shot). */
  cameraDolly: Transform;
};

/**
 * A shot: where the camera stands, what it looks at and what its lens does.
 * Scenes filmed shot by shot (<ShotCamera>) publish theirs by name, worked out
 * for the frame's proportions; the timeline decides when each one is reached.
 */
export type Shot = {
  position: readonly [number, number, number];
  /** The point the camera looks at. */
  target: readonly [number, number, number];
  /** Vertical field of view, in degrees. Long lenses (24–34) flatter a subject. */
  fov: number;
  /** The point the lens is focused on. Defaults to `target`. */
  focus?: readonly [number, number, number];
  /** How much the lens blurs, as a multiple of the look's own blur. Default 1. */
  aperture?: number;
};

/** A shot as the camera takes it: plain numbers, so a path can blend them. */
export type Take = {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
  fx: number;
  fy: number;
  fz: number;
  aperture: number;
};

/** The camera of a scene filmed shot by shot. */
export type ShotCameraHandle = { take: (take: Take) => void };

export const takeOf = (shot: Shot): Take => {
  const focus = shot.focus ?? shot.target;
  return {
    px: shot.position[0],
    py: shot.position[1],
    pz: shot.position[2],
    tx: shot.target[0],
    ty: shot.target[1],
    tz: shot.target[2],
    fov: shot.fov,
    fx: focus[0],
    fy: focus[1],
    fz: focus[2],
    aperture: shot.aperture ?? 1,
  };
};

export type SceneDom = {
  kicker: Element | null;
  /** One element per title word; each sits inside an overflow-hidden mask. */
  words: Element[];
  subtitle: Element | null;
  /** Anything else that should arrive after the title (buttons, notes). */
  extras: Element[];
  /** The container itself, for format-specific targets (`[data-mf="…"]`). */
  scope: ParentNode | null;
};

export type SceneRefs<Three> = {
  three: Three | null;
  dom: SceneDom;
};

export type BuildOptions<Cues extends Record<string, number>, Params = undefined> = {
  palette: Palette;
  look: Look;
  cues?: Partial<Cues>;
  /** Total length in seconds. Each format has its own default. */
  duration?: number;
  params?: Params;
};

/** Finds the text targets by their `data-mf` attribute inside a container. */
export const collectSceneDom = (scope: ParentNode | null): SceneDom => {
  if (!scope) {
    return { kicker: null, words: [], subtitle: null, extras: [], scope: null };
  }
  return {
    kicker: scope.querySelector('[data-mf="kicker"]'),
    words: Array.from(scope.querySelectorAll('[data-mf="word"]')),
    subtitle: scope.querySelector('[data-mf="subtitle"]'),
    extras: Array.from(scope.querySelectorAll('[data-mf="extra"]')),
    scope,
  };
};

/**
 * When the beats of a video fall, in seconds: where its voice says the words
 * (it comes in ms) or, without a voice, where somebody has moved them. The
 * ones nobody mentions keep their default.
 */
export const cuesFrom = <Cues extends Record<string, number>>(
  defaults: Cues,
  voz: { cues: Record<string, number> } | null | undefined,
  golpes: Record<string, number> | null | undefined,
): Partial<Cues> => {
  const out: Partial<Cues> = {};
  for (const key of Object.keys(defaults) as (keyof Cues & string)[]) {
    const at = voz ? voz.cues[key] / 1000 : golpes?.[key];
    if (typeof at === "number" && Number.isFinite(at)) out[key] = at as Cues[typeof key];
  }
  return out;
};

/** New grain pattern this many times per second. */
export const GRAIN_RATE = 30;

/**
 * The grain is driven by the timeline too, so a given time always produces
 * the same noise pattern (no flicker between render workers).
 */
export const addGrain = (
  tl: gsap.core.Timeline,
  grain: { seed: number } | null | undefined,
  duration: number,
): void => {
  if (!grain) return;
  tl.fromTo(grain, { seed: 0 }, { seed: duration * GRAIN_RATE, duration, ease: "none" }, 0);
};

/** Endless version, for the idle loop of a web hero. */
export const addGrainLoop = (
  tl: gsap.core.Timeline,
  grain: { seed: number } | null | undefined,
): void => {
  if (!grain) return;
  tl.to(grain, { seed: `+=${GRAIN_RATE * 60}`, duration: 60, ease: "none", repeat: -1 }, 0);
};

/**
 * A number written in an element, for counters. Tween its `value` from the
 * timeline and the text follows:
 *
 *   const counter = counterOf(element, (value) => formatNumber(value), 128);
 *   tl.set(counter, { value: 0 }, 0).to(counter, { value: 128, duration: 2 }, "datos");
 *
 * The text depends on the tweened value alone (no callbacks), so any frame
 * can be rendered on its own. `rest` is what the element shows when no
 * timeline is in charge: its final figure.
 */
export const counterOf = (
  element: Element,
  format: (value: number) => string,
  rest: number,
): { value: number; readonly name: string } => {
  let current = rest;
  return {
    name: "counter",
    get value() {
      return current;
    },
    set value(next: number) {
      current = next;
      const text = format(next);
      // Keep React's own text node when there is one, instead of replacing it.
      const node = element.firstChild;
      if (node && node.nodeType === 3 && !node.nextSibling) {
        if (node.nodeValue !== text) node.nodeValue = text;
      } else {
        element.textContent = text;
      }
    },
  };
};

/**
 * A travel along a list of poses, for a camera that follows something through
 * several shots in one move. Tween its `at` from the timeline: 0 is the first
 * pose, 1 the second, and fractions pass smoothly from one to the next
 * (Catmull-Rom, so the move never turns a corner):
 *
 *   const travel = pathOf(shots, (shot) => {
 *     rig.position.x = shot.x;
 *     dolly.position.z = shot.dolly;
 *   });
 *   tl.fromTo(travel, { at: 0 }, { at: shots.length - 1, duration: 3 }, "datos");
 *
 * Like counterOf, the pose depends on the tweened value alone (no callbacks).
 */
export const pathOf = <Pose extends Record<string, number>>(
  poses: readonly Pose[],
  apply: (pose: Pose) => void,
): { at: number } => {
  const last = poses.length - 1;
  const keys = Object.keys(poses[0] ?? {}) as (keyof Pose)[];
  let current = 0;
  return {
    get at() {
      return current;
    },
    set at(next: number) {
      current = next;
      if (last < 0) return;
      const index = Math.min(Math.max(0, last - 1), Math.max(0, Math.floor(next)));
      const t = Math.min(1, Math.max(0, next - index));
      const before = poses[Math.max(0, index - 1)];
      const from = poses[index];
      const to = poses[Math.min(last, index + 1)];
      const after = poses[Math.min(last, index + 2)];
      const pose = {} as Record<keyof Pose, number>;
      for (const key of keys) {
        const [a, b, c, d] = [before[key], from[key], to[key], after[key]];
        pose[key] =
          0.5 *
          (2 * b +
            (c - a) * t +
            (2 * a - 5 * b + 4 * c - d) * t * t +
            (3 * b - a - 3 * c + d) * t * t * t);
      }
      apply(pose as Pose);
    },
  };
};

const TAKE_KEYS: (keyof Take)[] = [
  "px",
  "py",
  "pz",
  "tx",
  "ty",
  "tz",
  "fov",
  "fx",
  "fy",
  "fz",
  "aperture",
];

/**
 * One unbroken camera move through a list of shots, each reached at its own
 * second. Tween its `time` over the whole video with no ease and the camera
 * is where it should be at every instant:
 *
 *   const move = cameraMove(camera, [
 *     { at: 0, shot: shots.street },
 *     { at: cues.destaca, shot: shots.hero },
 *     { at: duration, shot: shots.wide },
 *   ]);
 *   tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);
 *
 * Between two shots every value follows a smooth curve that never overshoots:
 * the camera slows down only where it changes direction, and two equal shots
 * in a row are a hold. The focus point and the aperture travel with the rest,
 * so a change of focus is just a shot with another `focus`.
 *
 * `drift` adds the slow sway of a hand-held camera (in world units), so the
 * picture is never perfectly still. Like every handle here, the pose depends
 * on the tweened value alone.
 */
export const cameraMove = (
  camera: ShotCameraHandle,
  keys: readonly { at: number; shot: Shot }[],
  options: { drift?: number } = {},
): { time: number; readonly name: string; readonly stops: readonly number[] } => {
  const ordered = [...keys].sort((a, b) => a.at - b.at);
  const times = ordered.map((key) => key.at);
  const takes = ordered.map((key) => takeOf(key.shot));
  const last = takes.length - 1;
  const drift = options.drift ?? 0;

  // Slope of each value at each key (monotone cubic): the mean of the slopes
  // on both sides, or none where the value turns round or holds.
  const slopes = takes.map((_, index) => {
    const slope = {} as Take;
    for (const key of TAKE_KEYS) {
      const before =
        index > 0
          ? (takes[index][key] - takes[index - 1][key]) /
            Math.max(1e-4, times[index] - times[index - 1])
          : null;
      const after =
        index < last
          ? (takes[index + 1][key] - takes[index][key]) /
            Math.max(1e-4, times[index + 1] - times[index])
          : null;
      if (before === null) slope[key] = after ?? 0;
      // The move eases out on its last shot instead of stopping dead.
      else if (after === null) slope[key] = before * 0.5;
      else if (before * after <= 0) slope[key] = 0;
      else {
        const mean = (before + after) / 2;
        const limit = 3 * Math.min(Math.abs(before), Math.abs(after));
        slope[key] = Math.sign(mean) * Math.min(Math.abs(mean), limit);
      }
    }
    return slope;
  });

  let current = 0;
  const take = {} as Take;
  return {
    // For whoever draws the timeline (the gallery): what this is and when it gets to each shot.
    name: "camera",
    stops: times,
    get time() {
      return current;
    },
    set time(next: number) {
      current = next;
      if (last < 0) return;
      let index = 0;
      while (index < last - 1 && next >= times[index + 1]) index++;
      const to = Math.min(last, index + 1);
      const span = Math.max(1e-4, times[to] - times[index]);
      const t = Math.min(1, Math.max(0, (next - times[index]) / span));
      const t2 = t * t;
      const t3 = t2 * t;
      for (const key of TAKE_KEYS) {
        take[key] =
          (2 * t3 - 3 * t2 + 1) * takes[index][key] +
          (t3 - 2 * t2 + t) * span * slopes[index][key] +
          (-2 * t3 + 3 * t2) * takes[to][key] +
          (t3 - t2) * span * slopes[to][key];
      }
      if (drift > 0) {
        take.px += drift * Math.sin(next * 0.83 + 1.3);
        take.py += drift * 0.6 * Math.sin(next * 0.61 + 0.4);
        take.pz += drift * 0.5 * Math.sin(next * 0.47 + 2.1);
      }
      camera.take(take);
    },
  };
};

/**
 * Something that runs on its own clock: traffic, falling snow, a blinking
 * beacon. The scene publishes it with a `time` it draws itself from; this
 * makes that time follow the video's, second by second.
 */
export const addClock = (
  tl: gsap.core.Timeline,
  clock: { time: number } | null | undefined,
  duration: number,
): void => {
  if (!clock) return;
  tl.fromTo(clock, { time: 0 }, { time: duration, duration, ease: "none" }, 0);
};

/**
 * A fine label with its leader line (<Callout> in the DOM layer): the dot
 * lands, the line is drawn out of it, the text follows; `until` takes it away.
 */
export const addCallout = (
  tl: gsap.core.Timeline,
  callout: Element | null | undefined,
  at: gsap.Position,
  until?: gsap.Position,
): void => {
  if (!callout) return;
  const dot = callout.querySelector('[data-mf="callout-dot"]');
  const line = callout.querySelector('[data-mf="callout-line"]');
  const text = callout.querySelectorAll('[data-mf="callout-text"]');
  const after = (seconds: number): gsap.Position =>
    typeof at === "number" ? at + seconds : `${at}+=${seconds}`;

  tl.fromTo(callout, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, ease: "none" }, at);
  if (dot) {
    tl.fromTo(
      dot,
      { scale: 0, transformOrigin: "50% 50%" },
      { scale: 1, duration: 0.35, ease: "back.out(2.4)" },
      at,
    );
  }
  if (line) {
    // The line is drawn with pathLength = 1, so its dash is its progress.
    tl.fromTo(
      line,
      { strokeDashoffset: 1 },
      { strokeDashoffset: 0, duration: 0.45, ease: "power2.inOut" },
      after(0.12),
    );
  }
  if (text.length) {
    tl.fromTo(
      text,
      { autoAlpha: 0, x: -10 },
      { autoAlpha: 1, x: 0, duration: 0.4, ease: "power2.out", stagger: 0.08 },
      after(0.4),
    );
  }
  if (until !== undefined) {
    tl.to(callout, { autoAlpha: 0, duration: 0.3, ease: "power1.in" }, until);
  }
};

/**
 * The standard text entrance: kicker first, then the title word by word from
 * behind its mask, the subtitle and whatever is marked `data-mf="extra"`.
 * Plain DOM, so it stays sharp, selectable and indexable.
 */
export const addTitle = (
  tl: gsap.core.Timeline,
  dom: SceneDom,
  look: Look,
  at: gsap.Position = "titulo",
): void => {
  const { kicker, words, subtitle, extras } = dom;
  const after = (seconds: number): gsap.Position =>
    typeof at === "number" ? at + seconds : `${at}+=${seconds}`;

  if (kicker) {
    tl.from(kicker, { autoAlpha: 0, y: 14, duration: 0.6, ease: "power2.out" }, 0.12);
  }
  if (words.length) {
    tl.from(
      words,
      // 140 %: far enough to hide the accent of a capital (Á) below the mask.
      { yPercent: 140, duration: 0.95, ease: look.motion.reveal, stagger: look.motion.stagger },
      at,
    );
  }
  if (subtitle) {
    tl.from(subtitle, { autoAlpha: 0, y: 18, duration: 0.7, ease: "power2.out" }, after(0.5));
  }
  if (extras.length) {
    tl.from(
      extras,
      { autoAlpha: 0, y: 14, duration: 0.6, ease: "power2.out", stagger: 0.08 },
      after(0.8),
    );
  }
};
