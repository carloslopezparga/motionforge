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
} from "./shared";

/**
 * Maqueta — the shared GSAP timeline of the "maqueta" format: a neighbourhood
 * at night seen from above through the lens of a miniature; its windows and
 * lamps come on, the camera comes down in one move to the pavement in front
 * of the corner shop, the neon on its roof flickers on and the camera settles
 * for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type MaquetaThree = SceneLens & {
  camera: ShotCameraHandle;
  shots: {
    /** The neighbourhood from high up. */
    high: Shot;
    /** Lower and closer, swinging round to the shop's front. */
    over: Shot;
    /** Half way down: above the street. */
    down: Shot;
    /** On the pavement across the street, looking up at the sign. */
    street: Shot;
    /** The shop with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  /** The windows of the district, in groups from left to right. */
  city: { emissiveIntensity: number }[];
  cityOn: number;
  /** Street lamps: the ones that light the scene first, then the glow of the rest. */
  lamps: { level: number }[];
  /** The neon: the round sign by the door and the name on the roof. */
  icon: { level: number };
  sign: { level: number };
  /** Strength of the miniature lens at the start (0–1). */
  tiltOn: number;
  /** Traffic and rain run on it. */
  clock: { time: number };
};

export type MaquetaRefs = SceneRefs<MaquetaThree>;

// --- Timing -----------------------------------------------------------------

export type MaquetaCues = {
  barrio: number;
  baja: number;
  rotulo: number;
  titulo: number;
  cierre: number;
};

export type MaquetaOptions = BuildOptions<MaquetaCues>;

export const MAQUETA_CUES: MaquetaCues = {
  barrio: 0.2,
  baja: 2.3,
  rotulo: 4.9,
  titulo: 6.4,
  cierre: 7.6,
};

export const resolveMaquetaTiming = (options: Pick<MaquetaOptions, "cues" | "duration">) => {
  const cues = { ...MAQUETA_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.barrio = Math.max(0.05, cues.barrio);
  cues.baja = Math.max(cues.barrio + 1.2, cues.baja);
  cues.rotulo = Math.max(cues.baja + 1.6, cues.rotulo);
  cues.titulo = Math.max(cues.rotulo + 0.9, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 0.8, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 1.4, cues.cierre + 0.8);
  return { cues, duration };
};

/** A tube that catches: it stutters before it stays on. */
const FLICKER = "rough({ strength: 2.4, points: 9, randomize: false, clamp: true })";

export const buildMaqueta = (tl: gsap.core.Timeline, refs: MaquetaRefs, options: MaquetaOptions): void => {
  const { look } = options;
  const { cues, duration } = resolveMaquetaTiming(options);
  const { post } = look;

  tl.addLabel("intro", 0)
    .addLabel("barrio", cues.barrio)
    .addLabel("baja", cues.baja)
    .addLabel("rotulo", cues.rotulo)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  if (three) {
    const { shots } = three;
    // The camera lands just before the sign comes on.
    const landed = cues.rotulo - 0.1;
    const descent = landed - cues.baja;

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken crane: a slow drift over the roofs, down and
    // round to the shop's front, low on the pavement as the sign lights, and
    // back a little for the title.
    const move = cameraMove(
      three.camera,
      [
        { at: 0, shot: shots.high },
        { at: cues.baja, shot: shots.over },
        { at: cues.baja + descent * 0.55, shot: shots.down },
        { at: landed, shot: shots.street },
        { at: Math.min(cues.cierre, cues.titulo + 0.9), shot: shots.wide },
        { at: Math.max(duration, cues.titulo + 1.5), shot: shots.close },
      ],
      { drift: 0.01 },
    );
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // BARRIO — night falls on the model: windows block by block, then the
    // lamps one after another. Something is already lit on the first frame.
    three.city.forEach((windows, index) => {
      tl.fromTo(
        windows,
        { emissiveIntensity: three.cityOn * 0.3 },
        { emissiveIntensity: three.cityOn, duration: 0.55, ease: "power2.out" },
        cues.barrio + index * 0.24,
      );
    });
    three.lamps.forEach((lamp, index) => {
      tl.fromTo(
        lamp,
        { level: 0.3 },
        { level: 1, duration: 0.24, ease: "rough({ strength: 2, points: 6, randomize: false })" },
        cues.barrio + 0.15 + index * 0.13,
      );
    });

    // BAJA — the lens of the miniature opens up as the camera nears the
    // street: at eye level it is a place, not a model.
    const tilt = three.dof?.tilt;
    if (tilt) {
      tl.fromTo(
        tilt,
        { blur: three.tiltOn },
        { blur: 0, duration: descent * 0.75, ease: "power2.in" },
        cues.baja + descent * 0.2,
      );
    }

    // RÓTULO — the round sign catches first, then the name on the roof.
    tl.set(three.icon, { level: 0 }, 0);
    tl.set(three.sign, { level: 0 }, 0);
    tl.to(three.icon, { level: 1, duration: 0.3, ease: FLICKER }, cues.rotulo - 0.32);
    tl.to(three.sign, { level: 1, duration: 0.55, ease: FLICKER }, "rotulo");
    if (three.bloom) {
      const at = cues.rotulo + 0.5;
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 1.7, duration: 0.14, ease: "power2.out" },
        at,
      );
      tl.to(three.bloom, { intensity: post.bloom.intensity, duration: 1, ease: "power2.out" }, at + 0.14);
    }
  }

  // The fine print. The label rides the descent and is gone before the sign
  // comes on; the line over the title arrives a beat before it.
  const find = (name: string): Element | null => refs.dom.scope?.querySelector(`[data-mf="${name}"]`) ?? null;
  const landing = cues.rotulo - 0.1;
  addCallout(tl, find("callout"), cues.baja + (landing - cues.baja) * 0.14, cues.rotulo - 0.55);
  const kicker = find("antetitulo");
  if (kicker) {
    tl.from(kicker, { autoAlpha: 0, x: -18, duration: 0.6, ease: "power2.out" }, "titulo-=0.15");
  }

  addTitle(tl, refs.dom, look, "titulo");
};
