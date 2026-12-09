"use client";

import { useThree } from "@react-three/fiber";
import { ToneMapping, Vignette } from "@react-three/postprocessing";
import { N8AOPostPass } from "n8ao";
import { BlendFunction, MaskFunction, ToneMappingMode } from "postprocessing";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Vector3 } from "three";
import type { Look } from "../../formats/types";
import { FringeEffect } from "./FringeEffect";
import { GradeEffect } from "./GradeEffect";
import { GrainEffect } from "./GrainEffect";
import { ScaledBloomEffect } from "./ScaledBloomEffect";
import { ScaledDepthOfFieldEffect, type TiltHandle } from "./ScaledDepthOfFieldEffect";
import { SyncComposer } from "./SyncComposer";

/**
 *  - max:    videos. 8× MSAA, everything on.
 *  - high:   desktop web. 4× MSAA, everything on.
 *  - medium: no depth of field, no MSAA.
 *  - low:    bloom + tone mapping only.
 */
export type Quality = "max" | "high" | "medium" | "low";

/**
 * The lens: how much it blurs, the point of the world it is focused on and,
 * for a tilt-shift look, the band of the picture it keeps sharp.
 */
export type Lens = { bokehScale: number; target: Vector3 | null; tilt: TiltHandle | null };

/** What a timeline may tween. Filled by <PostFX>; null = effect not mounted. */
export type PostFXRefs = {
  bloom: RefObject<{ intensity: number } | null>;
  dof: RefObject<Lens | null>;
  grain: RefObject<{ seed: number } | null>;
};

export const usePostFXRefs = (): PostFXRefs => {
  const bloom = useRef<{ intensity: number } | null>(null);
  const dof = useRef<Lens | null>(null);
  const grain = useRef<{ seed: number } | null>(null);
  return useMemo(() => ({ bloom, dof, grain }), []);
};

const TONE_MAPPING = {
  aces: ToneMappingMode.ACES_FILMIC,
  agx: ToneMappingMode.AGX,
  neutral: ToneMappingMode.NEUTRAL,
} as const;

const MSAA: Record<Quality, number> = { max: 8, high: 4, medium: 0, low: 0 };

/**
 * A frame rendered at 2× and reduced with Lanczos for delivery loses about a
 * fifth of its grain contrast (measured on flat backgrounds). This puts it
 * back, so the DELIVERED picture keeps the grain the look was tuned for.
 */
export const grainGain = (pixelRatio: number) => (pixelRatio >= 1.5 ? 1.22 : 1);

type Props = {
  post: Look["post"];
  quality: Quality;
  /** World-space point the lens focuses on. */
  focusTarget: [number, number, number];
  fx: PostFXRefs;
};

/**
 * Ambient occlusion + depth of field (and tilt-shift) + bloom + lens fringes +
 * tone mapping + grade + vignette + grain and dithering, in that order. Final renders also
 * get motion blur (see SyncComposer).
 *
 * Uses SyncComposer instead of the stock <EffectComposer>, which is not ready
 * on the first drawn frame (black stills in Remotion). See SyncComposer.tsx.
 *
 * Memoised on purpose: rebuilding the composer recompiles shaders, so this
 * component must not re-render on every video frame. Anything that changes
 * over time (bloom intensity, bokeh, grain seed) is tweened through `fx` refs
 * by the timeline instead of through React props.
 *
 * Sizes are resolution independent: a look tuned at 1080 px gives the same
 * picture when the frame is rendered at 2×. Bloom and depth of field work on
 * buffers sized from the composition, not from the device pixels, and the
 * grain is one composition pixel wide.
 */
export const PostFX = memo(function PostFX({ post, quality, focusTarget, fx }: Props) {
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const camera = useThree((state) => state.camera);
  const scene = useThree((state) => state.scene);

  const grain = useMemo(() => new GrainEffect(), []);
  useEffect(() => () => grain.dispose(), [grain]);

  // Bloom works at composition size, so its halo does not shrink at 2×.
  const { intensity, threshold, smoothing, radius } = post.bloom;
  const bloom = useMemo(
    () =>
      new ScaledBloomEffect({
        blendFunction: BlendFunction.ADD,
        mipmapBlur: true,
        intensity,
        luminanceThreshold: threshold,
        luminanceSmoothing: smoothing,
        radius,
      }),
    [intensity, threshold, smoothing, radius],
  );
  useEffect(() => () => bloom.dispose(), [bloom]);

  const full = quality === "max" || quality === "high";
  const withDof = full && post.dof.bokehScale > 0;
  const withFilm = quality !== "low";

  // Ambient occlusion: worked out from the depth buffer, right after the
  // scene is drawn. Without accumulation it depends on the picture alone.
  const aoIntensity = post.ao?.intensity ?? 0;
  const aoRadius = post.ao?.radius ?? 0;
  const ao = useMemo(() => {
    if (!full || aoIntensity <= 0) return null;
    const pass = new N8AOPostPass(scene, camera);
    pass.configuration.accumulate = false;
    pass.configuration.gammaCorrection = false;
    pass.configuration.screenSpaceRadius = false;
    pass.configuration.aoRadius = aoRadius;
    pass.configuration.distanceFalloff = 1;
    pass.configuration.intensity = aoIntensity;
    pass.configuration.aoSamples = 16;
    pass.configuration.denoiseSamples = 8;
    return pass;
  }, [scene, camera, full, aoIntensity, aoRadius]);
  useEffect(() => () => ao?.dispose(), [ao]);

  // Lens fringes, in pixels of a 1080 px frame at the corner.
  const aberration = withFilm ? (post.aberration ?? 0) : 0;
  const fringe = useMemo(
    () => (aberration > 0 ? new FringeEffect(aberration / 1080) : null),
    [aberration],
  );
  useEffect(() => () => fringe?.dispose(), [fringe]);

  const gradeKey = withFilm && post.grade ? JSON.stringify(post.grade) : "";
  const grade = useMemo(
    () => (gradeKey ? new GradeEffect(JSON.parse(gradeKey)) : null),
    [gradeKey],
  );
  useEffect(() => () => grade?.dispose(), [grade]);

  // Motion blur is for the pictures that get delivered: final renders are
  // drawn at twice the size, drafts and the web are not.
  const blurSamples = post.motionBlur?.samples ?? 1;
  const blurShutter = post.motionBlur?.shutter ?? 0.5;
  const motionBlur = useMemo(
    () =>
      quality === "max" && pixelRatio >= 1.5 && blurSamples > 1
        ? { samples: blurSamples, shutter: blurShutter }
        : null,
    [quality, pixelRatio, blurSamples, blurShutter],
  );

  // Depth of field, also worked out at composition size. It follows a point
  // in the world (`focusTarget`), so the subject stays sharp as the camera moves.
  const dof = useMemo(() => {
    if (!withDof) return null;
    const effect = new ScaledDepthOfFieldEffect(camera, { resolutionScale: 0.5 });
    effect.target = new Vector3();
    effect.maskFunction = MaskFunction.MULTIPLY_RGB_SET_ALPHA;
    return effect;
  }, [camera, withDof]);
  useEffect(() => () => dof?.dispose(), [dof]);

  // Hand the timeline its handles. Runs before the scene publishes its refs
  // (a child's layout effect runs before its parent's).
  useLayoutEffect(() => {
    // The screen's pixel ratio can change while the page is open (the web
    // lowers it on slow devices): the effects follow without being rebuilt.
    bloom.renderScale = pixelRatio;
    if (dof) dof.renderScale = pixelRatio;
    if (ao) {
      // Its smoothing is measured in device pixels; at 2× it works on a
      // half-size buffer, which is the size the look was tuned at.
      ao.configuration.halfRes = pixelRatio >= 1.5;
      ao.configuration.denoiseRadius = 8 * Math.max(1, pixelRatio);
    }
    grain.amount = post.grain * grainGain(pixelRatio);
    grain.cell = Math.max(1, Math.round(pixelRatio));

    fx.bloom.current = bloom;
    fx.dof.current = dof;
    fx.grain.current = withFilm ? grain : null;
  }, [fx, bloom, dof, ao, grain, pixelRatio, post.grain, withFilm]);

  // Resting values of the lens. The timeline may tween `bokehScale` from here.
  const [focusX, focusY, focusZ] = focusTarget;
  useLayoutEffect(() => {
    if (!dof) return;
    dof.target?.set(focusX, focusY, focusZ);
    dof.cocMaterial.focusRange = post.dof.focusRange;
    dof.bokehScale = post.dof.bokehScale;
  }, [dof, focusX, focusY, focusZ, post.dof.focusRange, post.dof.bokehScale]);

  // Tilt-shift: the same lens, blurring by height in the frame as well.
  const tiltKey = post.tiltShift ? JSON.stringify(post.tiltShift) : "";
  useLayoutEffect(() => {
    dof?.setTilt(tiltKey ? JSON.parse(tiltKey) : null);
  }, [dof, tiltKey]);

  return (
    <SyncComposer multisampling={MSAA[quality]} motionBlur={motionBlur}>
      {ao ? <primitive object={ao} dispose={null} /> : null}
      {dof ? <primitive object={dof} dispose={null} /> : null}
      <primitive object={bloom} dispose={null} />
      {fringe ? <primitive object={fringe} dispose={null} /> : null}
      <ToneMapping mode={TONE_MAPPING[post.toneMapping]} />
      {grade ? <primitive object={grade} dispose={null} /> : null}
      {post.vignette && quality !== "low" ? (
        <Vignette offset={post.vignette.offset} darkness={post.vignette.darkness} />
      ) : null}
      {withFilm ? <primitive object={grain} dispose={null} /> : null}
    </SyncComposer>
  );
});
