"use client";

import { memo, type RefObject } from "react";
import type { Mesh, MeshBasicMaterial } from "three";
import { paintSpot, useCanvasTexture } from "./canvasTexture";

type Props = {
  position?: [number, number, number];
  /** Footprint of the shadow on the floor: [width, depth]. About 1.5× the object's. */
  size: [number, number];
  /** How dark it is right under the object, 0–1. */
  opacity?: number;
  /** A tint for the shadow: near-black of the floor's own colour reads best. */
  color?: string;
  /** The timeline shrinks or fades it through these as the object leaves the floor. */
  meshRef?: RefObject<Mesh | null>;
  materialRef?: RefObject<MeshBasicMaterial | null>;
};

const FLAT = -Math.PI / 2;

/**
 * Contact shadow: the soft dark patch right where something rests on the
 * floor. It is what stops an object from floating, and on a mirror floor it
 * also dims the reflection next to the object, as a real one would.
 *
 * A painted patch, not a computed shadow: it costs nothing and it never
 * flickers. Give the object a real shadow as well (<SunLight shadowArea>) when
 * its shape should be read on the floor.
 */
export const ContactShadow = memo(function ContactShadow({
  position = [0, 0.004, 0],
  size,
  opacity = 0.7,
  color = "#000000",
  meshRef,
  materialRef,
}: Props) {
  const spot = useCanvasTexture(256, 256, paintSpot, [], "data");
  return (
    <group position={position} rotation-x={FLAT} scale={[size[0], size[1], 1]}>
      <mesh ref={meshRef} renderOrder={2}>
        <planeGeometry />
        <meshBasicMaterial
          ref={materialRef}
          color={color}
          alphaMap={spot}
          transparent
          opacity={opacity}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
});
