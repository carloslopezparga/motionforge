import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

/**
 * Deterministic film grain + dithering. Must be the LAST effect of the chain.
 *
 * Grain: the stock Noise effect animates with wall-clock time, which flickers
 * when Remotion renders frames in parallel. Here the pattern depends only on
 * the pixel and on `seed`, and `seed` is tweened by the scene's GSAP timeline.
 * A grain is `cell` device pixels wide, so its size on the delivered picture
 * does not depend on the scale the frame was rendered at.
 *
 * Dithering: the picture is computed in 16-bit float but leaves the canvas as
 * 8 bits per channel. Rounding a slow gradient (a vignette, the halo of a
 * bloom, a studio backdrop) to 256 levels draws visible bands. Adding ±1 level
 * of triangular noise in display space right before that rounding trades the
 * bands for noise far below what the eye picks up. It follows `seed` as well.
 */
const fragmentShader = /* glsl */ `
uniform float seed;
uniform float amount;
uniform float cell;
uniform float dither;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 mfToDisplay(vec3 c) {
  vec3 low = c * 12.92;
  vec3 high = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), c));
}

vec3 mfToLinear(vec3 c) {
  vec3 low = c / 12.92;
  vec3 high = pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4));
  return mix(low, high, step(vec3(0.04045), c));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 pixel = floor(uv * resolution);
  float frame = floor(seed);
  vec2 shift = vec2(frame * 37.0, frame * 17.0);

  // One grain per composition pixel: a frame rendered at 2× gets 2×2 px
  // grains, which survive the reduction to the delivery size.
  float noise = hash12(floor(pixel / cell) + shift) - 0.5;
  // Film holds less grain in crushed blacks and clipped whites.
  float luma = dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float weight = mix(0.3, 1.0, 1.0 - abs(clamp(luma, 0.0, 1.0) * 2.0 - 1.0));
  vec3 color = inputColor.rgb + noise * amount * weight;

  if (dither > 0.0) {
    // Triangular noise in [-1, 1], in 8-bit display levels.
    float tri = hash12(pixel + shift + 71.37) + hash12(pixel + shift + 153.71) - 1.0;
    vec3 display = mfToDisplay(clamp(color, 0.0, 1.0)) + tri * dither / 255.0;
    color = mfToLinear(clamp(display, 0.0, 1.0));
  }

  outputColor = vec4(color, inputColor.a);
}
`;

export class GrainEffect extends Effect {
  constructor({
    amount = 0.04,
    seed = 0,
    dither = 1,
  }: { amount?: number; seed?: number; dither?: number } = {}) {
    super("GrainEffect", fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["seed", new Uniform(seed)],
        ["amount", new Uniform(amount)],
        ["cell", new Uniform(1)],
        ["dither", new Uniform(dither)],
      ]),
    });
  }

  get seed(): number {
    return this.uniforms.get("seed")!.value as number;
  }

  set seed(value: number) {
    this.uniforms.get("seed")!.value = value;
  }

  get amount(): number {
    return this.uniforms.get("amount")!.value as number;
  }

  set amount(value: number) {
    this.uniforms.get("amount")!.value = value;
  }

  /** Size of one grain, in device pixels. */
  get cell(): number {
    return this.uniforms.get("cell")!.value as number;
  }

  set cell(value: number) {
    this.uniforms.get("cell")!.value = Math.max(1, value);
  }

  /** Dither strength in 8-bit levels. 1 = standard, 0 = off. */
  get dither(): number {
    return this.uniforms.get("dither")!.value as number;
  }

  set dither(value: number) {
    this.uniforms.get("dither")!.value = value;
  }
}
