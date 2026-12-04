import type { SceneStyle } from "../styles/types";

/**
 * ObjectReveal — the shared GSAP timeline of the example scene.
 *
 * The SAME function builds the animation for:
 *   - the web   (played by `useGSAP`, alone or scrubbed with ScrollTrigger)
 *   - the video (seeked to `frame / fps` on every Remotion frame)
 *
 * Rules for every `buildX(tl, refs, options)` in this folder:
 *   1. Only add tweens to the `tl` you receive. Never call gsap.to() on its own,
 *      never play/seek/kill the timeline — the caller owns the clock.
 *   2. No randomness, no Date, no callbacks with side effects: the state at
 *      time T must depend on T alone.
 *   3. Tolerate missing refs. On slow phones the canvas is replaced by a
 *      poster, so `refs.three` is null and only the text is animated.
 *   4. Position tweens with labels/cues, not with magic numbers, so the voice
 *      track can move them.
 */

// --- Refs contract ----------------------------------------------------------
// Structural types on purpose: the timeline only cares that the property it
// tweens exists, not which three.js class owns it.

type Vec3 = { x: number; y: number; z: number };
type Transform = { position: Vec3; rotation: Vec3; scale: Vec3 };

export type ObjectRevealThree = {
  /** The whole sculpture. */
  object: Transform;
  coreMaterial: { emissiveIntensity: number };
  innerLight: { intensity: number } | null;
  /** `precess` turns forever, `tilt` is animated when the ring assembles. */
  rings: { precess: Transform; tilt: Transform }[];
  sparks: Transform;
  /** Rotating it orbits the camera around the object. */
  cameraOrbit: Transform;
  /** Its position.z is ADDED to the camera distance (0 = framed shot). */
  cameraDolly: Transform;
  bloom: { intensity: number } | null;
  dof: { bokehScale: number } | null;
  /** Film grain. `seed` picks the noise pattern; it is floored in the shader. */
  grain: { seed: number } | null;
};

export type ObjectRevealDom = {
  kicker: Element | null;
  /** One element per title word; each sits inside an overflow-hidden mask. */
  words: Element[];
  subtitle: Element | null;
  /** Anything else that should arrive after the title (buttons, notes). */
  extras: Element[];
};

export type ObjectRevealRefs = {
  three: ObjectRevealThree | null;
  dom: ObjectRevealDom;
};

/** Seconds at which each beat starts. In reels they come from the voice. */
export type ObjectRevealCues = {
  /** The rings burst out of the core. */
  forma: number;
  /** The title enters. */
  titulo: number;
  /** Everything settles. */
  cierre: number;
};

export type ObjectRevealOptions = {
  style: SceneStyle;
  cues?: Partial<ObjectRevealCues>;
  /** Total length in seconds. Defaults to cierre + 2.4 */
  duration?: number;
};

export const OBJECT_REVEAL_CUES: ObjectRevealCues = {
  forma: 1.5,
  titulo: 3.1,
  cierre: 5.6,
};

/** Faster beats for the web hero: nobody waits 3 s for a headline. */
export const OBJECT_REVEAL_WEB_CUES: ObjectRevealCues = {
  forma: 0.45,
  titulo: 0.85,
  cierre: 2.8,
};

/** Length of the web intro in seconds (the fallback MP4s last the same). */
export const OBJECT_REVEAL_WEB_SECONDS = 6;

const TAU = Math.PI * 2;

/** New grain pattern this many times per second. */
const GRAIN_RATE = 30;

/** Constant angular speeds (rad/s) so the intro can hand over to the idle loop. */
const speeds = (style: SceneStyle) => {
  const object = (style.motion.turns * TAU) / 8;
  return {
    object,
    rings: [0.34, -0.27, 0.21],
    sparks: -object * 0.35,
  };
};

export const resolveObjectRevealTiming = (options: ObjectRevealOptions) => {
  const cues = { ...OBJECT_REVEAL_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.forma = Math.max(0.2, cues.forma);
  cues.titulo = Math.max(cues.forma + 0.2, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 2.4, cues.cierre + 1);
  return { cues, duration };
};

export const buildObjectReveal = (
  tl: gsap.core.Timeline,
  refs: ObjectRevealRefs,
  options: ObjectRevealOptions,
): void => {
  const { style } = options;
  const { cues, duration } = resolveObjectRevealTiming(options);
  const { motion, material, post } = style;

  tl.addLabel("intro", 0)
    .addLabel("forma", cues.forma)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  if (three) {
    const w = speeds(style);

    // Life: constant, linear turns for the whole piece.
    tl.to(
      three.object.rotation,
      { y: `+=${w.object * duration}`, duration, ease: "none" },
      0,
    );
    three.rings.forEach((ring, i) => {
      tl.to(
        ring.precess.rotation,
        { y: `+=${w.rings[i % w.rings.length] * duration}`, duration, ease: "none" },
        0,
      );
    });
    tl.to(
      three.sparks.rotation,
      { y: `+=${w.sparks * duration}`, duration, ease: "none" },
      0,
    );
    if (three.grain) {
      // The grain is driven by the timeline too, so a given time always
      // produces the same noise pattern (no flicker between render workers).
      tl.fromTo(
        three.grain,
        { seed: 0 },
        { seed: duration * GRAIN_RATE, duration, ease: "none" },
        0,
      );
    }

    // INTRO — cold, far away and out of focus. The core heats up.
    tl.from(
      three.cameraDolly.position,
      { z: 4.4, duration: cues.titulo + 0.9, ease: motion.camera },
      0,
    );
    tl.from(
      three.cameraOrbit.rotation,
      { y: -0.6, x: 0.2, duration: cues.cierre + 0.8, ease: "power2.out" },
      0,
    );
    tl.from(
      three.object.scale,
      { x: 0.7, y: 0.7, z: 0.7, duration: cues.forma + 1, ease: "power2.out" },
      0,
    );
    tl.fromTo(
      three.coreMaterial,
      { emissiveIntensity: 0 },
      {
        emissiveIntensity: material.core.emissivePeak,
        duration: cues.forma,
        ease: "power2.in",
      },
      0,
    );
    if (three.innerLight) {
      tl.fromTo(
        three.innerLight,
        { intensity: 0 },
        { intensity: material.innerLight * 1.8, duration: cues.forma, ease: "power2.in" },
        0,
      );
    }
    if (three.dof) {
      tl.fromTo(
        three.dof,
        { bokehScale: post.dof.bokehScale * 3.4 },
        { bokehScale: post.dof.bokehScale, duration: cues.forma + 0.9, ease: "power2.out" },
        0,
      );
    }

    // FORMA — the hit. Rings and sparks burst out of the core.
    three.rings.forEach((ring, i) => {
      const at = `forma+=${i * 0.11}`;
      tl.from(
        ring.tilt.scale,
        { x: 0.04, y: 0.04, z: 0.04, duration: 1.15, ease: motion.reveal },
        at,
      );
      tl.from(
        ring.tilt.rotation,
        {
          x: `+=${(i % 2 ? -1 : 1) * 2.4}`,
          z: `+=${1.6 - i * 0.5}`,
          duration: 1.7,
          ease: "power3.out",
        },
        at,
      );
    });
    tl.from(
      three.sparks.scale,
      { x: 0.08, y: 0.08, z: 0.08, duration: 1.9, ease: "expo.out" },
      "forma",
    );
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity * 0.35 },
        {
          intensity: post.bloom.intensity * motion.bloomHit,
          duration: 0.22,
          ease: "power2.out",
        },
        "forma",
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1.5, ease: "power2.inOut" },
        "forma+=0.22",
      );
    }
    tl.to(
      three.coreMaterial,
      { emissiveIntensity: material.core.emissiveRest, duration: 2.2, ease: "power2.out" },
      "forma+=0.3",
    );
    if (three.innerLight) {
      tl.to(
        three.innerLight,
        { intensity: material.innerLight, duration: 2.2, ease: "power2.out" },
        "forma+=0.3",
      );
    }

    // CIERRE — a last, slow push-in so the final hold never goes dead.
    tl.to(
      three.cameraDolly.position,
      { z: -0.45, duration: duration - cues.cierre, ease: "sine.out" },
      "cierre",
    );
  }

  // TEXT — plain DOM, so it stays sharp, selectable and indexable.
  const { kicker, words, subtitle, extras } = refs.dom;
  if (kicker) {
    tl.from(kicker, { autoAlpha: 0, y: 14, duration: 0.6, ease: "power2.out" }, 0.12);
  }
  if (words.length) {
    tl.from(
      words,
      { yPercent: 118, duration: 0.95, ease: motion.reveal, stagger: motion.stagger },
      "titulo",
    );
  }
  if (subtitle) {
    tl.from(
      subtitle,
      { autoAlpha: 0, y: 18, duration: 0.7, ease: "power2.out" },
      "titulo+=0.5",
    );
  }
  if (extras.length) {
    tl.from(
      extras,
      { autoAlpha: 0, y: 14, duration: 0.6, ease: "power2.out", stagger: 0.08 },
      "titulo+=0.8",
    );
  }
};

/**
 * Web only: an endless loop that takes over when the intro ends, at the same
 * angular speeds, so the hero keeps breathing. Videos don't need it — their
 * main timeline already covers the full duration.
 */
export const buildObjectRevealIdle = (
  tl: gsap.core.Timeline,
  refs: ObjectRevealRefs,
  options: Pick<ObjectRevealOptions, "style">,
): void => {
  const three = refs.three;
  if (!three) return;
  const w = speeds(options.style);
  const spin = (target: Vec3, speed: number) => {
    if (speed === 0) return;
    tl.to(
      target,
      {
        y: `+=${Math.sign(speed) * TAU}`,
        duration: TAU / Math.abs(speed),
        ease: "none",
        repeat: -1,
      },
      0,
    );
  };
  spin(three.object.rotation, w.object);
  three.rings.forEach((ring, i) =>
    spin(ring.precess.rotation, w.rings[i % w.rings.length]),
  );
  spin(three.sparks.rotation, w.sparks);
  if (three.grain) {
    tl.to(
      three.grain,
      { seed: `+=${GRAIN_RATE * 60}`, duration: 60, ease: "none", repeat: -1 },
      0,
    );
  }
};

/** Finds the text targets by their `data-mf` attribute inside a container. */
export const collectObjectRevealDom = (scope: ParentNode | null): ObjectRevealDom => {
  if (!scope) {
    return { kicker: null, words: [], subtitle: null, extras: [] };
  }
  return {
    kicker: scope.querySelector('[data-mf="kicker"]'),
    words: Array.from(scope.querySelectorAll('[data-mf="word"]')),
    subtitle: scope.querySelector('[data-mf="subtitle"]'),
    extras: Array.from(scope.querySelectorAll('[data-mf="extra"]')),
  };
};
