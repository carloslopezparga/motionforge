import { createContext } from "react";
import { Pass, RenderPass } from "postprocessing";
import {
  AddEquation,
  CustomBlending,
  HalfFloatType,
  NoBlending,
  OneFactor,
  ShaderMaterial,
  Uniform,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";

/**
 * Motion blur the way a film camera makes it: the shutter stays open for a
 * part of the frame, so the frame is the AVERAGE of several moments.
 *
 * The scene is drawn `samples` times, each a little earlier in the timeline,
 * and the pictures are averaged in linear light before any other effect sees
 * them (bloom, depth of field and tone mapping then work on the blurred
 * picture, as they would on film). The last moment drawn is the frame's own
 * instant, so the depth buffer, the DOM labels pinned to the scene and the
 * state the timeline is left in are exactly those of the frame.
 *
 * Whoever owns the clock (Remotion's <FrameTimeline>) offers `seek` through
 * <SubFrameClock>. Without a clock (the web) the pass draws the scene once.
 */
export type SubFrameSeek = (offsetInFrames: number) => void;

export const SubFrameClock = createContext<SubFrameSeek | null>(null);

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 1.0, 1.0);
}
`;

const fragmentShader = /* glsl */ `
uniform sampler2D map;
uniform float weight;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(map, vUv) * weight;
}
`;

export class SubFrameRenderPass extends Pass {
  /** How many moments make a frame. 1 = no motion blur. */
  samples = 1;
  /** Part of the frame the shutter is open for (0.5 = 180°). */
  shutter = 0.5;
  seek: SubFrameSeek | null = null;

  private readonly inner: RenderPass;
  private readonly sum: WebGLRenderTarget;
  private readonly blend: ShaderMaterial;

  constructor(scene: Scene, camera: Camera) {
    super("SubFrameRenderPass");
    this.needsSwap = false;
    this.needsDepthBlit = true;
    this.inner = new RenderPass(scene, camera);
    this.sum = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
    this.sum.texture.name = "SubFrameRenderPass.Sum";
    this.blend = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { map: new Uniform<Texture | null>(null), weight: new Uniform(1) },
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneFactor,
      blendSrcAlpha: OneFactor,
      blendDstAlpha: OneFactor,
    });
    this.fullscreenMaterial = this.blend;
  }

  override set mainScene(value: Scene) {
    this.inner.mainScene = value;
  }

  override set mainCamera(value: Camera) {
    this.inner.mainCamera = value;
  }

  override setSize(width: number, height: number): void {
    this.inner.setSize(width, height);
    this.sum.setSize(width, height);
  }

  override initialize(
    renderer: WebGLRenderer,
    alpha: boolean,
    frameBufferType: number,
  ): void {
    this.inner.initialize(renderer, alpha, frameBufferType);
  }

  private draw(
    renderer: WebGLRenderer,
    target: WebGLRenderTarget,
    map: Texture,
    weight: number,
    add: boolean,
  ): void {
    this.blend.uniforms.map.value = map;
    this.blend.uniforms.weight.value = weight;
    this.blend.blending = add ? CustomBlending : NoBlending;
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  override render(
    renderer: WebGLRenderer,
    inputBuffer: WebGLRenderTarget,
    outputBuffer: WebGLRenderTarget,
    deltaTime?: number,
    stencilTest?: boolean,
  ): void {
    const count = this.seek ? Math.max(1, Math.round(this.samples)) : 1;
    if (count === 1 || !this.seek) {
      this.inner.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);
      return;
    }

    const autoClear = renderer.autoClear;
    for (let index = 0; index < count; index++) {
      // From the moment the shutter opens to the frame's own instant.
      this.seek((-this.shutter * (count - 1 - index)) / count);
      renderer.autoClear = autoClear;
      this.inner.render(renderer, inputBuffer, outputBuffer, deltaTime, stencilTest);
      // The quads below must not wipe what they are drawn over.
      renderer.autoClear = false;
      this.draw(renderer, this.sum, inputBuffer.texture, 1 / count, index > 0);
    }
    // The average goes back where the next pass expects the scene, over the
    // last moment's picture; its depth buffer is left alone.
    this.draw(renderer, inputBuffer, this.sum.texture, 1, false);
    renderer.autoClear = autoClear;
  }

  override dispose(): void {
    this.inner.dispose();
    this.sum.dispose();
    this.blend.dispose();
    super.dispose();
  }
}
