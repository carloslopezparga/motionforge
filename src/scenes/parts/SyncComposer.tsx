"use client";

import { useFrame, useThree } from "@react-three/fiber";
import {
  EffectComposerContext,
  disposePassWithoutEffects,
  readGroupChildren,
} from "@react-three/postprocessing";
import {
  Effect,
  EffectAttribute,
  EffectComposer as ComposerImpl,
  EffectPass,
  Pass,
} from "postprocessing";
import { use, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { HalfFloatType, NoToneMapping, Vector2, type Camera, type Group } from "three";
import { FIRST_DRAW_EVENT } from "./drawEvent";
import { SubFrameClock, SubFrameRenderPass } from "./SubFrameRenderPass";
import { useNudge } from "./useNudge";

/**
 * Synchronous replacement for <EffectComposer> from @react-three/postprocessing.
 *
 * Why it exists: the stock composer is created in a passive effect and builds
 * its passes over several later commits. On the web nobody notices (the first
 * frames are simply drawn without effects), but Remotion draws exactly ONE
 * frame right after the first commit, so every still and the first frame of
 * every video came out black.
 *
 * This one builds the composer and its passes in layout effects of the same
 * commit that mounts the scene, so the very first draw already has the full
 * chain. It keeps using the library's effect components (<Bloom>,
 * <DepthOfField>, <ToneMapping>, <Vignette>...) as children, and it also
 * takes whole passes (the ambient occlusion of n8ao, for one).
 *
 * Not supported (they need the stock composer's normal pass or selection
 * plumbing): SSAO, Outline, SelectiveBloom.
 *
 * Motion blur lives here too, because it is a way of DRAWING the scene: with
 * `motionBlur` and a clock to ask (Remotion's <FrameTimeline>), every frame is
 * the average of several moments. See SubFrameRenderPass.ts.
 *
 * Architecture note: this is the only useFrame in the project and it only
 * DRAWS. It never animates anything; all motion comes from the GSAP timeline.
 */

type Node = Effect | Pass;

const isNode = (object: unknown): object is Node =>
  object instanceof Effect || object instanceof Pass;

const isConvolution = (effect: Effect) =>
  (effect.getAttributes() & EffectAttribute.CONVOLUTION) !== 0;

const readsMainUv = (effect: Effect) => /mainUv/.test(effect.getFragmentShader() ?? "");

/**
 * Merge consecutive effects into as few EffectPass instances as possible.
 * A convolution effect (blur, depth of field, lens fringes...) reads the
 * picture its pass was handed, not what the effects before it made of it, so
 * it always opens a new pass; and it cannot share one with an effect that
 * offsets the UVs.
 */
const buildPasses = (nodes: Node[], camera: Camera) => {
  const passes: { pass: Pass; generated: boolean }[] = [];

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];

    if (!(node instanceof Effect)) {
      passes.push({ pass: node, generated: false });
      continue;
    }

    const effects = [node];
    let convolution = isConvolution(node);
    let mainUv = readsMainUv(node);

    for (let next = nodes[i + 1]; next instanceof Effect; next = nodes[i + 1]) {
      const nextConvolution = isConvolution(next);
      const nextMainUv = readsMainUv(next);
      if (nextConvolution || (convolution && nextMainUv)) {
        break;
      }
      effects.push(next);
      convolution ||= nextConvolution;
      mainUv ||= nextMainUv;
      i++;
    }

    passes.push({ pass: new EffectPass(camera, ...effects), generated: true });
  }

  return passes;
};

type Live = {
  composer: ComposerImpl;
  nodes: Node[];
  passes: { pass: Pass; generated: boolean }[];
  applied: { width: number; height: number; pixelRatio: number };
  drawn: boolean;
};

const glSize = new Vector2();

export function SyncComposer({
  children,
  multisampling = 4,
  motionBlur = null,
}: {
  children: ReactNode;
  multisampling?: number;
  /** Sub-frames per frame and how long the shutter is open. null = off. */
  motionBlur?: { samples: number; shutter: number } | null;
}) {
  const seek = use(SubFrameClock);
  const samples = motionBlur && seek ? motionBlur.samples : 1;
  const shutter = motionBlur?.shutter ?? 0.5;
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const group = useRef<Group>(null);
  const live = useRef<Live | null>(null);
  const nudge = useNudge();

  // 1. Composer + render pass, inside the first commit.
  useLayoutEffect(() => {
    const previousToneMapping = gl.toneMapping;
    const previousAutoClear = gl.autoClear;
    // Tone mapping is done by the <ToneMapping> effect at the end of the chain.
    gl.toneMapping = NoToneMapping;

    const composer = new ComposerImpl(gl, {
      // Never ask the GPU for more samples than it has.
      multisampling: Math.min(multisampling, gl.capabilities.maxSamples),
      frameBufferType: HalfFloatType,
    });
    const render = new SubFrameRenderPass(scene, camera);
    render.samples = samples;
    render.shutter = shutter;
    render.seek = seek;
    composer.addPass(render);

    const state: Live = {
      composer,
      nodes: [],
      passes: [],
      applied: { width: -1, height: -1, pixelRatio: -1 },
      drawn: false,
    };
    live.current = state;

    return () => {
      live.current = null;
      for (const { pass, generated } of state.passes) {
        composer.removePass(pass);
        if (generated) disposePassWithoutEffects(pass);
      }
      composer.dispose();
      gl.toneMapping = previousToneMapping;
      gl.autoClear = previousAutoClear;
    };
  }, [gl, scene, camera, multisampling, samples, shutter, seek]);

  // 2. Effect passes. Runs on every commit but only rebuilds when the effect
  //    instances under the group actually changed.
  useLayoutEffect(() => {
    const state = live.current;
    if (!state || !group.current) return;
    nudge();

    const nodes = readGroupChildren(group.current, isNode);
    const unchanged =
      nodes.length === state.nodes.length && nodes.every((node, i) => node === state.nodes[i]);
    if (unchanged) return;

    for (const { pass, generated } of state.passes) {
      state.composer.removePass(pass);
      if (generated) disposePassWithoutEffects(pass);
    }
    state.passes = buildPasses(nodes, camera);
    for (const { pass, generated } of state.passes) {
      state.composer.addPass(pass);
      // Re-read near/far now that the scene has configured the camera.
      if (generated) (pass as EffectPass).mainCamera = camera;
    }
    state.nodes = nodes;
  });

  // 3. Draw. Priority 1 takes over R3F's default render.
  useFrame((_, delta) => {
    const state = live.current;
    if (!state) return;

    gl.getSize(glSize);
    const pixelRatio = gl.getPixelRatio();
    const { applied } = state;
    if (
      glSize.width !== applied.width ||
      glSize.height !== applied.height ||
      pixelRatio !== applied.pixelRatio
    ) {
      state.composer.setSize(glSize.width, glSize.height);
      applied.width = glSize.width;
      applied.height = glSize.height;
      applied.pixelRatio = pixelRatio;
    }

    const autoClear = gl.autoClear;
    gl.autoClear = true;
    state.composer.render(delta);
    gl.autoClear = autoClear;

    if (!state.drawn) {
      state.drawn = true;
      gl.domElement.dispatchEvent(new Event(FIRST_DRAW_EVENT, { bubbles: true }));
    }
  }, 1);

  // The library's effect components read this context. Only `camera` and
  // `scene` are used by the effects this project supports.
  const context = useMemo(
    () => ({
      composer: null as unknown as ComposerImpl,
      normalPass: null,
      downSamplingPass: null,
      camera,
      scene,
      resolutionScale: undefined,
      requestRebuild: () => {},
      autoClear: true,
    }),
    [camera, scene],
  );

  return (
    <EffectComposerContext.Provider value={context}>
      <group ref={group}>{children}</group>
    </EffectComposerContext.Provider>
  );
}
