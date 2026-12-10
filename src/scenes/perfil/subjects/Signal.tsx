"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { Color, type PointLight } from "three";
import { Field, type Place } from "../../parts/Field";
import { wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Signal — the footer: the hero's network unrolled into one long rail.
 *
 * Glass beads on a steel rail run the width of the card. Pulses leave from
 * the left every second and run to the end, where the last bead — under the
 * contact button — answers in orange.
 */

const LOOP = 4;
const LEFT = -4.6;
const RIGHT = 3.3;
const Y = 0.32;
const BEADS = 17;
const PULSES = 4;
const TRAVEL = 2.2;

const Signal = memo(function Signal({ palette, set, clock }: SubjectProps) {
  const cyan = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const orange = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const endLight = useRef<PointLight>(null);
  const xs = useMemo(
    () =>
      Array.from(
        { length: BEADS },
        (_, i) => LEFT + ((RIGHT - LEFT) * i) / (BEADS - 1),
      ),
    [],
  );

  const placePulse = useMemo<Place>(
    () => (index, time, object, color) => {
      const u = wrap(time, (index * LOOP) / PULSES, LOOP) / TRAVEL;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      object.position.set(LEFT + (RIGHT - LEFT) * u, Y, 0);
      object.scale.set(0.09, 0.016, 0.016);
      color.copy(cyan).multiplyScalar(4);
    },
    [cyan],
  );
  // A bead flares as a pulse passes over it.
  const placeCore = useMemo<Place>(
    () => (index, time, object, color) => {
      object.position.set(xs[index], Y, 0);
      let level = 0;
      for (let k = 0; k < PULSES; k++) {
        const passed = wrap(
          time,
          (k * LOOP) / PULSES + (TRAVEL * index) / (BEADS - 1),
          LOOP,
        );
        level = Math.max(level, Math.exp(-passed / 0.35));
      }
      object.scale.setScalar(
        (index === BEADS - 1 ? 0.045 : 0.028) * (1 + 0.3 * level),
      );
      color
        .copy(index === BEADS - 1 ? orange : cyan)
        .multiplyScalar(0.7 + 3 * level);
    },
    [xs, cyan, orange],
  );

  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        let level = 0;
        for (let k = 0; k < PULSES; k++) {
          const passed = wrap(time, (k * LOOP) / PULSES + TRAVEL, LOOP);
          level = Math.max(level, Math.exp(-passed / 0.5));
        }
        if (endLight.current) endLight.current.intensity = 0.4 + 2.2 * level;
      }),
    [clock],
  );

  return (
    <group>
      <mesh position={[(LEFT + RIGHT) / 2, Y, -0.004]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.007, 0.007, RIGHT - LEFT + 0.4, 12]} />
        <meshStandardMaterial color="#6b7684" metalness={1} roughness={0.25} />
      </mesh>
      {xs.map((x, i) => (
        <group key={i} position={[x, Y, 0]}>
          <mesh>
            <sphereGeometry args={[i === BEADS - 1 ? 0.1 : 0.07, 28, 20]} />
            <meshPhysicalMaterial
              color="#1a2430"
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={0.6}
              envMapIntensity={2.2}
              depthWrite={false}
            />
          </mesh>
          {/* Legs: each bead stands on the floor */}
          <mesh position={[0, -Y / 2, 0]}>
            <cylinderGeometry args={[0.005, 0.005, Y, 8]} />
            <meshStandardMaterial
              color="#4a5462"
              metalness={1}
              roughness={0.3}
            />
          </mesh>
        </group>
      ))}
      <pointLight
        ref={endLight}
        position={[RIGHT, Y + 0.1, 0.25]}
        color={palette.secondary}
        intensity={0.4}
        distance={1.6}
        decay={2}
      />
      <Field count={BEADS} clock={clock} place={placeCore} colored>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={PULSES} clock={clock} place={placePulse} colored>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

export const signal: CardSubject = {
  loop: LOOP,
  size: [1200, 230],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  camera: {
    fov: 22,
    bounds: [3.7, 0.5],
    target: [-0.6, 0.55, 0],
    angle: [-0.16, 0],
    placement: [0, -0.5],
    fill: [1.08, 0.62],
  },
  focus: [2.4, Y, 0],
  aim: [0, Y, 0],
  tubes: [],
  shadow: [0, 0],
  halo: { color: "principal", glow: 0.08, size: [12, 2.4], offset: [0, 0.5] },
  air: [5, 1.2, 1.6],
  motes: 20,
  bokeh: 1.8,
  labels: [],
  Subject: Signal,
};
