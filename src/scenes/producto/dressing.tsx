"use client";

import { RoundedBox } from "@react-three/drei";
import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BackSide,
  Object3D,
  type Group,
  type InstancedMesh,
  type MeshBasicMaterial,
} from "three";
import { createRandom } from "../../lib/prng";
import { ContactShadow } from "../parts/ContactShadow";

/**
 * What stands around the product of the "producto" format: ice (or crystal)
 * cubes on the floor and, on a cold can, the drops of its condensation.
 * Positions are seeded: the same set on every machine.
 */

export type CubeSpot = {
  x: number;
  z: number;
  size: number;
  /** Turn round its vertical axis at rest. */
  turn: number;
};

// Round the product, as angles from its front (+z) and distances from its side.
const CUBE_RING = [
  { angle: -1.0, out: 0.1, size: 0.2 },
  { angle: -1.8, out: 0.3, size: 0.17 },
  { angle: 0.95, out: 0.12, size: 0.18 },
  { angle: 1.95, out: 0.26, size: 0.21 },
  { angle: -0.42, out: 0.44, size: 0.13 },
  { angle: 2.75, out: 0.3, size: 0.19 },
];

/**
 * Where the cubes rest: in a loose ring round the product, never in front of
 * its label. `reach` is how far the product itself gets from its axis and
 * `squeeze` narrows the ring for a tall frame (0–1].
 */
export const layoutCubes = (reach: number, squeeze: number): CubeSpot[] => {
  const random = createRandom(73);
  return CUBE_RING.map(({ angle, out, size }) => {
    const radius = reach + size * 0.75 + out;
    return {
      x: Math.sin(angle) * radius * squeeze,
      z: Math.cos(angle) * radius,
      size,
      turn: random() * Math.PI,
    };
  });
};

type CubeProps = {
  spot: CubeSpot;
  /** Ice for a drink; a block of polished acrylic for anything else. */
  solid?: boolean;
  color: string;
  core: string;
  shadow: string;
  /** How dark its contact shadow is at rest. */
  shadowOn: number;
  groupRef: (group: Group | null) => void;
  shadowRef: (material: MeshBasicMaterial | null) => void;
};

/**
 * One cube of ice: a clear shell that picks up every light of the set and a
 * cloudy heart, as real ice has. No refraction (it would cost a second draw
 * of the whole scene): what sells it is the reflections and the rounded edge.
 */
export const IceCube = memo(function IceCube({
  spot,
  solid = false,
  color,
  core,
  shadow,
  shadowOn,
  groupRef,
  shadowRef,
}: CubeProps) {
  const material = useRef<MeshBasicMaterial>(null);
  useLayoutEffect(() => {
    shadowRef(material.current);
    return () => shadowRef(null);
    // The callback changes on every render; the material does not.
  }, []);
  const { size } = spot;
  return (
    <>
      <ContactShadow
        position={[spot.x, 0.004, spot.z]}
        size={[size * 2.3, size * 2.3]}
        opacity={shadowOn}
        color={shadow}
        materialRef={material}
      />
      <group ref={groupRef} position={[spot.x, size / 2, spot.z]} rotation-y={spot.turn}>
        {solid ? (
          <RoundedBox args={[size, size, size]} radius={size * 0.09} smoothness={5} castShadow>
            <meshPhysicalMaterial
              color={color}
              roughness={0.16}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.06}
              envMapIntensity={1.4}
            />
          </RoundedBox>
        ) : (
          <>
            {/*
              Ice has no colour of its own either: a faint shade over what is
              behind it, a frosted heart, and the lights it mirrors on its far
              faces and on its near ones, added on top.
            */}
            <RoundedBox args={[size, size, size]} radius={size * 0.17} smoothness={5} renderOrder={3}>
              <meshBasicMaterial color={shadow} transparent opacity={0.16} depthWrite={false} />
            </RoundedBox>
            <mesh renderOrder={4} rotation={[0.5, spot.turn, 0.9]} scale={size * 0.27}>
              <icosahedronGeometry args={[1, 0]} />
              <meshStandardMaterial
                color={core}
                roughness={0.6}
                flatShading
                transparent
                opacity={0.3}
                depthWrite={false}
              />
            </mesh>
            <RoundedBox
              args={[size * 0.95, size * 0.95, size * 0.95]}
              radius={size * 0.16}
              smoothness={5}
              renderOrder={5}
            >
              <meshPhysicalMaterial
                color="#000000"
                side={BackSide}
                roughness={0.12}
                metalness={0}
                blending={AdditiveBlending}
                transparent
                depthWrite={false}
                envMapIntensity={1.3}
              />
            </RoundedBox>
            <RoundedBox args={[size, size, size]} radius={size * 0.17} smoothness={5} renderOrder={6}>
              <meshPhysicalMaterial
                color={color}
                roughness={0.05}
                metalness={0}
                clearcoat={1}
                clearcoatRoughness={0.03}
                ior={1.31}
                blending={AdditiveBlending}
                transparent
                opacity={0.1}
                depthWrite={false}
                envMapIntensity={2.4}
              />
            </RoundedBox>
          </>
        )}
      </group>
    </>
  );
});

type DropletsProps = {
  /** Radius of the cylinder they sit on. */
  radius: number;
  from: number;
  to: number;
  count: number;
};

const dummy = new Object3D();

/**
 * Condensation: hundreds of small drops on a cold can. A drop of water has
 * no colour of its own: what is seen of it is the lights it mirrors. So each
 * is a flattened bead that ADDS its reflections to the label behind and
 * nothing else. Out of focus they sparkle; in a close-up they are what makes
 * the can look cold.
 */
export const Droplets = memo(function Droplets({ radius, from, to, count }: DropletsProps) {
  const mesh = useRef<InstancedMesh>(null);
  const drops = useMemo(() => {
    const random = createRandom(211);
    return Array.from({ length: count }, () => {
      // Mostly mist, a few fat drops that have started to run.
      const fat = random() < 0.12;
      return {
        angle: random() * Math.PI * 2,
        y: from + random() * (to - from),
        size: fat ? 0.008 + random() * 0.006 : 0.0028 + random() * 0.004,
        run: fat ? 1.25 + random() * 0.5 : 1,
      };
    });
  }, [count, from, to]);

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    drops.forEach((drop, index) => {
      dummy.position.set(Math.sin(drop.angle) * radius, drop.y, Math.cos(drop.angle) * radius);
      dummy.rotation.set(0, drop.angle, 0);
      dummy.scale.set(drop.size, drop.size * drop.run, drop.size * 0.5);
      dummy.updateMatrix();
      instanced.setMatrixAt(index, dummy.matrix);
    });
    instanced.instanceMatrix.needsUpdate = true;
  }, [drops, radius]);

  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} frustumCulled={false}>
      <sphereGeometry args={[1, 14, 12]} />
      <meshPhysicalMaterial
        color="#000000"
        roughness={0.07}
        metalness={0}
        clearcoat={1}
        clearcoatRoughness={0.03}
        blending={AdditiveBlending}
        transparent
        envMapIntensity={2.4}
        depthWrite={false}
      />
    </instancedMesh>
  );
});
