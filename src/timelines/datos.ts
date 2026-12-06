import {
  addGrain,
  addTitle,
  counterOf,
  pathOf,
  type BuildOptions,
  type SceneRefs,
  type SceneRig,
  type Transform,
} from "./shared";

/**
 * Datos — the shared GSAP timeline of the "datos" format: a row of towers
 * rises one by one to the height of its number while a counter keeps the
 * score, the tower that matters lights up, and the camera pulls back for the
 * title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type DatosTower = {
  /** The tower. Its resting pose: standing on the ground at full height. */
  group: Transform;
  /** How far under the ground it waits before it rises. */
  depth: number;
  /** The material of its walls: its windows are the emissive part. */
  windows: { emissiveIntensity: number };
  /** Brightness of its windows once they are fully on. */
  windowsOn: number;
  /** The patch of shade at its feet. */
  shadow: { opacity: number };
  /** The lit band on its roof; only highlighted towers have one. */
  crown: { emissiveIntensity: number } | null;
  highlighted: boolean;
};

/**
 * A place for the camera: where its rig stands (`cameraOrbit.position`, 0 = on
 * the framed shot's target) and how far it has come in (`cameraDolly.position.z`,
 * 0 = the framed shot's distance, negative = closer).
 */
export type CameraShot = { x: number; y: number; z: number; dolly: number };

export type DatosThree = SceneRig & {
  /** One per number, left to right. */
  towers: DatosTower[];
  /** Brightness of a crown once it is on. */
  crownOn: number;
  /** Camera distance of the framed shot: dolly moves are fractions of it. */
  cameraDistance: number;
  /**
   * One shot per tower: the one that holds everything risen once that tower
   * is up. The camera travels through them as the row grows.
   */
  shots: CameraShot[];
  /** The shot the highlight is seen from. */
  heroShot: CameraShot;
};

export type DatosRefs = SceneRefs<DatosThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type DatosCues = {
  /** The towers start rising and the counter starts counting. */
  datos: number;
  /** The highlighted tower lights up; the camera goes to it. */
  destaca: number;
  /** The camera pulls back and the title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

/** What the builder needs to know about the numbers. Plain data, no three.js. */
export type DatosTimelineParams = {
  /** One number per tower, as its label shows it. */
  values: number[];
  /** Which towers are the highlighted ones. */
  highlighted: boolean[];
  /** What the big counter shows once each tower has risen. */
  steps: number[];
  /** How the counter and the tower labels write a number. */
  format: (value: number) => string;
  formatLabel: (value: number) => string;
};

export type DatosOptions = BuildOptions<DatosCues, DatosTimelineParams>;

export const DATOS_CUES: DatosCues = {
  datos: 0.5,
  destaca: 3.5,
  titulo: 5,
  cierre: 6.9,
};

/** Longest a tower takes to rise, in seconds. */
const RISE = 0.9;
/** Every tower is up this long before the highlight. */
const SETTLE = 0.25;

export const resolveDatosTiming = (options: Pick<DatosOptions, "cues" | "duration">) => {
  const cues = { ...DATOS_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.datos = Math.max(0.1, cues.datos);
  cues.destaca = Math.max(cues.datos + 1.6, cues.destaca);
  cues.titulo = Math.max(cues.destaca + 1, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 2.1, cues.cierre + 1);
  return { cues, duration };
};

const all = (scope: ParentNode | null, name: string): Element[] =>
  scope ? Array.from(scope.querySelectorAll(`[data-mf="${name}"]`)) : [];

export const buildDatos = (
  tl: gsap.core.Timeline,
  refs: DatosRefs,
  options: DatosOptions,
): void => {
  const { look, params } = options;
  const { cues, duration } = resolveDatosTiming(options);
  const { motion, post } = look;

  tl.addLabel("intro", 0)
    .addLabel("datos", cues.datos)
    .addLabel("destaca", cues.destaca)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  const count = three?.towers.length ?? params?.values.length ?? 0;

  // The towers rise one after another and are all up a moment before `destaca`.
  const span = cues.destaca - cues.datos - SETTLE;
  const rise = Math.min(RISE, span * 0.6);
  const gap = count > 1 ? (span - rise) / (count - 1) : 0;
  const startOf = (index: number) => cues.datos + index * gap;
  // The camera starts back for the framed shot before the title comes in, so
  // the labels of the towers are out of its way; and each camera move ends
  // before the next one starts, whatever the cues.
  const back = Math.max(cues.destaca + 0.7, cues.titulo - 0.6);

  if (three) {
    const distance = three.cameraDistance;
    const shots = three.shots;
    const first = shots[0];
    const hero = three.heroShot;
    const toHero = Math.min(1.2, back - cues.destaca);
    const toFrame = Math.min(1.4, cues.cierre - back);

    addGrain(tl, three.grain, duration);

    // DATOS (camera) — one move through a shot per tower: close on the first
    // lot, pulling back and along the row as it grows, and already holding the
    // last tower before it tops out.
    const travel = pathOf(shots, (shot) => {
      three.cameraOrbit.position.x = shot.x;
      three.cameraOrbit.position.y = shot.y;
      three.cameraOrbit.position.z = shot.z;
      three.cameraDolly.position.z = shot.dolly;
    });
    tl.fromTo(
      travel,
      { at: 0 },
      {
        at: shots.length - 1,
        duration: startOf(count - 1) + rise * 0.6 - cues.datos,
        ease: "sine.inOut",
      },
      "datos",
    );

    // INTRO — the camera settles on the empty lots, and keeps drifting round
    // the row for as long as the towers rise.
    tl.fromTo(
      three.cameraDolly.position,
      { z: first.dolly + distance * 0.07 },
      { z: first.dolly, duration: cues.datos, ease: "power2.out" },
      0,
    );
    tl.fromTo(
      three.cameraOrbit.rotation,
      { y: -0.16, x: 0.03 },
      { y: 0.05, x: 0, duration: cues.destaca, ease: "sine.inOut" },
      0,
    );
    if (three.dof) {
      tl.fromTo(
        three.dof,
        { bokehScale: post.dof.bokehScale * 2.4 },
        { bokehScale: post.dof.bokehScale, duration: cues.datos + 1, ease: "power2.out" },
        0,
      );
    }

    // DATOS — each tower comes out of the ground; its windows come on as it
    // tops out. The highlighted ones hold back half their light for later.
    three.towers.forEach((tower, index) => {
      const at = startOf(index);
      tl.fromTo(
        tower.group.position,
        { y: -tower.depth },
        { y: 0, duration: rise, ease: motion.reveal },
        at,
      );
      tl.from(tower.shadow, { opacity: 0, duration: rise, ease: "power2.out" }, at);
      tl.fromTo(
        tower.windows,
        { emissiveIntensity: 0 },
        {
          emissiveIntensity: tower.windowsOn * (tower.highlighted ? 0.5 : 1),
          duration: 0.6,
          ease: "power2.out",
        },
        at + rise * 0.45,
      );
    });

    // DESTACA — the tower that matters lights up, the rest step back, and the
    // camera leans towards it.
    for (const tower of three.towers) {
      if (tower.highlighted) {
        tl.to(
          tower.windows,
          { emissiveIntensity: tower.windowsOn, duration: 0.45, ease: "power2.out" },
          "destaca",
        );
      } else {
        tl.to(
          tower.windows,
          { emissiveIntensity: tower.windowsOn * 0.55, duration: 0.8, ease: "power2.inOut" },
          "destaca",
        );
      }
      if (tower.crown) {
        tl.fromTo(
          tower.crown,
          { emissiveIntensity: 0 },
          { emissiveIntensity: three.crownOn, duration: 0.35, ease: "power2.out" },
          "destaca",
        );
      }
    }
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 2.4, duration: 0.16, ease: "power2.out" },
        "destaca",
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1, ease: "power2.inOut" },
        "destaca+=0.16",
      );
    }
    tl.to(
      three.cameraDolly.position,
      { z: hero.dolly, duration: toHero, ease: motion.camera },
      "destaca",
    );
    tl.to(
      three.cameraOrbit.position,
      { x: hero.x, y: hero.y, z: hero.z, duration: toHero, ease: motion.camera },
      "destaca",
    );
    tl.to(
      three.cameraOrbit.rotation,
      { y: 0.12, duration: toHero, ease: motion.camera },
      "destaca",
    );

    // TITULO — pull back to the framed shot, which leaves room for the title.
    tl.to(three.cameraDolly.position, { z: 0, duration: toFrame, ease: motion.camera }, back);
    tl.to(
      three.cameraOrbit.position,
      { x: 0, y: 0, z: 0, duration: toFrame, ease: motion.camera },
      back,
    );
    tl.to(
      three.cameraOrbit.rotation,
      { y: 0, x: 0, duration: toFrame, ease: motion.camera },
      back,
    );

    // CIERRE — a last, slow push-in so the final hold never goes dead.
    tl.to(
      three.cameraDolly.position,
      { z: -0.05 * distance, duration: duration - cues.cierre, ease: "sine.out" },
      "cierre",
    );
    tl.to(
      three.cameraOrbit.rotation,
      { y: 0.06, duration: duration - cues.cierre, ease: "sine.inOut" },
      "cierre",
    );
  }

  // Tower labels: plain DOM, pinned to the towers by the scene (<Anchor>).
  const scope = refs.dom.scope;
  const tops = all(scope, "tower-top");
  const values = all(scope, "tower-value");
  const bases = all(scope, "tower-base");
  const labels = [...tops, ...bases];

  if (!three) {
    // No canvas, nothing to pin them to.
    if (labels.length) tl.set(labels, { autoAlpha: 0 }, 0);
  } else {
    for (let index = 0; index < count; index++) {
      const at = startOf(index);
      if (bases[index]) {
        tl.fromTo(
          bases[index],
          { autoAlpha: 0, y: -8 },
          { autoAlpha: 1, y: 0, duration: 0.4, ease: "power2.out" },
          at,
        );
      }
      if (tops[index]) {
        tl.fromTo(
          tops[index],
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.3, ease: "power2.out" },
          at + rise * 0.12,
        );
        if (params?.highlighted[index]) {
          tl.fromTo(
            tops[index],
            { scale: 1 },
            { scale: 1.22, duration: 0.16, ease: "power2.out", transformOrigin: "50% 100%" },
            "destaca",
          ).to(tops[index], { scale: 1, duration: 0.6, ease: "power2.inOut" }, "destaca+=0.16");
        }
      }
      // The label counts up with its tower, on the same curve.
      if (values[index] && params) {
        const figure = counterOf(values[index], params.formatLabel, params.values[index] ?? 0);
        tl.fromTo(
          figure,
          { value: 0 },
          { value: params.values[index] ?? 0, duration: rise, ease: motion.reveal },
          at,
        );
      }
    }
  }

  // The big counter: it steps from one tower's figure to the next.
  const counterBox = scope?.querySelector('[data-mf="counter"]') ?? null;
  const counterValue = scope?.querySelector('[data-mf="counter-value"]') ?? null;
  if (counterBox) {
    tl.fromTo(
      counterBox,
      { autoAlpha: 0, y: 28 },
      { autoAlpha: 1, y: 0, duration: 0.55, ease: "power3.out" },
      "datos",
    );
    tl.fromTo(
      counterBox,
      { scale: 1 },
      { scale: 1.06, duration: 0.16, ease: "power2.out", transformOrigin: "0% 70%" },
      "destaca",
    ).to(counterBox, { scale: 1, duration: 0.6, ease: "power2.inOut" }, "destaca+=0.16");
  }
  if (counterValue && params && params.steps.length > 0) {
    const counter = counterOf(counterValue, params.format, params.steps[params.steps.length - 1]);
    tl.set(counter, { value: 0 }, 0);
    params.steps.forEach((value, index) => {
      tl.to(counter, { value, duration: rise, ease: motion.reveal }, startOf(index));
    });
  }

  addTitle(tl, refs.dom, look, "titulo");
};
