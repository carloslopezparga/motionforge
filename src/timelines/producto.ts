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
 * Producto — the shared GSAP timeline of the "producto" format: a can, a box
 * or a phone waits in a dark studio, lit only from behind; the lights come
 * on as it turns to face the camera, which climbs up its label, goes round
 * for a close look and pulls back while ice drops in around it and the title
 * arrives.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

/** Something with a light the timeline can dim: 0 is off, 1 fully on. */
type Dimmer = { level: number };

export type ProductoCube = {
  /** The cube. Its resting pose: lying on the floor. */
  group: Transform;
  /** Its contact shadow, and how dark that is at rest. */
  shadow: { opacity: number } | null;
  shadowOn: number;
};

export type ProductoThree = SceneLens & {
  camera: ShotCameraHandle;
  /** Where the camera stands at each beat, worked out for the frame's shape. */
  shots: {
    /** Almost on the floor, looking up at the product in the dark. */
    open: Shot;
    /** Up its front: the label fills the frame. */
    rise: Shot;
    /** Round to one side, still close: where the first note points. */
    label: Shot;
    /** The whole product with room for the title. */
    wide: Shot;
    /** The same a step closer: where the video ends. */
    close: Shot;
  };
  /** The product itself. Its resting pose: standing, front to the camera. */
  product: Transform;
  /** Rotation of the studio's reflections (three.js `scene.environmentRotation`). */
  lights: Vec3;
  /** The studio's reflections as a whole (the three.js scene), and their resting strength. */
  studio: { environmentIntensity: number };
  studioOn: number;
  /** The soft box that lights the label, and its resting strength. */
  key: { intensity: number } | null;
  keyOn: number;
  /** The light tubes standing behind the product. */
  tubes: Dimmer[];
  /** The pool of light on the floor behind it. */
  halo: Dimmer | null;
  /** The phone's screen; null for products without one. */
  screen: { emissiveIntensity: number } | null;
  /** Ice round the product: it drops in for the title. */
  cubes: ProductoCube[];
  /** Bubbles and the lights adrift in the air: seconds of the video. */
  clock: { time: number };
};

export type ProductoRefs = SceneRefs<ProductoThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type ProductoCues = {
  /** The lights come on and the product turns to face the camera. */
  entra: number;
  /** The camera goes round for a close look at the label. */
  etiqueta: number;
  /** The camera pulls back, the ice drops in and the title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

export type ProductoOptions = BuildOptions<ProductoCues>;

export const PRODUCTO_CUES: ProductoCues = {
  entra: 0.5,
  etiqueta: 2.6,
  titulo: 4.6,
  cierre: 6.8,
};

/** Brightness of a phone screen once it is on. Above 1 it glows a little. */
export const PRODUCTO_SCREEN_ON = 1.15;

/** How far round the product is turned away when the video starts (radians). */
const TURNED_AWAY = 2.2;
/** Height a cube falls from, and how long it takes to come to rest. */
const DROP = 1.9;
const DROP_TIME = 0.85;

export const resolveProductoTiming = (options: Pick<ProductoOptions, "cues" | "duration">) => {
  const cues = { ...PRODUCTO_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.entra = Math.max(0.1, cues.entra);
  cues.etiqueta = Math.max(cues.entra + 1.4, cues.etiqueta);
  cues.titulo = Math.max(cues.etiqueta + 1.3, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 2.2, cues.cierre + 1);
  return { cues, duration };
};

const all = (scope: ParentNode | null, name: string): Element[] =>
  scope ? Array.from(scope.querySelectorAll(`[data-mf="${name}"]`)) : [];

export const buildProducto = (
  tl: gsap.core.Timeline,
  refs: ProductoRefs,
  options: ProductoOptions,
): void => {
  const { look } = options;
  const { cues, duration } = resolveProductoTiming(options);
  const { post } = look;

  tl.addLabel("intro", 0)
    .addLabel("entra", cues.entra)
    .addLabel("etiqueta", cues.etiqueta)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  // The camera is up the label a moment before it goes round it, holds the
  // close look and leaves in time to be back for the title.
  const onRise = Math.min(cues.entra + 1.5, cues.etiqueta - 0.15);
  const onLabel = cues.etiqueta + Math.min(1.15, (cues.titulo - cues.etiqueta) * 0.55);
  const back = Math.max(onLabel + 0.15, cues.titulo - 0.5);
  const onWide = Math.min(cues.cierre, back + 1.5);

  const three = refs.three;
  if (three) {
    const { shots } = three;

    addGrain(tl, three.grain, duration);
    addClock(tl, three.clock, duration);

    // CAMERA — one unbroken move: off the floor and up the label as the
    // lights come on, round to its side, and back and up for the title.
    const keys: { at: number; shot: Shot }[] = [
      { at: 0, shot: shots.open },
      { at: onRise, shot: shots.rise },
      { at: onLabel, shot: shots.label },
    ];
    if (back - onLabel > 0.3) keys.push({ at: back, shot: shots.label });
    keys.push({ at: onWide, shot: shots.wide });
    keys.push({ at: Math.max(duration, onWide + 0.5), shot: shots.close });
    const move = cameraMove(three.camera, keys, { drift: 0.012 });
    tl.fromTo(move, { time: 0 }, { time: duration, duration, ease: "none" }, 0);

    // INTRO — the tubes behind the product flicker on: an edge of light on a
    // dark shape. They are already glowing on the first frame.
    three.tubes.forEach((tube, index) => {
      tl.fromTo(
        tube,
        { level: 0.4 },
        { level: 1, duration: 0.3, ease: "rough({ strength: 2, points: 7, randomize: false })" },
        0.06 + index * 0.16,
      );
    });
    // The product is turning from the first frame and never quite stops.
    tl.fromTo(
      three.product.rotation,
      { y: -TURNED_AWAY },
      { y: 0, duration: onRise + 0.5, ease: "power2.out" },
      0,
    );

    // ENTRA — the studio comes on: the soft box, the reflections, the pool
    // of light behind. The label is read for the first time.
    tl.fromTo(
      three.studio,
      { environmentIntensity: three.studioOn * 0.14 },
      { environmentIntensity: three.studioOn, duration: 0.9, ease: "power2.out" },
      "entra",
    );
    if (three.key) {
      tl.fromTo(
        three.key,
        { intensity: three.keyOn * 0.03 },
        { intensity: three.keyOn, duration: 0.7, ease: "power2.out" },
        "entra",
      );
    }
    if (three.halo) {
      tl.fromTo(three.halo, { level: 0.25 }, { level: 1, duration: 1.1, ease: "power2.out" }, "entra");
    }
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity },
        { intensity: post.bloom.intensity * 2.2, duration: 0.16, ease: "power2.out" },
        "entra",
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1.1, ease: "power2.inOut" },
        "entra+=0.16",
      );
    }
    if (three.screen) {
      tl.fromTo(
        three.screen,
        { emissiveIntensity: 0 },
        { emissiveIntensity: PRODUCTO_SCREEN_ON, duration: 0.5, ease: "power2.out" },
        "entra+=0.25",
      );
    }
    // The reflections sweep across the product for the rest of the video.
    tl.fromTo(
      three.lights,
      { y: -0.9 },
      { y: 0.9, duration: duration - cues.entra, ease: "sine.inOut" },
      "entra",
    );

    // ETIQUETA — it turns against the camera while that goes round (the two
    // moves add up), and comes back to face the title.
    tl.to(
      three.product.rotation,
      { y: -0.2, duration: Math.max(0.6, back - cues.etiqueta), ease: "sine.inOut" },
      "etiqueta",
    );
    tl.to(
      three.product.rotation,
      { y: 0.05, duration: Math.max(0.8, duration - back), ease: "sine.inOut" },
      back,
    );

    // TITULO — the ice drops in, one cube after another, and bounces to rest.
    three.cubes.forEach((cube, index) => {
      const at = Math.max(0, back - 0.1) + index * 0.09;
      const { position, rotation, scale } = cube.group;
      const rest = { y: position.y, rx: rotation.x, rz: rotation.z };
      const tumble = index % 2 === 0 ? 1 : -1;
      tl.set(scale, { x: 0, y: 0, z: 0 }, 0);
      tl.set(scale, { x: 1, y: 1, z: 1 }, at);
      tl.fromTo(position, { y: rest.y + DROP }, { y: rest.y, duration: DROP_TIME, ease: "bounce.out" }, at);
      tl.fromTo(
        rotation,
        { x: rest.rx + 1.3 * tumble, z: rest.rz - 0.9 * tumble },
        { x: rest.rx, z: rest.rz, duration: DROP_TIME * 0.6, ease: "power2.out" },
        at,
      );
      if (cube.shadow) {
        tl.fromTo(
          cube.shadow,
          { opacity: 0 },
          { opacity: cube.shadowOn, duration: DROP_TIME * 0.4, ease: "power2.in" },
          at,
        );
      }
    });
  }

  // The fine labels: one for the close look, one for the finished shot.
  const scope = refs.dom.scope;
  const notes = all(scope, "callout");
  if (!three) {
    // No canvas, nothing to point at.
    if (notes.length) tl.set(notes, { autoAlpha: 0 }, 0);
  } else {
    addCallout(tl, notes[0], onLabel - 0.35, back - 0.05);
    addCallout(tl, notes[1], onWide - 0.1);
  }

  addTitle(tl, refs.dom, look, "titulo");
};
