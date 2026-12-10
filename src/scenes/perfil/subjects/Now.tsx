"use client";

import { memo, useLayoutEffect, useMemo } from "react";
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { DEGREE, degreeAt, degreeProgress } from "../../../perfil/data";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { Field, type Place } from "../../parts/Field";
import { plate, roundedRect } from "../../parts/shapes";
import { easeInOut, gaussian, wrap } from "../helpers";
import type { PerfilSet } from "../../../perfil/look";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * The four "Right now" cards. Each is a small instrument on the shared set,
 * low in the frame: the card's title and subtitle sit above it.
 */

const LOOP = 6;
const STEEL = "#5b6674";
const DARK = "#28303c";

/**
 * Body and steel finishes. On the dark set a polished metal can only mirror
 * the night sky and reads as a hole in the frame, so there it turns satin
 * and lighter: the key light, not the reflection, gives it its form.
 */
const finish = (set: PerfilSet) =>
  set.theme === "dark"
    ? {
        body: { color: "#4d5868", metalness: 0.4, roughness: 0.42 },
        steel: { color: "#93a0b0", metalness: 0.6, roughness: 0.3 },
        glass: "#6d8098",
        dash: { color: "#566377", metalness: 0.3, roughness: 0.5 },
      }
    : {
        body: { color: DARK, metalness: 0.85, roughness: 0.35 },
        steel: { color: STEEL, metalness: 1, roughness: 0.3 },
        glass: "#1a2430",
        dash: { color: "#3a4452", metalness: 0.6, roughness: 0.4 },
      };

/** Camera and set shared by the four: frontal, a little above, subject in the lower half. */
const low = (bounds: [number, number], target: [number, number, number]) => ({
  fov: 24,
  bounds,
  target,
  angle: [-0.36, 0] as [number, number],
  placement: [0, -0.5] as [number, number],
  fill: [0.9, 0.46] as [number, number],
});

const glassBead = (radius: number, color: string) => (
  <mesh>
    <sphereGeometry args={[radius, 28, 20]} />
    <meshPhysicalMaterial
      color={color}
      roughness={0.08}
      clearcoat={1}
      transparent
      opacity={0.6}
      envMapIntensity={2.2}
      depthWrite={false}
    />
  </mesh>
);

/* ── Role: Operations ⇄ Tech ─────────────────────────────────────────────── */

const ROLE_X = 1.85;
const STATIONS = [-0.95, 0, 0.95];

const Role = memo(function Role({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const fin = finish(set);
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const block = useMemo(
    () => plate(roundedRect(0.95, 0.5, 0.06), 0.3, 0.012),
    [],
  );
  useLayoutEffect(() => () => block.dispose(), [block]);

  // Packets: four from Operations to Tech, two coming back.
  const placePacket = useMemo<Place>(
    () => (index, time, object, color) => {
      const back = index >= 4;
      const start = back ? 0.9 + (index - 4) * 3 : index * 1.5;
      const u = wrap(time, start, LOOP) / 1.7;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      const s = easeInOut(u);
      const from = -ROLE_X + 0.48;
      const to = ROLE_X - 0.48;
      object.position.set(
        back ? to + (from - to) * s : from + (to - from) * s,
        0.2,
        back ? -0.05 : 0.05,
      );
      object.rotation.set(0, 0, Math.PI / 2);
      object.scale.set(0.016, 0.06, 0.016);
      color.copy(back ? warm : cool).multiplyScalar(3.6);
    },
    [cool, warm],
  );
  const placeCore = useMemo<Place>(
    () => (index, time, object, color) => {
      const x = STATIONS[index];
      let level = 0;
      for (let k = 0; k < 4; k++) {
        const passed = wrap(time, k * 1.5 + easeArrival(x) * 1.7, LOOP);
        level = Math.max(level, Math.exp(-passed / 0.3));
      }
      object.position.set(x, 0.2, 0);
      object.scale.setScalar(0.03 * (1 + 0.3 * level));
      color.copy(index === 2 ? warm : cool).multiplyScalar(0.9 + 3 * level);
    },
    [cool, warm],
  );

  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * ROLE_X, 0, 0]}>
          <mesh
            geometry={block}
            rotation-x={-Math.PI / 2}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial {...fin.body} />
          </mesh>
          <mesh position={[0, 0.302, 0.22]}>
            <boxGeometry args={[0.8, 0.004, 0.008]} />
            <meshBasicMaterial
              color={(side < 0 ? cool : warm).clone().multiplyScalar(1.4)}
              toneMapped={false}
            />
          </mesh>
          <Anchor
            name={side < 0 ? "ops" : "tech"}
            container={anchors}
            position={[0, 0.42, 0]}
          />
        </group>
      ))}
      <mesh position={[0, 0.2, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.006, 0.006, ROLE_X * 2 - 0.95, 12]} />
        <meshStandardMaterial {...fin.steel} />
      </mesh>
      {STATIONS.map((x, i) => (
        <group key={x} position={[x, 0.2, 0]}>
          {glassBead(0.065, fin.glass)}
          <mesh position={[0, -0.1, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.2, 8]} />
            <meshStandardMaterial {...fin.steel} />
          </mesh>
          <Anchor
            name={`st-${i}`}
            container={anchors}
            position={[0, -0.12, 0.1]}
          />
        </group>
      ))}
      <Field count={3} clock={clock} place={placeCore} colored>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={6} clock={clock} place={placePacket} colored>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

/** Fraction of a packet's trip at which it passes x (eased trip, inverted numerically). */
const easeArrival = (x: number) => {
  const from = -ROLE_X + 0.48;
  const to = ROLE_X - 0.48;
  const target = (x - from) / (to - from);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (easeInOut(mid) < target) lo = mid;
    else hi = mid;
  }
  return lo;
};

export const nowRole: CardSubject = {
  loop: LOOP,
  size: [600, 304],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: low([2.35, 0.36], [0, 0.2, 0]),
  focus: [0, 0.2, 0],
  aim: [0, 0.2, 0],
  tubes: [],
  shadow: [4.6, 1.2],
  halo: { color: "principal", glow: 0.09, size: [7, 2], offset: [0, 0.3] },
  air: [2.6, 0.45, 1.0],
  motes: 8,
  bokeh: 1.4,
  motion: { sway: 0.05, tilt: 0.01, push: 0.1 },
  labels: [
    { name: "ops", text: "Operations", side: "above" },
    { name: "tech", text: "Tech", side: "above" },
    { name: "st-0", text: "scripting", side: "below" },
    { name: "st-1", text: "low-code", side: "below" },
    { name: "st-2", text: "AI", side: "below", accent: true },
  ],
  Subject: Role,
};

/* ── Degree: the track from 23/24 to graduation ──────────────────────────── */

const TRACK = 4.7;
const tx = (f: number) => -TRACK / 2 + TRACK * f;

const Degree = memo(function Degree({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const fin = finish(set);
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const done = degreeProgress();
  const thesis = degreeAt(DEGREE.thesis);
  const years = [0, 1, 2, 3, 4].map((k) => degreeAt(`${2023 + k}-09-01`));
  const base = useMemo(
    () => plate(roundedRect(TRACK + 0.16, 0.22, 0.04), 0.05, 0.01),
    [],
  );
  useLayoutEffect(() => () => base.dispose(), [base]);

  // A glint runs along the part already done, once per loop half.
  const placeGlint = useMemo<Place>(
    () => (index, time, object, color) => {
      const u = wrap(time, index * (LOOP / 2), LOOP) / 2.2;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      object.position.set(tx(done * easeInOut(u)), 0.082, 0);
      object.scale.set(0.18, 0.012, 0.05);
      color.copy(cool).multiplyScalar(2.6 * Math.sin(u * Math.PI));
    },
    [cool, done],
  );
  const placePin = useMemo<Place>(
    () => (_index, time, object, color) => {
      const beat = 0.5 + 0.5 * Math.cos((time / LOOP) * Math.PI * 6);
      object.position.set(tx(done), 0.42, 0);
      object.scale.setScalar(0.035 * (1 + 0.2 * beat));
      color.copy(warm).multiplyScalar(1.4 + 2.2 * beat);
    },
    [warm, done],
  );

  return (
    <group>
      <mesh geometry={base} rotation-x={-Math.PI / 2} castShadow receiveShadow>
        <meshStandardMaterial {...fin.body} />
      </mesh>
      {/* Done: a lit strip that brightens towards today */}
      <mesh position={[tx(done / 2), 0.058, 0]}>
        <boxGeometry args={[TRACK * done, 0.016, 0.1]} />
        <meshBasicMaterial
          color={cool.clone().multiplyScalar(1.1)}
          toneMapped={false}
        />
      </mesh>
      {/* To do: dashes */}
      {Array.from(
        { length: 16 },
        (_, i) => done + ((1 - done) * (i + 0.5)) / 16,
      ).map((f) => (
        <mesh key={f} position={[tx(f), 0.054, 0]}>
          <boxGeometry args={[(TRACK * (1 - done)) / 16 - 0.04, 0.008, 0.08]} />
          <meshStandardMaterial {...fin.dash} />
        </mesh>
      ))}
      {years.map((f, k) => (
        <group key={k} position={[tx(f), 0, 0.15]}>
          <mesh position-y={0.06}>
            <boxGeometry args={[0.008, 0.06, 0.008]} />
            <meshStandardMaterial {...fin.steel} />
          </mesh>
          <Anchor
            name={`y-${k}`}
            container={anchors}
            position={[(tx(years[k + 1] ?? 1) - tx(f)) / 2, 0, 0.02]}
          />
        </group>
      ))}
      {/* Today: an orange pin */}
      <mesh position={[tx(done), 0.24, 0]}>
        <cylinderGeometry args={[0.007, 0.007, 0.36, 10]} />
        <meshBasicMaterial
          color={warm.clone().multiplyScalar(1.3)}
          toneMapped={false}
        />
      </mesh>
      <group position={[tx(done), 0.42, 0]}>{glassBead(0.06, fin.glass)}</group>
      <Anchor
        name="today"
        container={anchors}
        position={[tx(done) - 0.08, 0.42, 0]}
      />
      {/* Thesis bracket */}
      <mesh position={[(tx(thesis) + tx(1)) / 2, 0.36, -0.05]}>
        <boxGeometry args={[tx(1) - tx(thesis), 0.008, 0.008]} />
        <meshStandardMaterial {...fin.steel} />
      </mesh>
      {[thesis, 1].map((f) => (
        <mesh key={f} position={[tx(f), 0.32, -0.05]}>
          <boxGeometry args={[0.008, 0.08, 0.008]} />
          <meshStandardMaterial {...fin.steel} />
        </mesh>
      ))}
      <Anchor
        name="thesis"
        container={anchors}
        position={[(tx(thesis) + tx(1)) / 2, 0.38, -0.05]}
      />
      <Field count={2} clock={clock} place={placeGlint} colored>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={1} clock={clock} place={placePin} colored>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

export const nowDegree: CardSubject = {
  loop: LOOP,
  size: [600, 304],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: low([2.5, 0.34], [0, 0.18, 0]),
  focus: [0.6, 0.1, 0],
  aim: [0, 0.2, 0],
  tubes: [],
  shadow: [5.4, 0.8],
  halo: { color: "principal", glow: 0.08, size: [7, 2], offset: [0, 0.3] },
  air: [2.6, 0.45, 1.0],
  motes: 8,
  bokeh: 1.3,
  motion: { sway: 0.05, tilt: 0.01, push: 0.1 },
  labels: [
    ...[0, 1, 2, 3, 4].map((k) => ({
      name: `y-${k}`,
      text: `${23 + k}/${24 + k}`,
      side: "below" as const,
    })),
    { name: "today", text: "today", side: "left", accent: true },
    { name: "thesis", text: "thesis", side: "above" },
  ],
  Subject: Degree,
};

/* ── Learning: CS50 AI, lecture by lecture ──────────────────────────────── */

const TOPICS = [
  "search",
  "knowledge",
  "uncertainty",
  "optimization",
  "learning",
  "neural nets",
  "language",
];
const topicAt = (i: number) =>
  new Vector3(
    -2.05 + (4.1 * i) / (TOPICS.length - 1),
    0.24 + 0.05 * Math.sin(i * 1.3),
    0.18 * Math.sin(i * 1.1),
  );

const Learning = memo(function Learning({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const fin = finish(set);
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const curve = useMemo(
    () => new CatmullRomCurve3(TOPICS.map((_, i) => topicAt(i))),
    [],
  );
  const tube = useMemo(
    () => new TubeGeometry(curve, 200, 0.006, 6, false),
    [curve],
  );
  useLayoutEffect(() => () => tube.dispose(), [tube]);
  const RUN = 3.6;

  const placePulse = useMemo<Place>(
    () => (index, time, object, color) => {
      const u = wrap(time, index * (LOOP / 2), LOOP) / RUN;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      curve.getPointAt(u, object.position);
      object.scale.setScalar(0.028);
      color.copy(cool).multiplyScalar(4);
    },
    [curve, cool],
  );
  const placeCore = useMemo<Place>(
    () => (index, time, object, color) => {
      object.position.copy(topicAt(index));
      const at = index / (TOPICS.length - 1);
      let level = 0;
      for (let k = 0; k < 2; k++) {
        const passed = wrap(time, k * (LOOP / 2) + at * RUN, LOOP);
        level = Math.max(level, Math.exp(-passed / 0.4));
      }
      const last = index === TOPICS.length - 1;
      object.scale.setScalar(0.03 * (1 + 0.3 * level));
      color
        .copy(last ? warm : cool)
        .multiplyScalar((last ? 1.8 : 0.8) + 3 * level);
    },
    [cool, warm],
  );

  return (
    <group>
      <mesh geometry={tube}>
        <meshStandardMaterial {...fin.steel} />
      </mesh>
      {TOPICS.map((_, i) => {
        const p = topicAt(i);
        return (
          <group key={i} position={p}>
            {glassBead(i === TOPICS.length - 1 ? 0.08 : 0.062, fin.glass)}
            <mesh position={[0, -p.y / 2, 0]}>
              <cylinderGeometry args={[0.005, 0.005, p.y, 8]} />
              <meshStandardMaterial {...fin.steel} />
            </mesh>
            <Anchor
              name={`t-${i}`}
              container={anchors}
              position={[0, i % 2 ? -p.y + 0.02 : 0.12, 0]}
            />
          </group>
        );
      })}
      <Field count={TOPICS.length} clock={clock} place={placeCore} colored>
        <sphereGeometry args={[1, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={2} clock={clock} place={placePulse} colored>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

export const nowLearning: CardSubject = {
  loop: LOOP,
  size: [600, 304],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: low([2.55, 0.4], [0, 0.22, 0]),
  focus: [0, 0.24, 0],
  aim: [0, 0.24, 0],
  tubes: [],
  shadow: [0, 0],
  halo: { color: "principal", glow: 0.08, size: [7, 2], offset: [0, 0.3] },
  air: [2.6, 0.45, 1.0],
  motes: 8,
  bokeh: 1.3,
  motion: { sway: 0.05, tilt: 0.01, push: 0.1 },
  labels: TOPICS.map((text, i) => ({
    name: `t-${i}`,
    text,
    side: i % 2 ? ("below" as const) : ("above" as const),
    accent: i === TOPICS.length - 1,
  })),
  Subject: Learning,
};

/* ── Honours: a bell curve and a regression ─────────────────────────────── */

const bell = (x: number) => Math.exp(-(x * x) / 2);

const Honours = memo(function Honours({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const fin = finish(set);
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );

  // Statistics: the normal curve standing on a plate, its right tail filled.
  const curve = useMemo(() => {
    const pts = Array.from({ length: 81 }, (_, i) => {
      const x = -3 + (6 * i) / 80;
      return new Vector3(x * 0.3, 0.06 + 0.5 * bell(x), 0);
    });
    return new CatmullRomCurve3(pts);
  }, []);
  const line = useMemo(
    () => new TubeGeometry(curve, 200, 0.007, 6, false),
    [curve],
  );
  const tail = useMemo(() => {
    const shape = new Shape();
    const from = 1.64;
    shape.moveTo(from * 0.3, 0.06);
    for (let i = 0; i <= 30; i++) {
      const x = from + ((3 - from) * i) / 30;
      shape.lineTo(x * 0.3, 0.06 + 0.5 * bell(x));
    }
    shape.lineTo(0.9, 0.06);
    return new ShapeGeometry(shape);
  }, []);
  useLayoutEffect(
    () => () => {
      line.dispose();
      tail.dispose();
    },
    [line, tail],
  );

  // Regression: seeded points around a line, breathing a little.
  const points = useMemo(() => {
    const random = createRandom(17);
    return Array.from({ length: 24 }, () => {
      const x = random() * 1.8 - 0.9;
      return {
        x,
        y: 0.3 + 0.22 * x + gaussian(random) * 0.07,
        z: (random() - 0.5) * 0.35,
        phase: random() * 6.28,
      };
    });
  }, []);
  const placePoint = useMemo<Place>(
    () => (index, time, object, color) => {
      const p = points[index];
      const a = (time / LOOP) * Math.PI * 2;
      object.position.set(p.x, p.y + 0.015 * Math.sin(a * 2 + p.phase), p.z);
      object.scale.setScalar(0.022);
      color
        .copy(cool)
        .multiplyScalar(1.4 + 0.8 * (0.5 + 0.5 * Math.sin(a + p.phase)));
    },
    [points, cool],
  );
  // A bead rides the bell curve to the tail and back.
  const placeRider = useMemo<Place>(
    () => (_index, time, object, color) => {
      const u = 0.5 - 0.5 * Math.cos((time / LOOP) * Math.PI * 2);
      curve.getPointAt(0.1 + 0.8 * u, object.position);
      object.scale.setScalar(0.028);
      color.copy(u > 0.72 ? warm : cool).multiplyScalar(3.4);
    },
    [curve, cool, warm],
  );
  const slab = useMemo(
    () => plate(roundedRect(2.1, 0.7, 0.05), 0.05, 0.01),
    [],
  );
  useLayoutEffect(() => () => slab.dispose(), [slab]);

  return (
    <group>
      <group position={[-1.25, 0, 0]}>
        <mesh
          geometry={slab}
          rotation-x={-Math.PI / 2}
          scale={[0.95, 1, 1]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...fin.body} />
        </mesh>
        <mesh geometry={line}>
          <meshBasicMaterial
            color={cool.clone().multiplyScalar(1.6)}
            toneMapped={false}
          />
        </mesh>
        <mesh geometry={tail}>
          <meshBasicMaterial
            color={warm.clone().multiplyScalar(0.9)}
            transparent
            opacity={0.55}
            side={DoubleSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
        <Field count={1} clock={clock} place={placeRider} colored>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
        <Anchor
          name="stats"
          container={anchors}
          position={[-0.55, 0.62, -0.1]}
        />
      </group>
      <group position={[1.25, 0, 0]}>
        <mesh
          geometry={slab}
          rotation-x={-Math.PI / 2}
          scale={[0.95, 1, 1]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial {...fin.body} />
        </mesh>
        <mesh position={[0, 0.3, 0]} rotation-z={Math.atan(0.22)}>
          <boxGeometry args={[2.0, 0.008, 0.008]} />
          <meshBasicMaterial
            color={warm.clone().multiplyScalar(1.8)}
            toneMapped={false}
          />
        </mesh>
        <Field count={points.length} clock={clock} place={placePoint} colored>
          <sphereGeometry args={[1, 12, 10]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
        <Anchor name="reg" container={anchors} position={[-0.55, 0.62, -0.1]} />
      </group>
    </group>
  );
});

export const nowHonours: CardSubject = {
  loop: LOOP,
  size: [600, 304],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: low([2.5, 0.42], [0, 0.28, 0]),
  focus: [0, 0.3, 0],
  aim: [0, 0.3, 0],
  tubes: [],
  shadow: [5, 1.1],
  halo: { color: "secundario", glow: 0.07, size: [7, 2], offset: [0, 0.3] },
  air: [2.6, 0.45, 1.0],
  motes: 8,
  bokeh: 1.3,
  motion: { sway: 0.05, tilt: 0.01, push: 0.1 },
  // The subtitle names both subjects; a label over each would only repeat it.
  labels: [],
  Subject: Honours,
};
