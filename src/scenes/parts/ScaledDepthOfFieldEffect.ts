import { DepthOfFieldEffect } from "postprocessing";
import { Uniform, type Camera } from "three";

type Options = NonNullable<ConstructorParameters<typeof DepthOfFieldEffect>[1]> & {
  /** Device pixels per composition pixel (2 for a frame rendered at 2×). */
  renderScale?: number;
};

/**
 * The band of a tilt-shift lens: what lies outside a horizontal strip of the
 * picture is blurred whatever its distance, as in a photo of a scale model.
 * `focus` is the strip's centre (-1 bottom … 1 top), `band` its half height
 * and `feather` how far the blur takes to build up (same units); `blur` is
 * how much of the lens's full blur the rest of the picture gets (0–1).
 */
export type Tilt = { focus: number; band: number; feather: number; blur: number };

/** What a timeline (or the camera) may move of the band. */
export type TiltHandle = { focus: number; blur: number };

// The last statement of the library's circle-of-confusion shader: how blurred
// a pixel is from its distance alone. The band is added right there.
const COC_END =
  /gl_FragColor\.rg\s*=\s*magnitude\s*\*\s*vec2\(\s*step\(\s*signedDistance\s*,\s*0\.0\s*\)\s*,\s*step\(\s*0\.0\s*,\s*signedDistance\s*\)\s*\)\s*;/;
const MAIN = /void\s+main\s*\(\s*\)/;

const TILT_UNIFORMS = /* glsl */ `
uniform float tiltFocus;
uniform float tiltBand;
uniform float tiltFeather;
uniform float tiltBlur;
`;

// Under the strip is what stands nearer the camera, over it what is further
// away: the blur goes to the near field (red) or the far one (green), so it
// spills over the subject from the front and never from behind.
const TILT_COC = /* glsl */ `
vec2 mfCoc = magnitude * vec2(step(signedDistance, 0.0), step(0.0, signedDistance));
float mfAway = (vUv.y * 2.0 - 1.0) - tiltFocus;
float mfTilt = tiltBlur * smoothstep(tiltBand, tiltBand + max(tiltFeather, 1e-4), abs(mfAway));
gl_FragColor.rg = max(mfCoc, mfTilt * vec2(step(mfAway, 0.0), step(0.0, mfAway)));
`;

/**
 * Depth of field that looks the same whatever the render scale.
 *
 * The stock effect measures its blur in DEVICE pixels, and its masks and
 * falloff are tied to that number too, so the same frame rendered at 2× comes
 * out half as blurred. Here every internal buffer is sized from the
 * composition (device size / renderScale): the blur is worked out exactly as
 * in a 1080 px render and laid over the full-size picture. Whatever is in
 * focus keeps every pixel of the 2× render; only what is blurred anyway is
 * computed smaller.
 *
 * It is also the project's tilt-shift lens (`setTilt`): the same blur, with
 * its bokeh discs, driven by the height in the frame as well as by distance.
 */
export class ScaledDepthOfFieldEffect extends DepthOfFieldEffect {
  private scale: number;
  private device: { width: number; height: number } | undefined;
  private resizing = false;
  private tiltOn = false;
  private readonly tiltHandle: TiltHandle;

  constructor(camera: Camera, { renderScale = 1, ...options }: Options = {}) {
    super(camera, options);
    this.scale = Math.max(1, renderScale);

    const material = this.cocMaterial;
    const source = material.fragmentShader;
    const uniforms = material.uniforms;
    uniforms.tiltFocus = new Uniform(0);
    uniforms.tiltBand = new Uniform(1);
    uniforms.tiltFeather = new Uniform(1);
    uniforms.tiltBlur = new Uniform(0);
    if (COC_END.test(source) && MAIN.test(source)) {
      material.fragmentShader = source
        .replace(MAIN, (main) => `${TILT_UNIFORMS}${main}`)
        .replace(COC_END, TILT_COC);
      material.needsUpdate = true;
    } else {
      console.warn("MotionForge: tilt-shift is off (the depth-of-field shader has changed).");
    }

    this.tiltHandle = {
      get focus() {
        return uniforms.tiltFocus.value as number;
      },
      set focus(value: number) {
        uniforms.tiltFocus.value = value;
      },
      get blur() {
        return uniforms.tiltBlur.value as number;
      },
      set blur(value: number) {
        uniforms.tiltBlur.value = value;
      },
    };
  }

  /** Device pixels per composition pixel. Can change at any time. */
  get renderScale(): number {
    return this.scale;
  }

  set renderScale(value: number) {
    const scale = Math.max(1, value);
    if (scale === this.scale) return;
    this.scale = scale;
    if (this.device) this.setSize(this.device.width, this.device.height);
  }

  /** The band of the tilt-shift lens, or null for an ordinary lens. */
  setTilt(tilt: Tilt | null): void {
    const uniforms = this.cocMaterial.uniforms;
    this.tiltOn = Boolean(tilt && tilt.blur > 0);
    uniforms.tiltFocus.value = tilt?.focus ?? 0;
    uniforms.tiltBand.value = tilt?.band ?? 1;
    uniforms.tiltFeather.value = tilt?.feather ?? 1;
    uniforms.tiltBlur.value = tilt?.blur ?? 0;
  }

  /** The band's centre and strength, to follow a subject; null without tilt-shift. */
  get tilt(): TiltHandle | null {
    return this.tiltOn ? this.tiltHandle : null;
  }

  override setSize(width: number, height: number): void {
    // The parent re-enters setSize (through its `resolution` listener) with
    // the size it was just given: that one is already reduced.
    if (this.resizing) {
      super.setSize(width, height);
      return;
    }
    this.device = { width, height };
    const scale = this.scale ?? 1;
    this.resizing = true;
    try {
      super.setSize(
        Math.max(1, Math.round(width / scale)),
        Math.max(1, Math.round(height / scale)),
      );
    } finally {
      this.resizing = false;
    }
  }
}
