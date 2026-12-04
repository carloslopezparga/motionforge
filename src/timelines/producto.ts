import {
  addGrain,
  addTitle,
  type BuildOptions,
  type SceneRefs,
  type SceneRig,
  type Transform,
  type Vec3,
} from "./shared";

/**
 * Producto — the shared GSAP timeline of the "producto" format: a can, a box
 * or a phone lands on its plinth spinning, the camera goes in to read the
 * label while the studio lights sweep across it, and pulls back for the title.
 *
 * The rules every builder follows are at the top of ./shared.ts.
 */

// --- Refs contract ----------------------------------------------------------

export type ProductoThree = SceneRig & {
  /** The product itself. Its resting pose: standing on the plinth, front to the camera. */
  product: Transform;
  /** The soft shadow under it. */
  shadow: { scale: Vec3; material: { opacity: number } };
  /** Beads floating around the set. */
  beads: Transform;
  /** Rotation of the studio lights (three.js `scene.environmentRotation`). */
  lights: Vec3;
  /** The phone's screen; null for products without one. */
  screen: { emissiveIntensity: number } | null;
  /** Camera distance of the framed shot: dolly moves are fractions of it. */
  cameraDistance: number;
};

export type ProductoRefs = SceneRefs<ProductoThree>;

/** Seconds at which each beat starts. In reels they come from the voice. */
export type ProductoCues = {
  /** The product drops onto the plinth. */
  entra: number;
  /** The camera goes in to read the label. */
  etiqueta: number;
  /** The camera pulls back and the title enters. */
  titulo: number;
  /** Final slow push-in. */
  cierre: number;
};

export type ProductoOptions = BuildOptions<ProductoCues>;

export const PRODUCTO_CUES: ProductoCues = {
  entra: 0.3,
  etiqueta: 2.3,
  titulo: 4.1,
  cierre: 6.4,
};

/** Brightness of a phone screen once it is on. Above 1 it glows a little. */
export const PRODUCTO_SCREEN_ON = 1.15;

/** Seconds the product takes to fall. */
const FALL = 0.5;
/** Turns it makes while it settles. */
const SPIN = 1.25;
/** How far the camera goes in for the label, as a fraction of its distance. */
const CLOSE_UP = 0.42;

const TAU = Math.PI * 2;

export const resolveProductoTiming = (options: Pick<ProductoOptions, "cues" | "duration">) => {
  const cues = { ...PRODUCTO_CUES, ...options.cues };
  // Keep the beats in order even if a voice cue lands oddly.
  cues.entra = Math.max(0.1, cues.entra);
  cues.etiqueta = Math.max(cues.entra + 1.2, cues.etiqueta);
  cues.titulo = Math.max(cues.etiqueta + 1.2, cues.titulo);
  cues.cierre = Math.max(cues.titulo + 1, cues.cierre);
  const duration = Math.max(options.duration ?? cues.cierre + 2.6, cues.cierre + 1);
  return { cues, duration };
};

export const buildProducto = (
  tl: gsap.core.Timeline,
  refs: ProductoRefs,
  options: ProductoOptions,
): void => {
  const { look } = options;
  const { cues, duration } = resolveProductoTiming(options);
  const { motion, post } = look;

  tl.addLabel("intro", 0)
    .addLabel("entra", cues.entra)
    .addLabel("etiqueta", cues.etiqueta)
    .addLabel("titulo", cues.titulo)
    .addLabel("cierre", cues.cierre);

  // Make the timeline exactly `duration` long, whatever the tweens add up to.
  tl.set({}, {}, duration);

  const three = refs.three;
  if (three) {
    const distance = three.cameraDistance;
    const landed = cues.entra + FALL;
    // Each camera move ends before the next one starts, whatever the cues.
    const back = cues.titulo - 0.15;
    const toLabel = Math.min(1.5, back - cues.etiqueta);
    const toFrame = Math.min(1.5, cues.cierre - back);

    // Life: the beads rise for the whole piece. They do not circle the product:
    // the scene places them clear of the label and of the text, and they stay so.
    tl.to(three.beads.position, { y: `+=${0.045 * duration}`, duration, ease: "none" }, 0);
    addGrain(tl, three.grain, duration);

    // INTRO — an empty plinth, the camera a little far and out of focus.
    tl.from(
      three.cameraDolly.position,
      { z: distance * 0.16, duration: Math.min(landed + 1.1, cues.etiqueta), ease: "power2.out" },
      0,
    );
    tl.from(
      three.cameraOrbit.rotation,
      { y: -0.3, x: 0.05, duration: cues.etiqueta, ease: "power2.out" },
      0,
    );
    tl.fromTo(
      three.lights,
      { y: -1.2 },
      { y: -0.7, duration: cues.etiqueta - 0.3, ease: "sine.out" },
      0,
    );
    if (three.dof) {
      tl.fromTo(
        three.dof,
        { bokehScale: post.dof.bokehScale * 2.6 },
        { bokehScale: post.dof.bokehScale, duration: landed + 0.5, ease: "power2.out" },
        0,
      );
    }

    // ENTRA — the product falls, lands with a flash and spins down to rest.
    tl.set(three.product.scale, { x: 0, y: 0, z: 0 }, 0);
    tl.set(three.product.scale, { x: 1, y: 1, z: 1 }, "entra");
    tl.fromTo(
      three.product.position,
      { y: 3.2 },
      { y: 0, duration: FALL, ease: "power2.in" },
      "entra",
    );
    tl.fromTo(
      three.product.rotation,
      { y: -SPIN * TAU },
      { y: 0, duration: cues.etiqueta - cues.entra, ease: "power3.out" },
      "entra",
    );
    // A touch of give on landing: the only soft move of a rigid object.
    tl.to(three.product.position, { y: 0.04, duration: 0.14, ease: "power2.out" }, landed).to(
      three.product.position,
      { y: 0, duration: 0.26, ease: "power2.in" },
      landed + 0.14,
    );
    tl.fromTo(
      three.shadow.scale,
      { x: 0.25, y: 0.25, z: 0.25 },
      { x: 1, y: 1, z: 1, duration: FALL, ease: "power2.in" },
      "entra",
    );
    tl.fromTo(
      three.shadow.material,
      { opacity: 0 },
      { opacity: 1, duration: FALL, ease: "power2.in" },
      "entra",
    );
    tl.from(
      three.beads.scale,
      { x: 0.62, y: 0.62, z: 0.62, duration: 1.6, ease: "expo.out" },
      landed,
    );
    if (three.bloom) {
      tl.fromTo(
        three.bloom,
        { intensity: post.bloom.intensity * 0.6 },
        { intensity: post.bloom.intensity * 2.6, duration: 0.14, ease: "power2.out" },
        landed,
      ).to(
        three.bloom,
        { intensity: post.bloom.intensity, duration: 1.1, ease: "power2.inOut" },
        landed + 0.14,
      );
    }
    if (three.screen) {
      tl.fromTo(
        three.screen,
        { emissiveIntensity: 0 },
        { emissiveIntensity: PRODUCTO_SCREEN_ON, duration: 0.5, ease: "power2.out" },
        landed + 0.35,
      );
    }

    // ETIQUETA — go in to read the label; the studio lights sweep across it.
    tl.to(
      three.cameraDolly.position,
      { z: -CLOSE_UP * distance, duration: toLabel, ease: motion.camera },
      "etiqueta",
    );
    tl.to(
      three.cameraOrbit.rotation,
      { y: 0.2, x: -0.03, duration: toLabel, ease: motion.camera },
      "etiqueta",
    );
    tl.to(
      three.product.rotation,
      { y: 0.3, duration: cues.titulo - cues.etiqueta + 0.4, ease: "sine.inOut" },
      "etiqueta",
    );
    tl.to(
      three.lights,
      { y: 0.5, duration: cues.cierre - cues.etiqueta + 0.3, ease: "sine.inOut" },
      "etiqueta-=0.3",
    );

    // TITULO — pull back to the framed shot.
    tl.to(three.cameraDolly.position, { z: 0, duration: toFrame, ease: motion.camera }, back);
    tl.to(
      three.cameraOrbit.rotation,
      { y: 0, x: 0, duration: toFrame, ease: motion.camera },
      back,
    );
    tl.to(
      three.product.rotation,
      { y: 0.06, duration: duration - cues.titulo - 0.4, ease: "sine.inOut" },
      "titulo+=0.4",
    );

    // CIERRE — a last, slow push-in so the final hold never goes dead.
    tl.to(
      three.cameraDolly.position,
      { z: -0.06 * distance, duration: duration - cues.cierre, ease: "sine.out" },
      "cierre",
    );
    tl.to(
      three.lights,
      { y: 0.8, duration: duration - cues.cierre, ease: "sine.inOut" },
      "cierre",
    );
  }

  addTitle(tl, refs.dom, look, "titulo");
};
