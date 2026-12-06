import { BlendFunction, Effect, EffectAttribute } from "postprocessing";
import { Uniform } from "three";

/**
 * Lens fringes: red and blue drift apart towards the corners, along the line
 * from the centre of the picture, as in a real lens. Nothing moves in the
 * middle of the frame, where the subject is.
 *
 * `amount` is the drift at the corner as a fraction of the frame's short side,
 * so it is the same on screen at any render size.
 *
 * It reads its neighbours from the picture it is handed, so it has to be the
 * FIRST effect of its pass (SyncComposer takes care of that).
 */
const fragmentShader = /* glsl */ `
uniform float amount;

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 fromCentre = uv - 0.5;
  // Square pixels: the fringe is as long across the frame as up and down.
  vec2 shape = vec2(max(1.0, aspect), max(1.0, 1.0 / aspect));
  vec2 offset = fromCentre * shape;
  float reach = dot(offset, offset) / dot(shape * 0.5, shape * 0.5);
  vec2 shift = normalize(offset + 1e-6) * amount * reach / shape;

  float red = texture2D(inputBuffer, uv + shift).r;
  float blue = texture2D(inputBuffer, uv - shift).b;
  outputColor = vec4(red, inputColor.g, blue, inputColor.a);
}
`;

export class FringeEffect extends Effect {
  constructor(amount = 0.001) {
    super("FringeEffect", fragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map<string, Uniform>([["amount", new Uniform(amount)]]),
    });
  }

  get amount(): number {
    return this.uniforms.get("amount")!.value as number;
  }

  set amount(value: number) {
    this.uniforms.get("amount")!.value = value;
  }
}
