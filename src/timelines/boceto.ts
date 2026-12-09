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
  type Vec3,
} from "./shared";

/**
 * Boceto — the shared GSAP timeline of the "boceto" format: a pencil draws
 * an object on a sheet of paper under a desk lamp; the circles of the drawing
 * lift off the paper, the object grows inside them in bare clay, its colour
 * climbs over it as the studio lights come on, and the camera settles on it
 * for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type BocetoRing = {
  /** A circle of the drawing; it lies on the paper until it lifts. */
  group: Transform & { visible: boolean };
  /** The height it climbs to. */
  height: number;
};

export type BocetoThree = SceneLens & {
  camera: ShotCameraHandle;
  shots: {
    /** The whole sheet from above. */
    sheet: Shot;
    /** Closer, over the side view as it is drawn. */
    draw: Shot;
    /** Down the sheet with the pencil, to the view from above. */
    plan: Shot;
    /** Down to where the object rises. */
    rise: Shot;
    /** Round it, low, as the colour climbs. */
    turn: Shot;
    /** The object with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  /**
   * The drawing and its pencil. `progress`: 0 = blank paper, 1 = finished (the
   * pencil's tip follows the line). `away`: 0 = the pencil is on the line,
   * 1 = it has been put down beside the sheet.
   */
  sketch: { progress: number; away: number };
  /** Bottom first. */
  rings: BocetoRing[];
  /** How visible the rings are once they are in the air. */
  ringInk: { opacity: number };
  ringInkOn: number;
  /** Everything under these heights is shown: the bare clay, the finished coat. */
  clay: { constant: number };
  coat: { constant: number };
  /** The height that shows all of it. */
  full: number;
  /** The desk lamp. */
  lamp: { intensity: number } | null;
  lampOn: number;
  /** The studio's lights from behind, and its reflections. */
  rims: { intensity: number };
  rimsOn: number;
  studio: { environmentIntensity: number };
  studioOn: number;
  /** A lamp's own light, when the object is one. */
  glow: { level: number } | null;
  /** Rotation of the studio's reflections (three.js `scene.environmentRotation`). */
  lights: Vec3;
  /** Steam, dust: seconds of the video. */
  clock: { time: number };
};

export type BocetoRefs = SceneRefs<BocetoThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type BocetoCues = {
  /** The pencil starts. */
  traza: number;
  /** The circles lift off the paper. */
  levanta: number;
  /** The colour climbs over the object. */
  color: number;
  /** The title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

export type BocetoOptions = BuildOptions<BocetoCues>;

export const BOCETO_CUES: BocetoCues = {
  traza: 0.3,
  levanta: 3.1,
  color: 4.9,
  titulo: 6.5,
  cierre: 7.6,
};

export const resolveBocetoTiming = (options: Pick<BocetoOptions, "cues" | "duration">) => {
  const cues = { ...BOCETO_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.traza = Math.max(0.1, cues.traza);
  cues.levanta = Math.max(cues.traza + 1.6, cues.levanta);
  cues.color = Math.max(cues.levanta + 1.3, cues.color);
  cues.titulo = Math.max(cues.color + 1.1, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 0.8, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 1.4, cues.cierre + 0.8);
  return { cues, duration };
};

const all = (scope: ParentNode | null, name: string): Element[] =>
  scope ? Array.from(scope.querySelectorAll(`[data-mf="${name}"]`)) : [];

export const buildBoceto = (tl: gsap.core.Timeline, refs: BocetoRefs, options: BocetoOptions): void => {
  const { look } = options;
  const { cues, duration } = resolveBocetoTiming(options);
  const { post } = look;

  tl.addLabel("intro", 0)
    .addLabel("traza", cues.traza)
    .addLabel("levanta", cues.levanta)
    .addLabel("color", cues.color)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  const climb = Math.min(1.15, (cues.color - cues.levanta) * 0.8);

  // The measurements of the drawing, now on the object itself: the note
  // arrives when it tops out and leaves before the title.
  const notes = all(refs.dom.scope, "callout");
  if (notes.length) tl.set(notes, { autoAlpha: 0 }, 0);
  if (three) {
    notes.forEach((note, index) => {
      addCallout(tl, note, cues.levanta + 0.22 + climb * 0.9 + index * 0.3, cues.titulo - 0.3);
    });
  }

  if (three) {
    const { shots } = three;
    const drawn = cues.levanta - 0.2;
    const coated = cues.color + Math.min(1.15, (cues.titulo - cues.color) * 0.75);

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken move: over the sheet, in on the drawing and down
    // it with the pencil, down to the desk as the object rises, round it
    // while it is coated, back for the title.
    const move = cameraMove(
      three.camera,
      [
        { at: 0, shot: shots.sheet },
        { at: cues.traza + (drawn - cues.traza) * 0.3, shot: shots.draw },
        { at: cues.traza + (drawn - cues.traza) * 0.74, shot: shots.plan },
        { at: cues.levanta + Math.min(1.25, (cues.color - cues.levanta) * 0.7), shot: shots.rise },
        { at: coated - 0.1, shot: shots.turn },
        { at: Math.min(cues.cierre, cues.titulo + 1), shot: shots.wide },
        { at: Math.max(duration, cues.titulo + 1.6), shot: shots.close },
      ],
      { drift: 0.008 },
    );
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // TRAZA — the drawing. A hand starts slowly and ends slowly.
    tl.fromTo(
      three.sketch,
      { progress: 0 },
      { progress: 1, duration: drawn - cues.traza, ease: "sine.inOut" },
      "traza",
    );
    // Done, the pencil is put down beside the sheet.
    tl.fromTo(three.sketch, { away: 0 }, { away: 1, duration: 0.7, ease: "power2.inOut" }, drawn);

    // Only the desk lamp is on: the studio waits in the dark.
    tl.set(three.rims, { intensity: 0 }, 0);
    tl.set(three.studio, { environmentIntensity: three.studioOn * 0.3 }, 0);
    tl.set(three.coat, { constant: -0.01 }, 0);
    tl.set(three.clay, { constant: -0.01 }, 0);
    if (three.glow) tl.set(three.glow, { level: 0 }, 0);
    tl.fromTo(three.lights, { y: -0.8 }, { y: 0.7, duration, ease: "sine.inOut" }, 0);

    // LEVANTA — the circles leave the paper, the lowest first, each one
    // overshooting its height a little; the clay grows up inside them.
    three.rings.forEach((ring, index) => {
      const share = three.rings.length > 1 ? index / (three.rings.length - 1) : 0;
      tl.set(ring.group, { visible: false }, 0);
      tl.set(ring.group, { visible: true }, "levanta");
      tl.fromTo(
        ring.group.position,
        { y: 0.004 },
        { y: ring.height, duration: 0.7, ease: "back.out(1.5)" },
        cues.levanta + share * climb * 0.55,
      );
    });
    tl.set(three.ringInk, { opacity: three.ringInkOn }, 0);
    // The room comes up a little with it: bare clay must read as clay.
    tl.to(
      three.studio,
      { environmentIntensity: three.studioOn * 0.62, duration: 0.9, ease: "power2.out" },
      "levanta",
    );
    tl.to(
      three.clay,
      { constant: three.full, duration: climb, ease: "power2.inOut" },
      cues.levanta + 0.22,
    );

    // COLOR — the coat climbs over the clay, the pencil lines go with it,
    // and the studio wakes up: rims from behind, reflections, the lamp down.
    const wash = coated - cues.color;
    tl.to(three.coat, { constant: three.full, duration: wash, ease: "power2.inOut" }, "color");
    tl.to(three.ringInk, { opacity: 0, duration: wash * 0.9, ease: "power1.in" }, "color");
    tl.to(three.rims, { intensity: three.rimsOn, duration: 0.9, ease: "power2.out" }, cues.color + 0.15);
    tl.to(
      three.studio,
      { environmentIntensity: three.studioOn, duration: 1.1, ease: "power2.out" },
      cues.color + 0.1,
    );
    if (three.lamp) {
      tl.set(three.lamp, { intensity: three.lampOn }, 0);
      tl.to(three.lamp, { intensity: three.lampOn * 0.55, duration: 1.2, ease: "power2.inOut" }, "color");
    }
    if (three.glow) {
      // A lamp is finished when it is lit.
      tl.to(three.glow, { level: 1, duration: 0.5, ease: "rough({ strength: 1.4, points: 9, randomize: false })" }, coated - 0.1);
    }
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 2.2, duration: 0.15, ease: "power2.out" },
        coated - 0.05,
      ).to(three.bloom, { intensity: post.bloom.intensity, duration: 1, ease: "power2.inOut" }, coated + 0.1);
    }
  }

  addTitle(tl, refs.dom, look, "titulo");
};
