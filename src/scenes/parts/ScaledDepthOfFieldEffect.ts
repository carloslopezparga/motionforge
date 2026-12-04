import { DepthOfFieldEffect } from "postprocessing";
import type { Camera } from "three";

type Options = NonNullable<ConstructorParameters<typeof DepthOfFieldEffect>[1]> & {
  /** Device pixels per composition pixel (2 for a frame rendered at 2×). */
  renderScale?: number;
};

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
 */
export class ScaledDepthOfFieldEffect extends DepthOfFieldEffect {
  private scale: number;
  private device: { width: number; height: number } | undefined;
  private resizing = false;

  constructor(camera: Camera, { renderScale = 1, ...options }: Options = {}) {
    super(camera, options);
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
