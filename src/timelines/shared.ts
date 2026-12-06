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

/** What every scene publishes besides its own objects. */
export type SceneRig = {
  /** Rotating it orbits the camera around the subject. */
  cameraOrbit: Transform;
  /** Its position.z is ADDED to the camera distance (0 = framed shot). */
  cameraDolly: Transform;
  bloom: { intensity: number } | null;
  /** Blur size. It reaches the same distance on screen at any render size. */
  dof: { bokehScale: number } | null;
  /** Film grain. `seed` picks the noise pattern; it is floored in the shader. */
  grain: { seed: number } | null;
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

/** Voice cues are in ms and may be partial; the timelines want seconds. */
export const cuesFromVoice = <Cues extends Record<string, number>>(
  defaults: Cues,
  voice: Record<string, number> | undefined | null,
): Partial<Cues> => {
  const out: Partial<Cues> = {};
  if (!voice) return out;
  for (const key of Object.keys(defaults) as (keyof Cues & string)[]) {
    if (typeof voice[key] === "number") {
      out[key] = (voice[key] / 1000) as Cues[typeof key];
    }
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
): { value: number } => {
  let current = rest;
  return {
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
