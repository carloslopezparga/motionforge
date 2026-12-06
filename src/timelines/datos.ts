import {
  addCallout,
  addClock,
  addGrain,
  addTitle,
  cameraMove,
  counterOf,
  type BuildOptions,
  type SceneLens,
  type SceneRefs,
  type Shot,
  type ShotCameraHandle,
  type Transform,
} from "./shared";

/**
 * Datos — the shared GSAP timeline of the "datos" format: a row of towers
 * rises one by one out of a plaza to the height of its number, seen from the
 * street; the one that matters lights up, the city answers, and the camera
 * cranes back for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

/** Something with a light the timeline can dim: 0 is off, 1 fully on. */
type Dimmer = { level: number };
type Rgb = { r: number; g: number; b: number };

export type DatosTower = {
  /** The tower. Its resting pose: standing on the plaza at full height. */
  group: Transform;
  /** How far under the plaza it waits before it rises. */
  depth: number;
  /** The material of its walls: its windows are the emissive part. */
  windows: { emissiveIntensity: number };
  /** Brightness of its windows once they are fully on. */
  windowsOn: number;
  /** The line of LEDs round its roof. */
  crown: Dimmer;
  /** Its fins, when they give light: only highlighted towers. */
  fins: { emissiveIntensity: number } | null;
  /** Light of the fins at rest (0 for the towers that are not highlighted)… */
  finsOn: number;
  /** …and while the tower is going up. */
  finsRise: number;
  /** Colour of that light: every tower goes up under the same work lights… */
  finsTint: Rgb | null;
  finsWork: Rgb;
  /** …and the highlighted one turns to its own colour on "destaca". */
  finsOwn: Rgb;
  /** The ring of light of the building site at its foot. */
  site: Dimmer;
  /** The sparks of that site: seconds since they started flying. */
  burst: { time: number };
  /** How long those sparks fly. */
  burstLife: number;
  highlighted: boolean;
};

export type DatosThree = SceneLens & {
  camera: ShotCameraHandle;
  /** Where the camera stands at each beat, worked out for the frame's shape. */
  shots: {
    /** Before anything rises. */
    open: Shot;
    /** One per tower: where the camera is when that tower tops out. */
    rise: Shot[];
    /** Low and close on the highlighted tower. */
    hero: Shot;
    /** The whole row, with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  /** One per number, left to right. */
  towers: DatosTower[];
  /** The windows of the city around, in groups from left to right. */
  city: { emissiveIntensity: number }[];
  cityOn: number;
  /** The street lamps. */
  lamps: Dimmer[];
  /** The light the highlighted tower throws around it. */
  beam: Dimmer | null;
  /** Traffic, the lights adrift in the air, the beacon: seconds of the video. */
  clock: { time: number };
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
  /** What the counter shows once each tower has risen. */
  steps: number[];
  /** How the counter and the tower labels write a number. */
  format: (value: number) => string;
  formatLabel: (value: number) => string;
};

export type DatosOptions = BuildOptions<DatosCues, DatosTimelineParams>;

export const DATOS_CUES: DatosCues = {
  datos: 0.3,
  destaca: 4.4,
  titulo: 6.3,
  cierre: 8.3,
};

/** Longest a tower takes to rise, in seconds. */
const RISE = 1.15;
/** Every tower is up this long before the highlight. */
const SETTLE = 0.3;
/** A tower shoots a little past its height and settles back. */
const RISE_EASE = "back.out(1.15)";

export const resolveDatosTiming = (options: Pick<DatosOptions, "cues" | "duration">) => {
  const cues = { ...DATOS_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.datos = Math.max(0.1, cues.datos);
  cues.destaca = Math.max(cues.datos + 1.8, cues.destaca);
  cues.titulo = Math.max(cues.destaca + 1.2, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 2.2, cues.cierre + 1);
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
  const { post } = look;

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
  const rise = Math.min(RISE, span * 0.55);
  const gap = count > 1 ? (span - rise) / (count - 1) : 0;
  const startOf = (index: number) => cues.datos + index * gap;
  // The camera leaves the highlighted tower in time to be back for the title.
  const onHero = cues.destaca + Math.min(1, (cues.titulo - cues.destaca) * 0.5);
  const back = Math.max(onHero + 0.2, cues.titulo - 0.55);
  const onWide = Math.min(cues.cierre, back + 1.6);

  if (three) {
    const { shots } = three;

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken move: along the kerb as the row grows, pulling
    // back as the towers get taller, in close under the one that matters and
    // up and away for the title. The focus travels with it.
    const keys: { at: number; shot: Shot }[] = [{ at: 0, shot: shots.open }];
    shots.rise.forEach((shot, index) => {
      // The camera gets there as the tower tops out (its curve is nearly
      // done half way through), so the roof and its figure are never cut.
      keys.push({ at: startOf(index) + rise * 0.6, shot });
    });
    keys.push({ at: onHero, shot: shots.hero });
    if (back - onHero > 0.3) keys.push({ at: back, shot: shots.hero });
    keys.push({ at: onWide, shot: shots.wide });
    keys.push({ at: Math.max(duration, onWide + 0.5), shot: shots.close });
    const move = cameraMove(three.camera, keys, { drift: 0.045 });
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // INTRO — the street lamps come on one after another.
    three.lamps.forEach((lamp, index) => {
      tl.fromTo(
        lamp,
        // Already glowing on the first frame: a reel is judged by it.
        { level: 0.35 },
        { level: 1, duration: 0.22, ease: "rough({ strength: 2, points: 6, randomize: false })" },
        0.08 + index * 0.11,
      );
    });

    // DATOS — each tower comes out of its building site; its crown lights
    // when it tops out and its windows follow. The highlighted ones hold
    // back part of their light for later.
    three.towers.forEach((tower, index) => {
      const at = startOf(index);
      // The first building site is marked from the first frame: it is what
      // the opening shot looks at.
      tl.fromTo(
        tower.site,
        { level: index === 0 ? 0.7 : 0 },
        { level: 1, duration: 0.18, ease: "power2.out" },
        index === 0 ? 0 : Math.max(0, at - 0.18),
      );
      tl.to(tower.site, { level: 0, duration: 0.5, ease: "power2.in" }, at + rise * 0.75);
      tl.fromTo(
        tower.burst,
        { time: 0 },
        { time: tower.burstLife, duration: tower.burstLife, ease: "none" },
        at,
      );
      tl.fromTo(
        tower.group.position,
        { y: -tower.depth },
        { y: 0, duration: rise, ease: RISE_EASE },
        at,
      );
      tl.fromTo(
        tower.windows,
        { emissiveIntensity: tower.windowsOn * 0.08 },
        {
          emissiveIntensity: tower.windowsOn * (tower.highlighted ? 0.5 : 0.85),
          duration: 0.7,
          ease: "power2.out",
        },
        at + rise * 0.55,
      );
      tl.fromTo(
        tower.crown,
        { level: 0 },
        { level: 1, duration: 0.3, ease: "back.out(3)" },
        at + rise * 0.8,
      );
      if (tower.fins) {
        // It goes up lit by its work lights and cools down once it is
        // finished; the highlighted one gets its own light back later.
        tl.fromTo(
          tower.fins,
          { emissiveIntensity: tower.finsRise },
          { emissiveIntensity: tower.finsOn * 0.12, duration: 0.7, ease: "power2.inOut" },
          at + rise * 0.7,
        );
        if (tower.highlighted) {
          tl.to(tower.fins, { emissiveIntensity: tower.finsOn, duration: 0.5, ease: "power2.out" }, "destaca");
          if (tower.finsTint) {
            tl.fromTo(
              tower.finsTint,
              { ...tower.finsWork },
              { ...tower.finsOwn, duration: 0.35, ease: "power2.out" },
              "destaca",
            );
          }
        }
      }
    });

    // DESTACA — the tower that matters lights up, the rest step back, and
    // the city switches its windows on from one side to the other.
    for (const tower of three.towers) {
      tl.to(
        tower.windows,
        {
          emissiveIntensity: tower.windowsOn * (tower.highlighted ? 1 : 0.6),
          duration: tower.highlighted ? 0.45 : 0.8,
          ease: tower.highlighted ? "power2.out" : "power2.inOut",
        },
        "destaca",
      );
    }
    if (three.beam) {
      tl.fromTo(three.beam, { level: 0 }, { level: 1, duration: 0.5, ease: "power2.out" }, "destaca");
    }
    three.city.forEach((group, index) => {
      tl.fromTo(
        group,
        { emissiveIntensity: three.cityOn * 0.38 },
        { emissiveIntensity: three.cityOn, duration: 0.7, ease: "power1.inOut" },
        `destaca+=${0.25 + index * 0.28}`,
      );
    });
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 2, duration: 0.16, ease: "power2.out" },
        "destaca",
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1, ease: "power2.inOut" },
        "destaca+=0.16",
      );
    }
  }

  // Tower labels: plain DOM, pinned to the roofs by the scene (<Anchor>).
  const scope = refs.dom.scope;
  const tops = all(scope, "tower-top");
  const values = all(scope, "tower-value");

  if (!three) {
    // No canvas, nothing to pin them to.
    if (tops.length) tl.set(tops, { autoAlpha: 0 }, 0);
  } else {
    for (let index = 0; index < count; index++) {
      const at = startOf(index);
      if (tops[index]) {
        tl.fromTo(
          tops[index],
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.35, ease: "power2.out" },
          at + rise * 0.2,
        );
        if (params?.highlighted[index]) {
          tl.fromTo(
            tops[index],
            { scale: 1 },
            { scale: 1.18, duration: 0.16, ease: "power2.out", transformOrigin: "50% 100%" },
            "destaca",
          ).to(tops[index], { scale: 1, duration: 0.6, ease: "power2.inOut" }, "destaca+=0.16");
          // Once the title block carries the same figure (the counter ends
          // on it), the tower keeps only its tag: one number, said once.
          const last = params.steps[params.steps.length - 1];
          if (values[index] && params.values[index] === last) {
            tl.to(values[index], { autoAlpha: 0, duration: 0.4, ease: "power1.in" }, back);
          }
        } else {
          // Only the figure that matters stays for the title.
          tl.to(tops[index], { autoAlpha: 0, duration: 0.4, ease: "power1.in" }, back);
        }
      }
      // The label counts up with its tower, on the same curve.
      if (values[index] && params) {
        const figure = counterOf(values[index], params.formatLabel, params.values[index] ?? 0);
        tl.fromTo(
          figure,
          { value: 0 },
          { value: params.values[index] ?? 0, duration: rise, ease: "power3.out" },
          at,
        );
      }
    }
  }

  // The fine label that says what the highlight means.
  addCallout(tl, scope?.querySelector('[data-mf="callout"]'), "destaca+=0.55", back - 0.1);

  // The counter: a fine line that keeps the score from the first tower on.
  const counterBox = scope?.querySelector('[data-mf="counter"]') ?? null;
  const counterValue = scope?.querySelector('[data-mf="counter-value"]') ?? null;
  if (counterBox) {
    tl.fromTo(
      counterBox,
      { autoAlpha: 0, y: 14 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" },
      0.15,
    );
  }
  if (counterValue && params && params.steps.length > 0) {
    const counter = counterOf(counterValue, params.format, params.steps[params.steps.length - 1]);
    tl.set(counter, { value: 0 }, 0);
    params.steps.forEach((value, index) => {
      tl.to(counter, { value, duration: rise, ease: "power3.out" }, startOf(index));
    });
  }

  addTitle(tl, refs.dom, look, "titulo");
};
