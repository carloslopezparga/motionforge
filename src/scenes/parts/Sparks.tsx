"use client";

import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Color, Matrix4, Quaternion, Vector3, type Group, type InstancedMesh } from "three";
import { createRandom } from "../../lib/prng";

type Props = {
  groupRef: RefObject<Group | null>;
  count: number;
  color: string;
  /** Multiplier over the colour. Above 1 the sparks bloom. */
  intensity: number;
  seed?: number;
};

/**
 * A shell of tiny glowing points around the object. They cost one draw call
 * and give the depth of field something to turn into bokeh.
 * Positions are seeded: identical on every machine and every frame.
 */
export const Sparks = memo(function Sparks({
  groupRef,
  count,
  color,
  intensity,
  seed = 7,
}: Props) {
  const mesh = useRef<InstancedMesh>(null);

  const matrices = useMemo(() => {
    const random = createRandom(seed);
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    return Array.from({ length: count }, () => {
      // Uniform direction on a sphere, radius biased towards the object.
      const u = random() * 2 - 1;
      const phi = random() * Math.PI * 2;
      const radius = 1.9 + Math.pow(random(), 1.6) * 3.4;
      const flat = Math.sqrt(1 - u * u);
      position.set(
        Math.cos(phi) * flat * radius,
        u * radius * 0.8,
        Math.sin(phi) * flat * radius,
      );
      const size = 0.008 + Math.pow(random(), 3) * 0.03;
      scale.setScalar(size);
      return matrix.compose(position, rotation, scale).clone();
    });
  }, [count, seed]);

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    matrices.forEach((matrix, i) => instanced.setMatrixAt(i, matrix));
    instanced.instanceMatrix.needsUpdate = true;
  }, [matrices]);

  const hdrColor = useMemo(
    () => new Color(color).multiplyScalar(intensity),
    [color, intensity],
  );

  return (
    <group ref={groupRef}>
      <instancedMesh
        key={count}
        ref={mesh}
        args={[undefined, undefined, count]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshBasicMaterial color={hdrColor} />
      </instancedMesh>
    </group>
  );
});
