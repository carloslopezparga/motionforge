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
 * Explotada — the shared GSAP timeline of the "explotada" format: a device
 * lies on the table with its screen on; its layers lift apart into a stack,
 * the camera glides down it from close by while a note names each one, pulls
 * back to show them all with their notes, and the device snaps shut and
 * stands up for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type ExplotadaLayer = {
  /** The layer, inside the device. */
  group: Transform;
  /** Its height inside the closed device (the device's own "up"). */
  rest: number;
  /** How far it lifts off its place when the device is open. */
  lift: number;
};

export type ExplotadaThree = SceneLens & {
  camera: ShotCameraHandle;
  /** Where the camera stands at each beat, worked out for the frame's shape. */
  shots: {
    /** The closed device on the table, from close and low. */
    hero: Shot;
    /** The whole stack, just opened. */
    stack: Shot;
    /** One per layer, top first: close on it, the rest out of focus. */
    layers: Shot[];
    /** The whole stack again, with room for every note. */
    summary: Shot;
    /** The device standing, with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  /** Turns the whole device round the vertical (rotation.y). */
  device: Transform;
  /** Lays it down and stands it up, pivoting on its bottom edge (rotation.x, position.z). */
  hinge: Transform;
  /** The two poses: lying on the table with its screen up, and standing. */
  poses: {
    flat: { z: number; tilt: number; turn: number };
    standing: { z: number; tilt: number; turn: number };
  };
  /** The dashed lines up the corners of the open stack; they grow from the table (scale.y). */
  guides: Transform | null;
  /** Top first. */
  layers: ExplotadaLayer[];
  /** The display; null when no layer is a screen. Its resting brightness. */
  screen: { emissiveIntensity: number } | null;
  screenOn: number;
  /** The device's shadow on the table while it lies there, and once it stands. */
  shadowFlat: { opacity: number } | null;
  shadowStand: { opacity: number } | null;
  shadowOn: number;
  /** Rotation of the studio's reflections (three.js `scene.environmentRotation`). */
  lights: Vec3;
  /** Dust adrift in the light: seconds of the video. */
  clock: { time: number };
};

export type ExplotadaRefs = SceneRefs<ExplotadaThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type ExplotadaCues = {
  /** The layers lift apart. */
  abre: number;
  /** The camera starts down the stack: one note per layer until `cierra`. */
  capas: number;
  /** The camera pulls back: every layer with its note; then they snap shut. */
  cierra: number;
  /** The device stands up and the title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

export type ExplotadaOptions = BuildOptions<ExplotadaCues>;

export const EXPLOTADA_CUES: ExplotadaCues = {
  abre: 0.7,
  capas: 1.9,
  cierra: 5.3,
  titulo: 6.7,
  cierre: 7.7,
};

export const resolveExplotadaTiming = (options: Pick<ExplotadaOptions, "cues" | "duration">) => {
  const cues = { ...EXPLOTADA_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.abre = Math.max(0.2, cues.abre);
  cues.capas = Math.max(cues.abre + 0.9, cues.capas);
  cues.cierra = Math.max(cues.capas + 1.8, cues.cierra);
  cues.titulo = Math.max(cues.cierra + 1.1, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 0.8, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 1.3, cues.cierre + 0.8);
  return { cues, duration };
};

const all = (scope: ParentNode | null, name: string): Element[] =>
  scope ? Array.from(scope.querySelectorAll(`[data-mf="${name}"]`)) : [];

export const buildExplotada = (
  tl: gsap.core.Timeline,
  refs: ExplotadaRefs,
  options: ExplotadaOptions,
): void => {
  const { look } = options;
  const { cues, duration } = resolveExplotadaTiming(options);
  const { post } = look;

  tl.addLabel("intro", 0)
    .addLabel("abre", cues.abre)
    .addLabel("capas", cues.capas)
    .addLabel("cierra", cues.cierra)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const scope = refs.dom.scope;
  const notes = all(scope, "callout");
  const three = refs.three;
  const count = three ? three.layers.length : notes.length;

  // The camera reaches each layer in turn between `capas` and `cierra`.
  const stride = (cues.cierra - cues.capas) / Math.max(1, count);
  const beat = (index: number) => cues.capas + (index + 0.62) * stride;
  // All the notes are read together for a moment, then the device snaps shut
  // in time to stand up for the title.
  const onSummary = cues.cierra + Math.min(0.6, (cues.titulo - cues.cierra) * 0.42);
  const snap = Math.max(onSummary + 0.2, cues.titulo - 0.5);
  const shut = snap + 0.42;

  if (three) {
    const { shots, device, hinge } = three;
    const { flat, standing } = three.poses;

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken move: close on the device, back as it opens, down
    // the stack layer by layer, back for all of them, and round to the front.
    const keys: { at: number; shot: Shot }[] = [
      { at: 0, shot: shots.hero },
      { at: Math.min(cues.abre + 1.05, cues.capas + stride * 0.2), shot: shots.stack },
    ];
    shots.layers.forEach((shot, index) => keys.push({ at: beat(index), shot }));
    keys.push({ at: onSummary, shot: shots.summary });
    if (snap - onSummary > 0.3) keys.push({ at: snap, shot: shots.summary });
    keys.push({ at: Math.min(cues.cierre, shut + 1.1), shot: shots.wide });
    keys.push({ at: Math.max(duration, shut + 1.6), shot: shots.close });
    const move = cameraMove(three.camera, keys, { drift: 0.01 });
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // The device lies on the table until it has shut.
    tl.set(hinge.position, { z: flat.z }, 0);
    tl.set(hinge.rotation, { x: flat.tilt }, 0);
    // It is never quite still: it turns a little under the lights.
    tl.fromTo(
      device.rotation,
      { y: flat.turn - 0.07 },
      { y: flat.turn + 0.07, duration: shut, ease: "sine.inOut" },
      0,
    );
    tl.fromTo(
      three.lights,
      { y: -0.7 },
      { y: 0.8, duration, ease: "sine.inOut" },
      0,
    );

    // ABRE — the layers lift apart, the top one first; each overshoots a
    // little and settles.
    three.layers.forEach((layer, index) => {
      const { rest } = layer;
      tl.fromTo(
        layer.group.position,
        { y: rest },
        { y: rest + layer.lift, duration: 0.95, ease: "back.out(1.35)" },
        cues.abre + index * 0.07,
      );
      // CIERRA — and snap back, the bottom one first: a clack, not a glide.
      tl.to(
        layer.group.position,
        { y: rest, duration: 0.36, ease: "power3.in" },
        snap + (count - 1 - index) * 0.015,
      );
    });
    // The guide lines climb with the layers and drop just before they shut.
    if (three.guides) {
      tl.set(three.guides.scale, { y: 0.0001 }, 0);
      tl.to(three.guides.scale, { y: 1, duration: 0.9, ease: "power2.out" }, cues.abre + 0.1);
      tl.to(three.guides.scale, { y: 0.0001, duration: 0.22, ease: "power2.in" }, snap - 0.1);
    }
    // Lying down it has one shadow, standing another.
    if (three.shadowFlat) tl.set(three.shadowFlat, { opacity: three.shadowOn }, 0);
    if (three.shadowStand) tl.set(three.shadowStand, { opacity: 0 }, 0);
    if (three.shadowFlat) {
      // An open stack throws a wider, fainter shadow.
      tl.fromTo(
        three.shadowFlat,
        { opacity: three.shadowOn },
        { opacity: three.shadowOn * 0.55, duration: 0.9, ease: "power2.out" },
        "abre",
      ).to(three.shadowFlat, { opacity: three.shadowOn, duration: 0.36, ease: "power3.in" }, snap);
    }
    if (three.screen) {
      // The display dims while the device is open and comes back with a
      // flash when it shuts.
      tl.fromTo(
        three.screen,
        { emissiveIntensity: three.screenOn },
        { emissiveIntensity: three.screenOn * 0.55, duration: 0.6, ease: "power2.out" },
        "abre",
      )
        .to(three.screen, { emissiveIntensity: three.screenOn * 1.9, duration: 0.08, ease: "power2.out" }, shut)
        .to(three.screen, { emissiveIntensity: three.screenOn, duration: 0.7, ease: "power2.out" }, shut + 0.08);
    }
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 2.4, duration: 0.08, ease: "power2.out" },
        shut,
      ).to(three.bloom, { intensity: post.bloom.intensity, duration: 0.9, ease: "power2.inOut" }, shut + 0.08);
    }

    // TITULO — it stands up and turns to face the camera.
    const rise = Math.max(0.6, Math.min(0.95, cues.cierre - shut));
    tl.to(hinge.position, { z: standing.z, duration: rise, ease: "power3.inOut" }, shut + 0.04);
    tl.to(hinge.rotation, { x: standing.tilt, duration: rise, ease: "power3.inOut" }, shut + 0.04);
    tl.to(device.rotation, { y: standing.turn, duration: rise, ease: "power3.inOut" }, shut + 0.04);
    if (three.shadowFlat) {
      tl.to(three.shadowFlat, { opacity: 0, duration: rise * 0.6, ease: "power2.in" }, shut + 0.04);
    }
    if (three.shadowStand) {
      tl.fromTo(
        three.shadowStand,
        { opacity: 0 },
        { opacity: three.shadowOn, duration: rise * 0.5, ease: "power2.out" },
        shut + 0.04 + rise * 0.5,
      );
    }
    // Standing, it keeps turning a touch until the end.
    tl.to(
      device.rotation,
      { y: standing.turn + 0.1, duration: Math.max(0.5, duration - (shut + 0.04 + rise)), ease: "sine.inOut" },
      shut + 0.04 + rise,
    );
  }

  // The notes: one per layer as the camera reaches it; they stay until the
  // device shuts, so the last wide view shows them all.
  if (!three) {
    // No canvas, nothing to point at.
    if (notes.length) tl.set(notes, { autoAlpha: 0 }, 0);
  } else {
    notes.forEach((note, index) => {
      addCallout(tl, note, Math.max(cues.capas, beat(index) - 0.3), snap - 0.12);
    });
  }

  addTitle(tl, refs.dom, look, "titulo");
};
