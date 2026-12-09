"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import type { RectAreaLight } from "three";
import { GlowMaterial } from "./Glow";
import { AreaLight, type Dimmer } from "./lights";

type Vec = readonly [number, number, number];

type Props = {
  /** Where its foot stands. */
  position: Vec;
  /** Length of the tube. */
  height: number;
  radius?: number;
  color: string;
  /** How bright the tube itself is when fully on: above 1 it blooms. */
  glow?: number;
  /** Strength of the light it throws (an area light as long as the tube). */
  intensity: number;
  /** The point it lights: the tube's light faces it. */
  facing: Vec;
  /** Colour of its two caps. */
  metal?: string;
  /** Resting level (the scene's last frame). Default 1. */
  level?: number;
  /** Receives the handle the timeline dims it with (and null on unmount). */
  dimmer?: (dimmer: Dimmer | null) => void;
};

/**
 * A light tube standing in the picture: the strip light of a product shoot,
 * shown instead of hidden. The tube glows (it blooms and it is what the floor
 * mirrors) and an area light of its size does the actual lighting, so the
 * long highlight it leaves on a can or a phone has a source the eye can see.
 *
 * One dimmer drives both: 0 is off, 1 fully on.
 */
export const LightTube = memo(function LightTube({
  position,
  height,
  radius = 0.02,
  color,
  glow = 7,
  intensity,
  facing,
  metal = "#1b1d22",
  level = 1,
  dimmer,
}: Props) {
  const light = useRef<RectAreaLight>(null);
  const tube = useRef<Dimmer | null>(null);
  const state = useRef({ level, intensity });
  state.current.intensity = intensity;

  const handle = useMemo<Dimmer>(
    () => ({
      get level() {
        return state.current.level;
      },
      set level(next: number) {
        state.current.level = next;
        if (light.current) light.current.intensity = state.current.intensity * next;
        if (tube.current) tube.current.level = next;
      },
    }),
    [],
  );

  const publish = useRef(dimmer);
  publish.current = dimmer;
  useLayoutEffect(() => {
    handle.level = state.current.level;
  }, [handle, intensity]);
  useLayoutEffect(() => {
    publish.current?.(handle);
    return () => publish.current?.(null);
  }, [handle]);

  const cap = radius * 1.7;
  const [fx, fy, fz] = facing;
  return (
    <>
      <group position={[position[0], position[1], position[2]]}>
        <mesh position-y={height / 2}>
          <capsuleGeometry args={[radius, Math.max(0.01, height - radius * 2), 6, 16]} />
          <GlowMaterial
            color={color}
            glow={glow}
            level={level}
            dimmer={(next) => {
              tube.current = next;
            }}
          />
        </mesh>
        {[cap * 0.5, height - cap * 0.5].map((y) => (
          <mesh key={y} position-y={y} castShadow>
            <cylinderGeometry args={[cap, cap, cap, 20]} />
            <meshStandardMaterial color={metal} metalness={0.9} roughness={0.35} />
          </mesh>
        ))}
      </group>
      <AreaLight
        position={[position[0], position[1] + height / 2, position[2]]}
        target={[fx, fy, fz]}
        color={color}
        intensity={intensity * level}
        width={radius * 6}
        height={height}
        lightRef={light}
      />
    </>
  );
});
