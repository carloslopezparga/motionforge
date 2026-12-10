"use client";

import { memo, useMemo } from "react";
import { Color } from "three";
import { PERFIL_TODAY } from "../../../perfil/data";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { Field, type Place } from "../../parts/Field";
import { wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Cool Evolve — the thesis card: the evolutionary loop and the roadmap, laid
 * out on a table.
 *
 * Right: a steel ring flat on the table with four stations (propose,
 * simulate, score, select) around a population of twenty controllers, one bar
 * each: the fitter, the taller and the more cyan. A token runs the ring; when
 * it reaches "select" a new generation ripples across the bars. In front: the
 * roadmap as a rail of six phase plates, the ones done lit, an orange pin at
 * today. The card's text sits on the left, over the empty table.
 */

const LOOP = 6;
const LAP = 3; // one generation per lap
const RING = { x: 2.05, z: -0.3, r: 1.25 };
const GRID = { cols: 5, rows: 4, size: 0.16, gap: 0.07 };
const ROAD = { z: 2.3, x0: -4.4, x1: 4.4 };
const STEEL = "#5b6674";

const PHASES: [string, string, string][] = [
  ["F0 base", "2026-10-01", "2026-12-01"],
  ["F1 MVP", "2026-12-01", "2027-03-01"],
  ["F2 rigour", "2027-03-01", "2027-06-15"],
  ["F3 paper", "2027-06-15", "2027-09-01"],
  ["F4 pilot", "2027-09-01", "2028-01-01"],
  ["F5 thesis & launch", "2028-01-01", "2028-07-01"],
];
const day = (iso: string) => Date.parse(`${iso}T00:00:00Z`) / 86_400_000;
const T0 = day(PHASES[0][1]);
const T1 = day(PHASES[PHASES.length - 1][2]);
const roadX = (iso: string) =>
  ROAD.x0 + ((day(iso) - T0) / (T1 - T0)) * (ROAD.x1 - ROAD.x0);

/** Stations clockwise from the back: where the token meets them, as a fraction of a lap. */
const STATIONS = [
  { name: "propose", at: 0.0 },
  { name: "simulate", at: 0.25 },
  { name: "score", at: 0.5 },
  { name: "select", at: 0.75 },
];
const ringPoint = (f: number, out: { x: number; z: number }) => {
  const a = Math.PI / 2 - f * Math.PI * 2;
  out.x = RING.x + Math.cos(a) * RING.r;
  out.z = RING.z - Math.sin(a) * RING.r;
  return out;
};

const glass = (
  <meshPhysicalMaterial
    color="#1a2430"
    roughness={0.08}
    clearcoat={1}
    transparent
    opacity={0.55}
    envMapIntensity={2.2}
    depthWrite={false}
  />
);

const CoolCard = memo(function CoolCard({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const light = set.theme === "light";
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const today = day(PERFIL_TODAY);
  const todayX = roadX(PERFIL_TODAY);

  // Fitness of each controller per generation: improving, never all at once.
  const fitness = useMemo(() => {
    const random = createRandom(29);
    const gens = LOOP / LAP + 1;
    return Array.from({ length: GRID.cols * GRID.rows }, () => {
      const base = random();
      return Array.from({ length: gens }, (_, g) =>
        Math.min(1, base * 0.55 + g * 0.22 + random() * 0.28),
      );
    });
  }, []);

  const tmp = useMemo(() => ({ x: 0, z: 0 }), []);
  const placeToken = useMemo<Place>(
    () => (_index, time, object, color) => {
      ringPoint((time % LAP) / LAP, tmp);
      object.position.set(tmp.x, 0.06, tmp.z);
      object.scale.setScalar(0.07);
      color.copy(cool).multiplyScalar(4);
    },
    [cool, tmp],
  );
  const placeStation = useMemo<Place>(
    () => (index, time, object, color) => {
      const s = STATIONS[index];
      ringPoint(s.at, tmp);
      const level = Math.exp(-wrap(time % LAP, s.at * LAP, LAP) / 0.35);
      object.position.set(tmp.x, 0.2, tmp.z);
      object.scale.setScalar(0.07 * (1 + 0.25 * level));
      color.copy(index === 1 ? warm : cool).multiplyScalar(0.9 + 3 * level);
    },
    [cool, warm, tmp],
  );
  const mixed = useMemo(() => new Color(), []);
  const placeCell = useMemo<Place>(
    () => (index, time, object, color) => {
      const col = index % GRID.cols;
      const row = Math.floor(index / GRID.cols);
      const step = GRID.size + GRID.gap;
      const g = Math.floor(time / LAP);
      const into = (time % LAP) / LAP;
      const ripple = Math.min(
        1,
        Math.max(0, (into - 0.75 - col * 0.02) / 0.12),
      );
      const now =
        fitness[index][g] +
        (fitness[index][g + 1] - fitness[index][g]) * ripple;
      // The last generation melts back into the first, so the loop has no seam.
      const seam = Math.min(1, Math.max(0, (time - (LOOP - 0.6)) / 0.6));
      const f = now + (fitness[index][0] - now) * seam;
      const height = 0.08 + 0.5 * f;
      object.position.set(
        RING.x + (col - (GRID.cols - 1) / 2) * step,
        0.03 + height / 2,
        RING.z + (row - (GRID.rows - 1) / 2) * step,
      );
      object.scale.set(GRID.size, height, GRID.size);
      mixed.copy(warm).lerp(cool, f);
      color.copy(mixed).multiplyScalar(0.45 + 0.75 * f);
    },
    [fitness, cool, warm, mixed],
  );
  const placeGlint = useMemo<Place>(
    () => (_index, time, object, color) => {
      const u = wrap(time, 0.5, LOOP) / 2;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      object.position.set(ROAD.x0 + (todayX - ROAD.x0) * u, 0.13, ROAD.z);
      object.scale.set(0.3, 0.02, 0.24);
      color.copy(cool).multiplyScalar(2.4 * Math.sin(u * Math.PI));
    },
    [cool, todayX],
  );

  return (
    <group>
      {/* The ring, flat on the table, and the population tray inside it */}
      <mesh
        position={[RING.x, 0.02, RING.z]}
        rotation-x={-Math.PI / 2}
        receiveShadow
      >
        <torusGeometry args={[RING.r, 0.022, 16, 160]} />
        <meshStandardMaterial color={STEEL} metalness={1} roughness={0.25} />
      </mesh>
      <mesh position={[RING.x, 0.015, RING.z]} receiveShadow castShadow>
        <boxGeometry args={[1.3, 0.03, 1.05]} />
        <meshStandardMaterial
          color="#1a212b"
          metalness={0.8}
          roughness={0.35}
        />
      </mesh>
      <Anchor
        name="population"
        container={anchors}
        position={[RING.x, 0.02, RING.z + 0.55]}
      />
      {STATIONS.map((s) => {
        const p = ringPoint(s.at, { x: 0, z: 0 });
        return (
          <group key={s.name} position={[p.x, 0, p.z]}>
            <mesh position-y={0.09} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.18, 10]} />
              <meshStandardMaterial
                color={STEEL}
                metalness={1}
                roughness={0.3}
              />
            </mesh>
            <mesh position-y={0.2}>
              <sphereGeometry args={[0.1, 28, 20]} />
              {glass}
            </mesh>
            <Anchor
              name={`st-${s.name}`}
              container={anchors}
              position={[0, 0.2, 0]}
            />
          </group>
        );
      })}
      <Field count={STATIONS.length} clock={clock} place={placeStation} colored>
        <sphereGeometry args={[0.5, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={1} clock={clock} place={placeToken} colored>
        <sphereGeometry args={[0.5, 16, 12]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field
        count={GRID.cols * GRID.rows}
        clock={clock}
        place={placeCell}
        colored
        castShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      {/* Roadmap: a rail in front, a plate per phase */}
      <mesh position={[0, 0.015, ROAD.z]} receiveShadow>
        <boxGeometry args={[ROAD.x1 - ROAD.x0 + 0.1, 0.03, 0.34]} />
        <meshStandardMaterial
          color={light ? "#c9d0d8" : "#20272f"}
          metalness={light ? 0.4 : 0.9}
          roughness={0.35}
        />
      </mesh>
      {PHASES.map(([label, from, to], i) => {
        const a = roadX(from);
        const b = roadX(to);
        const done = day(to) <= today;
        const now = day(from) <= today && today < day(to);
        return (
          <group key={label}>
            <mesh
              position={[(a + b) / 2, 0.07, ROAD.z]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[b - a - 0.06, 0.08, 0.24]} />
              <meshStandardMaterial
                color={
                  done
                    ? palette.primary
                    : light
                      ? now
                        ? "#9fb0c0"
                        : "#b4bfcb"
                      : now
                        ? "#2e3a46"
                        : "#39424e"
                }
                emissive={done || now ? palette.primary : "#000000"}
                emissiveIntensity={(done ? 0.6 : now ? 0.15 : 0) * set.emissive}
                metalness={0.5}
                roughness={0.4}
              />
            </mesh>
            {now ? (
              <mesh position={[(a + b) / 2, 0.112, ROAD.z + 0.122]}>
                <boxGeometry args={[b - a - 0.06, 0.006, 0.006]} />
                <meshBasicMaterial
                  color={cool.clone().multiplyScalar(1.8)}
                  toneMapped={false}
                />
              </mesh>
            ) : null}
            <Anchor
              name={`ph-${i}`}
              container={anchors}
              position={[a + 0.05, 0.12, ROAD.z - 0.16]}
            />
          </group>
        );
      })}
      {/* Today */}
      <mesh position={[todayX, 0.26, ROAD.z]}>
        <cylinderGeometry args={[0.012, 0.012, 0.36, 10]} />
        <meshBasicMaterial
          color={warm.clone().multiplyScalar(1.4)}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[todayX, 0.46, ROAD.z]}>
        <sphereGeometry args={[0.045, 16, 12]} />
        <meshBasicMaterial
          color={warm.clone().multiplyScalar(2.6)}
          toneMapped={false}
        />
      </mesh>
      <Anchor
        name="today"
        container={anchors}
        position={[todayX, 0.53, ROAD.z]}
      />
      {["2026-10-01", "2027-01-01", "2028-01-01"].map((iso, i) => (
        <Anchor
          key={iso}
          name={`d-${i}`}
          container={anchors}
          position={[roadX(iso), 0.02, ROAD.z + 0.2]}
        />
      ))}
      <Anchor
        name="d-3"
        container={anchors}
        position={[ROAD.x1, 0.02, ROAD.z + 0.2]}
      />
      <Field count={1} clock={clock} place={placeGlint} colored>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

export const coolCard: CardSubject = {
  loop: LOOP,
  size: [1200, 630],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: {
    fov: 24,
    bounds: [4.9, 2.0],
    target: [0, 0, 1.0],
    angle: [-0.95, 0],
    placement: [0, -0.22],
    fill: [0.98, 0.98],
  },
  // Between the ring and the roadmap: both are read, neither goes to mush.
  focus: [1.2, 0.15, 0.9],
  aim: [1.5, 0.3, 0],
  tubes: [],
  shadow: [3.2, 3],
  shadowAt: [RING.x, 0, RING.z],
  halo: { color: "principal", glow: 0.1, size: [7, 3], offset: [1.2, 0.6] },
  air: [6, 2.5, 2.5],
  motes: 24,
  bokeh: 0.6,
  motion: { sway: 0.035, tilt: 0.012, push: 0.3 },
  labels: [
    {
      name: "st-propose",
      text: "Propose",
      sub: "LLM rewrites the best code",
      side: "above",
    },
    {
      name: "st-simulate",
      text: "Simulate",
      sub: "Sinergym + EnergyPlus",
      side: "right",
    },
    {
      name: "st-score",
      text: "Score",
      sub: "energy + thermal penalty",
      side: "below",
    },
    {
      name: "st-select",
      text: "Select",
      sub: "best programs survive",
      side: "left",
    },
    { name: "population", text: "population", side: "below" },
    ...PHASES.map(([label], i) => ({
      name: `ph-${i}`,
      text: label,
      side: "right" as const,
    })),
    { name: "today", text: "today", side: "above", accent: true },
    { name: "d-0", text: "Oct 2026", side: "right" },
    { name: "d-1", text: "Jan 2027", side: "below" },
    { name: "d-2", text: "Jan 2028", side: "below" },
    { name: "d-3", text: "Jun 2028", side: "left" },
  ],
  Subject: CoolCard,
};
