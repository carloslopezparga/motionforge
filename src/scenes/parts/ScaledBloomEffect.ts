import { BloomEffect } from "postprocessing";

type Options = NonNullable<ConstructorParameters<typeof BloomEffect>[0]> & {
  /** Device pixels per composition pixel (2 for a frame rendered at 2×). */
  renderScale?: number;
};

/**
 * Bloom whose halo keeps its size ON SCREEN whatever the render scale.
 *
 * The stock mipmap bloom halves the picture a fixed number of times, so its
 * widest halo is a fixed number of DEVICE pixels: render the same frame at 2×
 * and every glow shrinks to half its reach. A look tuned at 1080 px (in the
 * gallery, in Remotion Studio) would not match the 2160 px render.
 *
 * Here the bright-pass and the mip chain always work at composition size
 * (device size / renderScale). The glow is low-frequency by nature, so
 * nothing is lost, and the 2× render gets its bloom for a quarter of the cost.
 */
export class ScaledBloomEffect extends BloomEffect {
  private scale: number;
  private device: { width: number; height: number } | undefined;

  constructor({ renderScale = 1, ...options }: Options = {}) {
    super(options);
    this.scale = Math.max(1, renderScale);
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

  override setSize(width: number, height: number): void {
    this.device = { width, height };
    super.setSize(width, height);
    // `scale` is still undefined while the parent constructor runs.
    const scale = this.scale ?? 1;
    if (scale === 1) return;
    const w = Math.max(1, Math.round(width / scale));
    const h = Math.max(1, Math.round(height / scale));
    this.luminancePass.setSize(w, h);
    this.mipmapBlurPass.setSize(w, h);
  }
}
