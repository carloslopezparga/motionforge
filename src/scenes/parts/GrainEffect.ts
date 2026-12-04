import { BlendFunction, Effect } from "postprocessing";
import { Uniform } from "three";

/**
 * Deterministic film grain.
 *
 * The stock Noise effect animates with wall-clock time, which flickers when
 * Remotion renders frames in parallel. Here the pattern depends only on the
 * pixel and on `seed`, and `seed` is tweened by the scene's GSAP timeline.
 */
const fragmentShader = /* glsl */ `
uniform float seed;
uniform float amount;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 pixel = floor(uv * resolution);
  float frame = floor(seed);
  float noise = hash12(pixel + vec2(frame * 37.0, frame * 17.0)) - 0.5;
  // Film holds less grain in crushed blacks and clipped whites.
  float luma = dot(inputColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  float weight = mix(0.3, 1.0, 1.0 - abs(clamp(luma, 0.0, 1.0) * 2.0 - 1.0));
  outputColor = vec4(inputColor.rgb + noise * amount * weight, inputColor.a);
}
`;

export class GrainEffect extends Effect {
  constructor({ amount = 0.06, seed = 0 }: { amount?: number; seed?: number } = {}) {
    super("GrainEffect", fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["seed", new Uniform(seed)],
        ["amount", new Uniform(amount)],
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
}
