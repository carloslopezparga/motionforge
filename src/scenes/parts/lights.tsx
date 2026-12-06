"use client";

import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  Color,
  type DirectionalLight,
  type MeshBasicMaterial,
  type PointLight,
  type RectAreaLight,
} from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";

/**
 * Real lights, for scenes that are places (a street, a room) rather than one
 * object on a backdrop. <StudioLights> (the environment) still gives every
 * material its reflections; these add direction, shadows and pools of light.
 *
 * Nothing here moves or flickers by itself: a light that changes publishes a
 * handle and the timeline tweens it.
 */

type Vec = readonly [number, number, number];

type SunProps = {
  /** Where the light comes FROM (it shines towards `target`). */
  position: Vec;
  target?: Vec;
  color: string;
  intensity: number;
  /**
   * Casts shadows over a square this many units from `target` in each
   * direction. Leave it out for a light without shadows (a rim, a fill).
   */
  shadowArea?: number;
  /** Softness of the shadow's edge, in texels of its map. */
  shadowRadius?: number;
  shadowMapSize?: number;
  lightRef?: RefObject<DirectionalLight | null>;
};

const ORIGIN: Vec = [0, 0, 0];

/**
 * A light from far away with parallel rays: the sun, the moon, or a rim light
 * from behind. One per scene casts the shadows; the rest only add colour.
 */
export function SunLight({
  position,
  target = ORIGIN,
  color,
  intensity,
  shadowArea,
  shadowRadius = 4,
  shadowMapSize = 2048,
  lightRef,
}: SunProps) {
  const own = useRef<DirectionalLight>(null);
  const light = lightRef ?? own;
  const [tx, ty, tz] = target;
  const [px, py, pz] = position;

  useLayoutEffect(() => {
    const current = light.current;
    if (!current) return;
    // The target is not in the scene graph: place it by hand.
    current.target.position.set(tx, ty, tz);
    current.target.updateMatrixWorld();
    if (shadowArea) {
      const reach = Math.hypot(px - tx, py - ty, pz - tz);
      const camera = current.shadow.camera;
      camera.left = -shadowArea;
      camera.right = shadowArea;
      camera.top = shadowArea;
      camera.bottom = -shadowArea;
      camera.near = Math.max(0.1, reach - shadowArea * 2);
      camera.far = reach + shadowArea * 2;
      camera.updateProjectionMatrix();
      current.shadow.needsUpdate = true;
    }
  }, [light, tx, ty, tz, px, py, pz, shadowArea]);

  return (
    <directionalLight
      ref={light}
      position={[px, py, pz]}
      color={color}
      intensity={intensity}
      castShadow={Boolean(shadowArea)}
      shadow-mapSize={[shadowMapSize, shadowMapSize]}
      shadow-radius={shadowRadius}
      shadow-bias={-0.0004}
      shadow-normalBias={0.03}
    />
  );
}

/** A lamp the timeline can dim: 0 is off, 1 is fully on. */
export type Dimmer = { level: number };

type PracticalProps = {
  position: Vec;
  color: string;
  /** Strength of the light it throws when fully on. */
  intensity: number;
  /** How far its light reaches. */
  distance: number;
  decay?: number;
  /** Radius of the visible bulb. 0 = a light with no source in shot. */
  bulb?: number;
  /** How bright the bulb itself is: above 1 it blooms. */
  glow?: number;
  /** Resting level (the scene's last frame). Default 1. */
  level?: number;
  /** Filled with a handle the timeline can tween to switch it on. */
  dimmer?: RefObject<Dimmer | null>;
};

/**
 * A practical light: a lamp that is IN the picture (a street lamp, a desk
 * lamp, a bulb). It lights what is near it and its bulb glows, so the eye
 * reads where the light comes from. This is what stops a night scene from
 * looking flat.
 */
export function Practical({
  position,
  color,
  intensity,
  distance,
  decay = 2,
  bulb = 0.04,
  glow = 6,
  level = 1,
  dimmer,
}: PracticalProps) {
  const light = useRef<PointLight>(null);
  const material = useRef<MeshBasicMaterial>(null);
  const tint = useMemo(() => new Color(color), [color]);
  // One handle for the life of the lamp: the timeline keeps hold of it.
  const state = useRef<{ level: number; apply: (next: number) => void }>({ level, apply: () => {} });
  const handle = useMemo<Dimmer>(
    () => ({
      get level() {
        return state.current.level;
      },
      set level(next: number) {
        state.current.level = next;
        state.current.apply(next);
      },
    }),
    [],
  );

  useLayoutEffect(() => {
    state.current.apply = (next) => {
      if (light.current) light.current.intensity = intensity * next;
      // A bulb that is off is still there: dark glass, not a hole.
      material.current?.color.copy(tint).multiplyScalar(0.04 + glow * next);
    };
    state.current.apply(state.current.level);
  }, [intensity, glow, tint]);

  useLayoutEffect(() => {
    if (!dimmer) return;
    dimmer.current = handle;
    return () => {
      dimmer.current = null;
    };
  }, [dimmer, handle]);

  return (
    <group position={[position[0], position[1], position[2]]}>
      <pointLight ref={light} color={color} intensity={intensity * level} distance={distance} decay={decay} />
      {bulb > 0 ? (
        <mesh>
          <sphereGeometry args={[bulb, 16, 12]} />
          <meshBasicMaterial ref={material} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
}

let areaReady = false;

type AreaProps = {
  position: Vec;
  /** The point the panel faces. */
  target?: Vec;
  color: string;
  intensity: number;
  width: number;
  height: number;
  lightRef?: RefObject<RectAreaLight | null>;
};

/**
 * An area light: a glowing panel, like a softbox or a strip light. It gives
 * the long soft highlights of product photography on glossy and metallic
 * surfaces. It casts no shadows; pair it with a <SunLight> for those.
 */
export function AreaLight({
  position,
  target = ORIGIN,
  color,
  intensity,
  width,
  height,
  lightRef,
}: AreaProps) {
  const own = useRef<RectAreaLight>(null);
  const light = lightRef ?? own;
  if (!areaReady) {
    RectAreaLightUniformsLib.init();
    areaReady = true;
  }
  const [tx, ty, tz] = target;
  const [px, py, pz] = position;
  useLayoutEffect(() => {
    light.current?.lookAt(tx, ty, tz);
  }, [light, tx, ty, tz, px, py, pz]);

  return (
    <rectAreaLight
      ref={light}
      position={[px, py, pz]}
      color={color}
      intensity={intensity}
      width={width}
      height={height}
    />
  );
}
