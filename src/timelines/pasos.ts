import {
  addCallout,
  addClock,
  addGrain,
  addTitle,
  cameraMove,
  type BuildOptions,
  type SceneLens,
  type SceneRefs,
  type Shot,
  type ShotCameraHandle,
  type Transform,
} from "./shared";

/**
 * Pasos — the shared GSAP timeline of the "pasos" format: the treads of a
 * floating staircase slide out of a concrete wall one by one as each step is
 * named, the LED under each one comes on and washes the wall, the camera
 * climbs with them and, at the top, the goal lights up for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

/** Something with a light the timeline can dim: 0 is off, 1 fully on. */
type Dimmer = { level: number };

export type PasosStep = {
  /** The tread. Its resting pose: fully out of the wall. */
  group: Transform;
  /** How far into the wall it waits before its turn. */
  inWall: number;
  /** The strip under its edge, the light it throws and its wash on the wall: one handle. */
  led: Dimmer;
};

export type PasosThree = SceneLens & {
  camera: ShotCameraHandle;
  /** Where the camera stands at each beat, worked out for the frame's shape. */
  shots: {
    /** At the foot of the stair, before anything comes out. */
    open: Shot;
    /** One per step: where the camera is when that step is named. */
    steps: Shot[];
    /** In front of the goal, from a little below. */
    goal: Shot;
    /** The whole stair, with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  steps: PasosStep[];
  /** The landing at the top, which comes out of the wall on "meta". */
  landing: { group: Transform; inWall: number };
  /** The ring of light of the goal, its light and its glow on the wall. */
  goal: Dimmer;
  /** The ring itself: it turns slowly once it is lit. */
  ring: Transform;
  /** The lights in the floor along the foot of the wall. */
  floor: Dimmer[];
  /** Dust in the light: seconds of the video. */
  clock: { time: number };
};

export type PasosRefs = SceneRefs<PasosThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type PasosCues = {
  /** The treads start coming out; each step gets its note in turn. */
  pasos: number;
  /** The landing comes out and the goal lights up. */
  meta: number;
  /** The camera pulls back and the title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

export type PasosOptions = BuildOptions<PasosCues>;

export const PASOS_CUES: PasosCues = {
  pasos: 0.35,
  meta: 5.3,
  titulo: 6.5,
  cierre: 8.1,
};

/** How long a tread takes to slide out. */
const SLIDE = 0.75;
/** A tread shoots a little past its depth and settles back. */
const SLIDE_EASE = "back.out(1.5)";
/** Level the LED of a step that has been named drops to while the next one speaks. */
const PAST = 0.55;

export const resolvePasosTiming = (
  options: Pick<PasosOptions, "cues" | "duration">,
) => {
  const cues = { ...PASOS_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.pasos = Math.max(0.1, cues.pasos);
  cues.meta = Math.max(cues.pasos + 2.4, cues.meta);
  cues.titulo = Math.max(cues.meta + 1, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(
    options.duration ?? cues.cierre + 1.1,
    cues.cierre + 0.8,
  );
  return { cues, duration };
};

export const buildPasos = (
  tl: gsap.core.Timeline,
  refs: PasosRefs,
  options: PasosOptions,
): void => {
  const { look } = options;
  const { cues, duration } = resolvePasosTiming(options);
  const { post } = look;

  tl.addLabel("intro", 0)
    .addLabel("pasos", cues.pasos)
    .addLabel("meta", cues.meta)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const scope = refs.dom.scope;
  const notes = scope
    ? Array.from(scope.querySelectorAll('[data-mf="callout"]'))
    : [];
  const three = refs.three;
  const count = three ? three.steps.length : notes.length;

  // Each step is named in turn between `pasos` and `meta`.
  const stride = (cues.meta - cues.pasos) / Math.max(1, count);
  const beat = (index: number) => cues.pasos + (index + 0.3) * stride;
  // When the camera is on each tread, and when it moves on.
  const arrive = Math.min(0.3, stride * 0.25);
  const leave = (index: number) => beat(index) + stride * 0.7;
  // The camera stays on the goal until it pulls back for the title.
  const back = Math.max(cues.meta + 0.7, cues.titulo - 0.45);
  const onGoal = cues.meta + Math.min(0.75, (back - cues.meta) * 0.6);
  const onWide = Math.min(cues.cierre, cues.titulo + 0.9);

  if (three) {
    const { shots } = three;

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken climb: at the foot of the wall, up beside each
    // tread as it is named, in front of the goal, and back for the title.
    const keys: { at: number; shot: Shot }[] = [{ at: 0, shot: shots.open }];
    // It reaches each tread as it settles and holds there while its note is
    // read; then it climbs on to the next one in one quick move.
    shots.steps.forEach((shot, index) => {
      keys.push({ at: beat(index) + arrive, shot });
      if (leave(index) - (beat(index) + arrive) > 0.25)
        keys.push({ at: leave(index), shot });
    });
    keys.push({ at: onGoal, shot: shots.goal });
    if (back - onGoal > 0.3) keys.push({ at: back, shot: shots.goal });
    keys.push({ at: onWide, shot: shots.wide });
    keys.push({ at: Math.max(duration, onWide + 0.5), shot: shots.close });
    const move = cameraMove(three.camera, keys, { drift: 0.02 });
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // INTRO — the lights in the floor come on one after another; already
    // glowing on the first frame, which is what a reel is judged by.
    three.floor.forEach((light, index) => {
      tl.fromTo(
        light,
        { level: 0.4 },
        {
          level: 1,
          duration: 0.24,
          ease: "rough({ strength: 2, points: 6, randomize: false })",
        },
        0.06 + index * 0.1,
      );
    });

    // PASOS — each tread slides out of the wall just before its step is
    // named; its LED comes on as it is, and the one before steps back.
    three.steps.forEach((step, index) => {
      const at = beat(index);
      tl.fromTo(
        step.group.position,
        { z: -step.inWall },
        { z: 0, duration: SLIDE, ease: SLIDE_EASE },
        Math.max(0, at - SLIDE * 0.6),
      );
      // The first one already glows on the first frame: it is what the
      // opening shot looks at.
      tl.fromTo(
        step.led,
        { level: index === 0 ? 0.35 : 0 },
        { level: 1, duration: 0.3, ease: "back.out(2.6)" },
        at,
      );
      const next = index + 1 < count ? beat(index + 1) : cues.meta;
      tl.to(
        step.led,
        { level: PAST, duration: 0.5, ease: "power2.inOut" },
        next,
      );
    });

    // META — the landing comes out, the goal lights up and every step with it.
    const { landing } = three;
    tl.fromTo(
      landing.group.position,
      { z: -landing.inWall },
      { z: 0, duration: SLIDE, ease: SLIDE_EASE },
      Math.max(0, cues.meta - SLIDE * 0.7),
    );
    tl.fromTo(
      three.goal,
      { level: 0 },
      { level: 1, duration: 0.35, ease: "back.out(2)" },
      "meta",
    );
    three.steps.forEach((step, index) => {
      tl.to(
        step.led,
        { level: 1, duration: 0.4, ease: "power2.out" },
        `meta+=${0.12 + index * 0.06}`,
      );
    });
    tl.fromTo(
      three.ring.rotation,
      { y: -0.5 },
      {
        y: 0.35,
        duration: Math.max(0.5, duration - cues.meta),
        ease: "power1.out",
      },
      "meta",
    );
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        {
          intensity: post.bloom.intensity * 2.2,
          duration: 0.14,
          ease: "power2.out",
        },
        "meta",
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1, ease: "power2.inOut" },
        "meta+=0.14",
      );
    }
  }

  // The notes: one per step as its tread lights. Each leaves as the camera
  // climbs on (it would be cut by the edge of the frame): one at a time.
  if (!three) {
    if (notes.length) tl.set(notes, { autoAlpha: 0 }, 0);
  } else {
    notes.forEach((note, index) => {
      addCallout(tl, note, beat(index) - 0.1, leave(index) - 0.05);
    });
  }

  // The line over the title arrives a moment before it.
  const lead = scope?.querySelector('[data-mf="antetitulo"]');
  if (lead) {
    tl.from(
      lead,
      { autoAlpha: 0, x: -18, duration: 0.6, ease: "power2.out" },
      "titulo-=0.15",
    );
  }

  addTitle(tl, refs.dom, look, "titulo");
};
