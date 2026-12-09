"use client";

import { RoundedBox } from "@react-three/drei";
import { memo, useEffect, useMemo, type RefObject } from "react";
import { LatheGeometry, RepeatWrapping, Vector2, type Group } from "three";
import { mix } from "../../formats/palette";
import { brushedMetal, disposeMaps } from "../parts/textures";

/**
 * What lies on the desk of the "boceto" format besides the paper: the pencil
 * that draws, an eraser, a steel rule and a cup of coffee. All primitives.
 */

const FLAT = -Math.PI / 2;

/** A pencil is this long and this thick, in the scene's units. */
export const PENCIL = { length: 0.9, radius: 0.019 };

type PencilProps = {
  /** The origin of the group is the pencil's TIP: turn it and it pivots on the paper. */
  groupRef: RefObject<Group | null>;
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  /** Colour of the eraser on its end. */
  rubber: string;
};

export const Pencil = memo(function Pencil({ groupRef, position, rotation, color, rubber }: PencilProps) {
  const { length, radius } = PENCIL;
  const lead = 0.03;
  const wood = 0.085;
  const ferrule = 0.06;
  const eraser = 0.05;
  const body = length - lead - wood - ferrule - eraser;
  return (
    <group ref={groupRef} position={position} rotation={rotation}>
      {/* Cones point up by default: turned over, their point is the tip. */}
      <mesh position-y={lead / 2} rotation-x={Math.PI} castShadow>
        <coneGeometry args={[radius * 0.34, lead, 12]} />
        <meshStandardMaterial color="#2a2c31" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position-y={lead + wood / 2} castShadow>
        <cylinderGeometry args={[radius, radius * 0.34, wood, 12]} />
        <meshStandardMaterial color="#d9b38a" roughness={0.8} />
      </mesh>
      <mesh position-y={lead + wood + body / 2} castShadow>
        <cylinderGeometry args={[radius, radius, body, 6]} />
        <meshPhysicalMaterial color={color} roughness={0.35} clearcoat={0.8} clearcoatRoughness={0.2} flatShading />
      </mesh>
      <mesh position-y={lead + wood + body + ferrule / 2} castShadow>
        <cylinderGeometry args={[radius * 1.04, radius * 1.04, ferrule, 20]} />
        <meshStandardMaterial color="#d5d8dd" metalness={1} roughness={0.28} />
      </mesh>
      <mesh position-y={lead + wood + body + ferrule + eraser / 2} castShadow>
        <cylinderGeometry args={[radius * 0.96, radius * 0.96, eraser, 20]} />
        <meshStandardMaterial color={rubber} roughness={0.85} />
      </mesh>
    </group>
  );
});

type DeskProps = {
  /** The video's colours, already mixed for the room. */
  sleeve: string;
  rubber: string;
  cup: string;
  /** Left edge of the sheet: the rule and the eraser lie beside it. */
  left: number;
  /** Where the cup stands: the steam rises from there. */
  cupAt: [number, number, number];
};

/** The cup, turned on a lathe like everything else here. */
export const CUP = { radius: 0.2, height: 0.4 };

export const DeskThings = memo(function DeskThings({ sleeve, rubber, cup, left, cupAt }: DeskProps) {
  const metal = useMemo(() => {
    const maps = brushedMetal(17);
    for (const texture of [maps.roughnessMap, maps.normalMap]) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.set(1, 8);
    }
    return maps;
  }, []);
  useEffect(() => () => disposeMaps(metal), [metal]);

  const mug = useMemo(() => {
    const { radius, height } = CUP;
    const wall = 0.022;
    return new LatheGeometry(
      [
        new Vector2(0, 0),
        new Vector2(radius * 0.86, 0),
        new Vector2(radius * 0.94, 0.02),
        new Vector2(radius, height * 0.5),
        new Vector2(radius, height - 0.01),
        new Vector2(radius - wall / 2, height),
        new Vector2(radius - wall, height - 0.01),
        new Vector2(radius - wall, height * 0.2),
        new Vector2(0, height * 0.2),
      ],
      64,
    );
  }, []);
  useEffect(() => () => mug.dispose(), [mug]);

  return (
    <>
      {/* A steel rule along the sheet's left edge. */}
      <mesh position={[left - 0.2, 0.006, 0.05]} rotation-y={0.05} castShadow receiveShadow>
        <boxGeometry args={[0.16, 0.012, 1.7]} />
        <meshStandardMaterial
          color="#cfd3d8"
          metalness={0.7}
          roughness={0.6}
          {...metal}
          normalScale={new Vector2(0.3, 0.3)}
        />
      </mesh>

      {/* An eraser, used at one corner. */}
      <group position={[left - 0.26, 0, 1.04]} rotation-y={0.4}>
        <RoundedBox args={[0.24, 0.085, 0.12]} radius={0.02} smoothness={3} position-y={0.0425} castShadow>
          <meshStandardMaterial color={rubber} roughness={0.9} />
        </RoundedBox>
        <RoundedBox args={[0.15, 0.09, 0.125]} radius={0.012} smoothness={2} position={[-0.03, 0.0425, 0]} castShadow>
          <meshStandardMaterial color={sleeve} roughness={0.6} />
        </RoundedBox>
      </group>

      {/* Coffee, still hot. */}
      <group position={cupAt}>
        <mesh geometry={mug} castShadow receiveShadow>
          <meshPhysicalMaterial color={cup} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.2} />
        </mesh>
        <mesh position-y={CUP.height * 0.78} rotation-x={FLAT}>
          <circleGeometry args={[CUP.radius - 0.02, 48]} />
          <meshPhysicalMaterial color="#1d0f08" roughness={0.08} clearcoat={1} clearcoatRoughness={0.05} />
        </mesh>
        <mesh position={[CUP.radius + 0.045, CUP.height * 0.52, 0]} castShadow>
          <torusGeometry args={[0.085, 0.02, 12, 32]} />
          <meshPhysicalMaterial color={cup} roughness={0.3} clearcoat={0.7} clearcoatRoughness={0.2} />
        </mesh>
        {/* A saucer of shadow is all it needs on a dark desk. */}
        <mesh position-y={0.003} rotation-x={FLAT}>
          <circleGeometry args={[CUP.radius * 1.5, 40]} />
          <meshBasicMaterial color={mix(cup, "#000000", 0.9)} transparent opacity={0.35} depthWrite={false} />
        </mesh>
      </group>
    </>
  );
});
