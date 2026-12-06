"use client";

import { memo } from "react";
import { BackSide } from "three";
import { useCanvasTexture } from "./canvasTexture";

type Props = {
  /**
   * Colours of the sky from the zenith down to the horizon. Two to five; the
   * last one is the glow on the horizon.
   */
  colors: readonly string[];
  /** Colour under the horizon (what a mirror floor shows of the "ground"). */
  ground: string;
  /** How far up the sky the horizon colours reach, 0–1. Lower = a thinner glow. */
  horizon?: number;
  radius?: number;
};

/**
 * The backdrop of a scene that is a place: a dome painted with a gradient,
 * from the colour overhead to a glow on the horizon. A flat backdrop reads as
 * "nothing there"; a gradient reads as air and gives reflective floors and
 * glossy materials something to mirror.
 *
 * The fog does not touch it, so the horizon stays clean while the far
 * buildings melt into it. The banding an 8-bit gradient would show is taken
 * care of by the dithering at the end of <PostFX>.
 */
export const SkyDome = memo(function SkyDome({ colors, ground, horizon = 0.5, radius = 90 }: Props) {
  const key = colors.join("|");
  const map = useCanvasTexture(
    8,
    1024,
    (context, width, height) => {
      // The top half of the picture is the sky, the bottom half what lies
      // under the horizon.
      const sky = context.createLinearGradient(0, 0, 0, height / 2);
      const stops = colors.length > 1 ? colors : [colors[0] ?? "#000000", colors[0] ?? "#000000"];
      // A camera near the ground only sees the lowest third of the dome, so
      // the colours gather towards the horizon (`horizon` = 0.5 spreads them
      // evenly, less packs them lower).
      const gather = Math.min(2, Math.max(0.2, horizon * 2));
      stops.forEach((color, index) => {
        sky.addColorStop((index / (stops.length - 1)) ** gather, color);
      });
      context.fillStyle = sky;
      context.fillRect(0, 0, width, height / 2);

      const below = context.createLinearGradient(0, height / 2, 0, height);
      below.addColorStop(0, stops[stops.length - 1]);
      below.addColorStop(0.12, ground);
      below.addColorStop(1, ground);
      context.fillStyle = below;
      context.fillRect(0, height / 2, width, height / 2);
    },
    [key, ground, horizon],
  );

  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[radius, 48, 32]} />
      <meshBasicMaterial map={map} side={BackSide} fog={false} depthWrite={false} toneMapped={false} />
    </mesh>
  );
});
