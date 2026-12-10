import { INPUT_AT, OUTPUT_AT } from "../scenes/perfil/network";
import { PERFIL_COLORS, PERFIL_INK } from "../perfil/look";
import { addClock, type SceneRefs, type SceneRig } from "./shared";

/**
 * Perfil — the timelines of the profile loops.
 *
 * Same rules as every builder (top of ./shared.ts), plus one: the timeline
 * is a LOOP. Whatever it moves at second 0 is back where it started at
 * second `loop`, so the rendered frames can repeat forever without a jump:
 *   - the scene's own life (pulses, beads, motes, belts) is drawn from a
 *     clock that runs 0 → loop and is read modulo the loop length;
 *   - the camera breathes on yoyo pairs that end where they began, with
 *     zero speed at both ends;
 *   - text changes go there and back inside the loop;
 *   - the grain is not animated: a still pattern keeps the WebP light.
 */

export type PerfilThree = SceneRig & {
  /** The loop's clock: the scene draws its moving parts from `time`. */
  clock: { time: number };
};

export type PerfilRefs = SceneRefs<PerfilThree>;

export type LoopOptions = {
  /** Length of the loop in seconds. */
  loop: number;
  /** How far the camera swings around the subject, each way (radians). */
  sway?: number;
  /** A slow tilt up and down, each way (radians). */
  tilt?: number;
  /** How far the camera drifts in at the middle of the loop (world units). */
  push?: number;
};

/** Clock and camera: the part every profile loop shares. */
export const buildPerfilLoop = (
  tl: gsap.core.Timeline,
  refs: PerfilRefs,
  { loop, sway = 0.08, tilt = 0.02, push = 0.2 }: LoopOptions,
): void => {
  // Exactly `loop` long, whatever the tweens add up to.
  tl.set({}, {}, loop);
  const three = refs.three;
  if (!three) return;

  addClock(tl, three.clock, loop);

  if (!sway && !tilt && !push) return;
  const half = loop / 2;
  const ease = "sine.inOut";
  tl.fromTo(
    three.cameraOrbit.rotation,
    { y: -sway },
    { y: sway, duration: half, ease },
    0,
  ).to(three.cameraOrbit.rotation, { y: -sway, duration: half, ease }, half);
  // The tilt runs on a third of the loop: the two never line up the same way twice.
  const third = loop / 3;
  for (let k = 0; k < 3; k++) {
    tl.fromTo(
      three.cameraOrbit.rotation,
      { x: tilt },
      { x: -tilt, duration: third / 2, ease, immediateRender: false },
      k * third,
    ).to(
      three.cameraOrbit.rotation,
      { x: tilt, duration: third / 2, ease },
      k * third + third / 2,
    );
  }
  tl.fromTo(
    three.cameraDolly.position,
    { z: 0 },
    { z: -push, duration: half, ease },
    0,
  ).to(three.cameraDolly.position, { z: 0, duration: half, ease }, half);
};

/**
 * The hero: the labels of the network answer the light. An input word turns
 * cyan when its pass starts from it; an output word turns orange when the
 * pass reaches it. Both are back to grey well before the loop ends.
 */
export const buildRed = (
  tl: gsap.core.Timeline,
  refs: PerfilRefs,
  loop: number,
): void => {
  // Locked-off camera: an animated WebP has no motion compensation, so a
  // camera move rewrites every pixel of every frame and multiplies its
  // weight. The life is inside the frame: pulses, beads, motes, words.
  buildPerfilLoop(tl, refs, { loop, sway: 0, tilt: 0, push: 0 });

  const scope = refs.dom.scope;
  if (!scope) return;
  const find = (name: string) => scope.querySelector(`[data-mf="${name}"]`);

  INPUT_AT.forEach(({ at, inputs }) => {
    for (const index of inputs) {
      const label = find(`in-${index}`);
      if (!label) continue;
      tl.to(
        label,
        {
          color: PERFIL_COLORS.colorPrincipal,
          duration: 0.12,
          ease: "power1.out",
        },
        at,
      ).to(
        label,
        { color: PERFIL_INK.ink2, duration: 0.45, ease: "power1.inOut" },
        at + 0.75,
      );
    }
  });
  OUTPUT_AT.forEach((at, index) => {
    const label = find(`out-${index}`);
    if (!label) return;
    tl.to(
      label,
      {
        color: PERFIL_COLORS.colorSecundario,
        duration: 0.12,
        ease: "power1.out",
      },
      at,
    ).to(
      label,
      { color: PERFIL_INK.ink2, duration: 0.4, ease: "power1.inOut" },
      at + 1,
    );
  });
};
