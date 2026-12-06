import { BlendFunction, Effect } from "postprocessing";
import { Color, LinearSRGBColorSpace, Uniform } from "three";

/**
 * Colour grade: temperature, saturation, contrast and split toning (one tint
 * for the shadows, another for the highlights). It goes AFTER tone mapping and
 * before the vignette and the grain, and works in display space, where "a bit
 * more contrast" means what the eye expects.
 *
 * The tints keep the brightness of the picture: only their hue goes in, so a
 * blue in the shadows cools them without lifting the blacks.
 */
const fragmentShader = /* glsl */ `
uniform float contrast;
uniform float saturation;
uniform float temperature;
uniform vec3 shadowTint;
uniform vec3 highlightTint;
uniform float tintMix;

const vec3 MF_LUMA = vec3(0.2126, 0.7152, 0.0722);

vec3 gradeToDisplay(vec3 c) {
  vec3 low = c * 12.92;
  vec3 high = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
  return mix(low, high, step(vec3(0.0031308), c));
}

vec3 gradeToLinear(vec3 c) {
  vec3 low = c / 12.92;
  vec3 high = pow((max(c, vec3(0.0)) + 0.055) / 1.055, vec3(2.4));
  return mix(low, high, step(vec3(0.04045), c));
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 color = gradeToDisplay(clamp(inputColor.rgb, 0.0, 1.0));

  // Warm pushes red up and blue down; cool, the other way round.
  color *= vec3(1.0 + temperature * 0.12, 1.0, 1.0 - temperature * 0.12);

  float luma = dot(color, MF_LUMA);
  color = mix(vec3(luma), color, saturation);
  color = (color - 0.5) * contrast + 0.5;

  luma = clamp(dot(color, MF_LUMA), 0.0, 1.0);
  vec3 cool = shadowTint - dot(shadowTint, MF_LUMA);
  vec3 warm = highlightTint - dot(highlightTint, MF_LUMA);
  float low = (1.0 - luma) * (1.0 - luma);
  float high = luma * luma;
  color += tintMix * (cool * low + warm * high);

  outputColor = vec4(gradeToLinear(clamp(color, 0.0, 1.0)), inputColor.a);
}
`;

export type Grade = {
  contrast: number;
  saturation: number;
  temperature: number;
  shadows: string;
  highlights: string;
  mix: number;
};

export class GradeEffect extends Effect {
  constructor(grade: Grade) {
    super("GradeEffect", fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["contrast", new Uniform(grade.contrast)],
        ["saturation", new Uniform(grade.saturation)],
        ["temperature", new Uniform(grade.temperature)],
        // The tints are used as painted (display values), not as light.
        ["shadowTint", new Uniform(new Color().setStyle(grade.shadows, LinearSRGBColorSpace))],
        ["highlightTint", new Uniform(new Color().setStyle(grade.highlights, LinearSRGBColorSpace))],
        ["tintMix", new Uniform(grade.mix)],
      ]),
    });
  }
}
