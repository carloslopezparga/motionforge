"use client";

import { memo, useEffect, useMemo } from "react";
import { Color, NormalBlending, ShaderMaterial } from "three";
import { createRandom } from "../../lib/prng";
import { Field, type Clock, type Place } from "./Field";

/**
 * Vapour — the wisp over a hot cup, the breath of a chimney, mist off a wet
 * street. Soft puffs that rise, widen and fade, each one a square that always
 * faces the camera and is drawn as a round, feathered blot.
 *
 * Enough of them, large enough to overlap, and they read as one wisp; too few
 * or too small and they read as a string of balls.
 *
 * It follows the timeline's clock (see ./Field.tsx): second 3.2 always looks
 * the same. No useFrame.
 */

type Props = {
  clock: Clock;
  /** Where it rises from. */
  position: [number, number, number];
  count?: number;
  /** How far up a puff travels before it is gone. */
  height?: number;
  /** Seconds a puff takes to do it. */
  life?: number;
  /** Width of a puff when it is born; it leaves about three times as wide. */
  size?: number;
  /** How far it wanders sideways on the way up. */
  spread?: number;
  color?: string;
  /** How dense the wisp is where it is thickest, 0–1. */
  opacity?: number;
  seed?: number;
};

const VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    vUv = uv;
    #ifdef USE_INSTANCING_COLOR
      vAlpha = instanceColor.r;
    #else
      vAlpha = 1.0;
    #endif
    // The centre goes where the instance is; the corners are laid out in
    // view space, so the puff faces the camera whatever the camera does.
    vec4 centre = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    float size = length(instanceMatrix[0].xyz);
    centre.xy += position.xy * size;
    gl_Position = projectionMatrix * centre;
  }
`;

const FRAGMENT = /* glsl */ `
  uniform vec3 tint;
  varying vec2 vUv;
  varying float vAlpha;
  void main() {
    float away = length(vUv - 0.5) * 2.0;
    float soft = smoothstep(1.0, 0.0, away);
    gl_FragColor = vec4(tint, soft * soft * vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export const Vapour = memo(function Vapour({
  clock,
  position,
  count = 26,
  height = 0.8,
  life = 3.2,
  size = 0.09,
  spread = 0.07,
  color = "#ffffff",
  opacity = 0.22,
  seed = 7,
}: Props) {
  const puffs = useMemo(() => {
    const random = createRandom(seed);
    return Array.from({ length: count }, (_, index) => ({
      // Spread over the whole cycle, so the wisp never pulses.
      phase: (index + random() * 0.6) / count,
      pace: 0.85 + random() * 0.3,
      sway: random() * Math.PI * 2,
      turn: 0.7 + random() * 0.9,
      lean: (random() - 0.5) * 2,
      girth: 0.8 + random() * 0.5,
    }));
  }, [count, seed]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { tint: { value: new Color(color) } },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        depthWrite: false,
        blending: NormalBlending,
        fog: false,
      }),
    [color],
  );
  useEffect(() => () => material.dispose(), [material]);

  const place = useMemo<Place>(
    () => (index, time, object, tone) => {
      const puff = puffs[index];
      const cycle = (time * puff.pace) / life + puff.phase;
      const age = cycle - Math.floor(cycle);
      // Fast off the surface, slower as it cools.
      const rise = 1 - (1 - age) * (1 - age);
      const drift = spread * rise;
      object.position.set(
        position[0] + Math.sin(puff.sway + age * puff.turn * 4) * drift + puff.lean * drift * 0.6,
        position[1] + rise * height,
        position[2] + Math.cos(puff.sway * 1.7 + age * puff.turn * 3) * drift * 0.7,
      );
      object.scale.setScalar(size * puff.girth * (1 + rise * 2.2));
      // In at the surface, out at the top.
      const fade = Math.min(1, age / 0.12) * (1 - age) * (1 - age);
      tone.setScalar(opacity * fade * 1.6);
    },
    [puffs, life, height, size, spread, opacity, position],
  );

  return (
    <Field count={count} clock={clock} place={place} colored>
      <planeGeometry />
      <primitive object={material} attach="material" />
    </Field>
  );
});
