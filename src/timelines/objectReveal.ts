import {
  addGrain,
  addGrainLoop,
  addTitle,
  type BuildOptions,
  type SceneRefs,
  type SceneRig,
  type Transform,
  type Vec3,
} from "./shared";

/**
 * ObjectReveal — the shared GSAP timeline of the "revelado" format.
 *
 * The SAME function builds the animation for:
 *   - the web   (played by `useGSAP`, alone or scrubbed with ScrollTrigger)
 *   - the video (seeked to `frame / fps` on every Remotion frame)
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type ObjectRevealThree = SceneRig & {
  /** The whole sculpture. */
  object: Transform;
  coreMaterial: { emissiveIntensity: number };
  innerLight: { intensity: number } | null;
  /** `precess` turns forever, `tilt` is animated when the ring assembles. */
  rings: { precess: Transform; tilt: Transform }[];
  sparks: Transform;
};

export type ObjectRevealRefs = SceneRefs<ObjectRevealThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type ObjectRevealCues = {
  /** The rings burst out of the core. */
  forma: number;
  /** The title enters. */
  titulo: number;
  /** Everything settles. */
  cierre: number;
};

export type ObjectRevealOptions = BuildOptions<ObjectRevealCues>;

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

/**
 * Materials of the sculpture. They belong to the format, not to the video:
 * the glow takes `colorPrincipal` and the rings `colorSecundario`.
 */
export const OBJECT_REVEAL_MATERIAL = {
  core: {
    color: "#8a6f60",
    roughness: 0.3,
    metalness: 1,
    clearcoat: 0,
    /** Peak emissive intensity reached when the core is "hot". >1 blooms. */
    emissivePeak: 5.5,
    /** Emissive intensity the core settles at. */
    emissiveRest: 0.75,
  },
  rings: { roughness: 0.22, metalness: 1 },
  /** `intensity` multiplies the main colour; above 1 the sparks bloom. */
  sparks: { intensity: 5, count: 90 },
  /** Light emitted by the core onto the rings (three.js units). */
  innerLight: 26,
} as const;

/** Bloom multiplier at the "forma" hit. */
const BLOOM_HIT = 2.4;
/** Full turns the object makes every 8 seconds. */
const TURNS = 0.6;

const TAU = Math.PI * 2;

/** Constant angular speeds (rad/s) so the intro can hand over to the idle loop. */
const SPEEDS = {
  object: (TURNS * TAU) / 8,
  rings: [0.34, -0.27, 0.21],
  sparks: (-(TURNS * TAU) / 8) * 0.35,
};

export const resolveObjectRevealTiming = (
  options: Pick<ObjectRevealOptions, "cues" | "duration">,
) => {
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
  const { look } = options;
  const { cues, duration } = resolveObjectRevealTiming(options);
  const { motion, post } = look;
  const material = OBJECT_REVEAL_MATERIAL;

  tl.addLabel("intro", 0)
    .addLabel("forma", cues.forma)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  if (three) {
    const w = SPEEDS;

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
    addGrain(tl, three.grain, duration);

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
          intensity: post.bloom.intensity * BLOOM_HIT,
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

  addTitle(tl, refs.dom, look, "titulo");
};

/**
 * Web only: an endless loop that takes over when the intro ends, at the same
 * angular speeds, so the hero keeps breathing. Videos don't need it — their
 * main timeline already covers the full duration.
 */
export const buildObjectRevealIdle = (
  tl: gsap.core.Timeline,
  refs: ObjectRevealRefs,
): void => {
  const three = refs.three;
  if (!three) return;
  const w = SPEEDS;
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
  addGrainLoop(tl, three.grain);
};
