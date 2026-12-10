"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { Color, Vector3, type Group } from "three";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { Field, type Place } from "../../parts/Field";
import { clamp01, smooth } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Portfolio — the point cloud of the personal site.
 *
 * Two thousand points hang over a glass disc: a sphere that condenses into a
 * chip (a die with its pins) and loosens back into a sphere, once per loop.
 * Each point leaves on its own beat, so the change sweeps across the cloud.
 */

const LOOP = 6;
const N = 2000;
const CENTRE = new Vector3(0, 0.98, 0);
const RADIUS = 0.62;

type Point = {
  sphere: Vector3;
  chip: Vector3;
  delay: number;
  blue: boolean;
  size: number;
};

const makePoints = (): Point[] => {
  const random = createRandom(31);
  const points: Point[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  // Chip: a die (top face grid), a raised core, and pins along the four edges.
  const die = 0.9;
  const chipAt = (k: number): Vector3 => {
    const r = random();
    if (r < 0.55) {
      const x = (random() - 0.5) * die;
      const z = (random() - 0.5) * die;
      return new Vector3(
        Math.round(x / 0.045) * 0.045,
        0,
        Math.round(z / 0.045) * 0.045,
      );
    }
    if (r < 0.72) {
      const x = (random() - 0.5) * die * 0.42;
      const z = (random() - 0.5) * die * 0.42;
      return new Vector3(x, 0.045, z);
    }
    // Pins: 12 per side, each a short line of points going out and down.
    const side = k % 4;
    const pin = Math.floor(random() * 12);
    const along = -die / 2 + 0.04 + (pin + 0.5) * ((die - 0.08) / 12);
    const out = die / 2 + random() * 0.16;
    const drop = -Math.max(0, out - die / 2 - 0.06) * 0.6;
    const p = [
      new Vector3(along, drop, out),
      new Vector3(along, drop, -out),
      new Vector3(out, drop, along),
      new Vector3(-out, drop, along),
    ][side];
    return p;
  };
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    const sphere = new Vector3(
      Math.cos(theta) * r,
      y,
      Math.sin(theta) * r,
    ).multiplyScalar(RADIUS);
    const chip = chipAt(i);
    // The chip leans towards the camera so its face reads.
    chip
      .applyAxisAngle(new Vector3(1, 0, 0), 0.62)
      .applyAxisAngle(new Vector3(0, 1, 0), 0.35);
    points.push({
      sphere,
      chip,
      // Points sweep from one side to the other: the delay follows x.
      delay: clamp01((sphere.x / RADIUS + 1) / 2) * 0.35 + random() * 0.08,
      blue: random() < 0.14,
      size: 0.0085 + random() * 0.006,
    });
  }
  return points;
};

const Portfolio = memo(function Portfolio({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const pearl = useMemo(() => new Color(palette.primary), [palette.primary]);
  const blue = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const points = useMemo(makePoints, []);
  const cloud = useRef<Group>(null);

  const placePoint = useMemo<Place>(
    () => (index, time, object, color) => {
      const point = points[index];
      // 0 → sphere, 1 → chip, back to the sphere at the end of the loop.
      const morph = 0.5 - 0.5 * Math.cos((time / LOOP) * Math.PI * 2);
      const m = smooth((morph * 1.43 - point.delay) / 1);
      object.position.lerpVectors(point.sphere, point.chip, m);
      // While in flight a point swirls a little around the vertical axis.
      const swirl = Math.sin(m * Math.PI) * 0.12;
      const { x, z } = object.position;
      object.position.x = x * Math.cos(swirl) - z * Math.sin(swirl);
      object.position.z = x * Math.sin(swirl) + z * Math.cos(swirl);
      object.scale.setScalar(point.size * (1 + 0.12 * Math.sin(m * Math.PI)));
      color
        .copy(point.blue ? blue : pearl)
        .multiplyScalar(point.blue ? 2.4 : 0.95 + 0.12 * Math.sin(m * Math.PI));
    },
    [points, pearl, blue],
  );

  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        if (cloud.current)
          cloud.current.rotation.y =
            0.45 * Math.sin((time / LOOP) * Math.PI * 2);
      }),
    [clock],
  );

  return (
    <group>
      {/* A glass disc with a blue rim: the cloud's stand. */}
      <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.78, 0.82, 0.04, 96]} />
        <meshPhysicalMaterial
          color={set.theme === "light" ? "#dfe5ec" : "#121a26"}
          metalness={0.4}
          roughness={0.15}
          clearcoat={1}
          clearcoatRoughness={0.05}
        />
      </mesh>
      <mesh position={[0, 0.041, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.74, 0.76, 96]} />
        <meshBasicMaterial
          color={blue.clone().multiplyScalar(1.8)}
          toneMapped={false}
        />
      </mesh>
      <pointLight
        position={[0, 0.5, 0.3]}
        color={palette.secondary}
        intensity={0.25}
        distance={1.8}
        decay={2}
      />

      <group ref={cloud} position={[CENTRE.x, CENTRE.y, CENTRE.z]}>
        <Field count={N} clock={clock} place={placePoint} colored>
          <sphereGeometry args={[1, 6, 5]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
      </group>

      <Anchor name="agent" container={anchors} position={[0.82, 1.32, 0]} />
      <Anchor name="cloud" container={anchors} position={[-0.72, 0.5, 0]} />
    </group>
  );
});

export const portfolio: CardSubject = {
  loop: LOOP,
  colors: { colorPrincipal: "#E6EDF5", colorSecundario: "#4F8BFF" },
  // On the light set the pearl points become ink.
  lightColors: { colorPrincipal: "#243044", colorSecundario: "#2F6FE0" },
  camera: {
    fov: 26,
    // Low enough that the stand sits whole above the card's text panel.
    bounds: [1.5, 0.95],
    target: [0, 0.72, 0],
    angle: [-0.16, 0],
    placement: [0, -0.06],
    fill: [0.6, 0.98],
  },
  focus: [0, 0.98, 0.2],
  aim: [0, 0.9, 0],
  tubes: [],
  shadow: [1.9, 1.9],
  halo: { color: "secundario", glow: 0.13, size: [5, 3], offset: [0, 0.2] },
  air: [2.6, 1.8, 1.4],
  motes: 18,
  bokeh: 1.6,
  labels: [
    { name: "agent", text: "ask my agent ···", side: "right", accent: true },
    { name: "cloud", text: "2,000 points", side: "left" },
  ],
  Subject: Portfolio,
};
