"use client";

import { Bloom, DepthOfField, ToneMapping, Vignette } from "@react-three/postprocessing";
import {
  ToneMappingMode,
  type BloomEffect,
  type DepthOfFieldEffect,
} from "postprocessing";
import { memo, useEffect, useLayoutEffect, useMemo, type RefObject } from "react";
import type { SceneStyle } from "../../styles/types";
import { GrainEffect } from "./GrainEffect";
import { SyncComposer } from "./SyncComposer";

export type Quality = "high" | "medium" | "low";

export type PostFXRefs = {
  bloom: RefObject<BloomEffect | null>;
  dof: RefObject<DepthOfFieldEffect | null>;
  grain: RefObject<GrainEffect | null>;
};

const TONE_MAPPING = {
  aces: ToneMappingMode.ACES_FILMIC,
  agx: ToneMappingMode.AGX,
  neutral: ToneMappingMode.NEUTRAL,
} as const;

type Props = {
  post: SceneStyle["post"];
  quality: Quality;
  /** World-space point the lens focuses on. */
  focusTarget: [number, number, number];
  fx: PostFXRefs;
};

/**
 * Bloom + depth of field + tone mapping + vignette + grain.
 *
 * Uses SyncComposer instead of the stock <EffectComposer>, which is not ready
 * on the first drawn frame (black stills in Remotion). See SyncComposer.tsx.
 *
 * Memoised on purpose: rebuilding the composer recompiles shaders, so this
 * component must not re-render on every video frame. Anything that changes
 * over time (bloom intensity, bokeh, grain seed) is tweened through `fx` refs
 * by the timeline instead of through React props.
 *
 *  - high:   everything (videos, desktop)
 *  - medium: no depth of field, no MSAA
 *  - low:    bloom at half resolution + tone mapping only
 */
export const PostFX = memo(function PostFX({ post, quality, focusTarget, fx }: Props) {
  const grain = useMemo(() => new GrainEffect(), []);
  useEffect(() => () => grain.dispose(), [grain]);
  useLayoutEffect(() => {
    grain.amount = post.grain;
  }, [grain, post.grain]);

  const withDof = quality === "high" && post.dof.bokehScale > 0;
  const withGrain = quality !== "low" && post.grain > 0;

  return (
    <SyncComposer multisampling={quality === "high" ? 4 : 0}>
      {withDof ? (
        <DepthOfField
          ref={fx.dof}
          target={focusTarget}
          focusRange={post.dof.focusRange}
          bokehScale={post.dof.bokehScale}
          resolutionScale={0.5}
        />
      ) : null}
      <Bloom
        ref={fx.bloom}
        mipmapBlur
        intensity={post.bloom.intensity}
        luminanceThreshold={post.bloom.threshold}
        luminanceSmoothing={post.bloom.smoothing}
        radius={post.bloom.radius}
        resolutionScale={quality === "low" ? 0.5 : 1}
      />
      <ToneMapping mode={TONE_MAPPING[post.toneMapping]} />
      {post.vignette && quality !== "low" ? (
        <Vignette offset={post.vignette.offset} darkness={post.vignette.darkness} />
      ) : null}
      {withGrain ? <primitive ref={fx.grain} object={grain} dispose={null} /> : null}
    </SyncComposer>
  );
});
