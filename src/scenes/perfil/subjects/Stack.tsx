"use client";

import { memo, useLayoutEffect, useMemo } from "react";
import { Color, Vector3 } from "three";
import { LANGUAGES, STACK } from "../../../perfil/data";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { Field, type Place } from "../../parts/Field";
import { plate, roundedRect } from "../../parts/shapes";
import { placeBetween, wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Stack — the tools wired to the projects that use them, as an instrument.
 *
 * Three steel rails stand on a long base: languages on the left, projects in
 * the middle (glass plates), frameworks and tools on the right. Filaments
 * join what uses what, and pulses run along them: cyan into a project, orange
 * out of it. In front, the public code by language as a bar of blocks.
 *
 * World units follow the card: about 1 unit per 100 px of the 1200×664 card.
 */

const LOOP = 6;
const X = { lang: -3.55, proj: 0.05, tool: 3.25 };
const TOP = 2.05;
const BOTTOM = -1.45;
/** The graph stands on the table: its group is lifted by LIFT. The bar lies in front, on the table. */
const LIFT = 2.05;
const BAR = { y: 0.09, z: 1.25, x0: -4.9, x1: 4.9, h: 0.14 };

/** Legend: each entry gets room in proportion to its text, so long names never collide. */
const legendText = ([name, share]: readonly [string, number]) =>
  `${name} ${(share * 100).toFixed(1)}%`;
const LEGEND_X = (() => {
  const room = LANGUAGES.map((entry) => legendText(entry).length + 4);
  const total = room.reduce((a, b) => a + b, 0);
  const span = BAR.x1 - BAR.x0 - 0.2;
  let at = BAR.x0 + 0.1;
  return room.map((r) => {
    const x = at;
    at += (r / total) * span;
    return x;
  });
})();
const LANG_COLORS = [
  "#3FD0E0",
  "#FF6A2B",
  "#2A8C99",
  "#FFB38F",
  "#8FE6EF",
  "#B54A22",
  "#5B6B7E",
];
const STEEL = "#5b6674";

const column = (n: number, top = TOP, bottom = BOTTOM) =>
  Array.from(
    { length: n },
    (_, i) => top - ((top - bottom) * i) / Math.max(1, n - 1),
  );

const LANG_Y = column(STACK.languages.length, TOP - 0.35, BOTTOM + 0.35);
const PROJ_Y = column(STACK.projects.length, TOP - 0.05, BOTTOM + 0.05);
const TOOL_Y = column(STACK.tools.length);

type Link = { from: Vector3; to: Vector3; out: boolean; start: number };

const Stack = memo(function Stack({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );

  const links = useMemo<Link[]>(() => {
    const random = createRandom(9);
    const out: Link[] = [];
    STACK.projects.forEach((project, p) => {
      const [ins, outs] = STACK.uses[project];
      for (const name of ins) {
        const l = STACK.languages.indexOf(name);
        out.push({
          from: new Vector3(X.lang, LANG_Y[l], 0),
          to: new Vector3(X.proj - 0.75, PROJ_Y[p], 0),
          out: false,
          start: random() * LOOP,
        });
      }
      for (const name of outs) {
        const t = STACK.tools.indexOf(name);
        out.push({
          from: new Vector3(X.proj + 0.75, PROJ_Y[p], 0),
          to: new Vector3(X.tool, TOOL_Y[t], 0),
          out: true,
          start: random() * LOOP,
        });
      }
    });
    return out;
  }, []);

  const TRAVEL = 0.9;
  const placeLink = useMemo<Place>(
    () => (index, time, object, color) => {
      const link = links[index];
      placeBetween(object, link.from, link.to, 0.0045);
      const dt = wrap(time, link.start, LOOP);
      const trace = dt < TRAVEL ? dt / TRAVEL : Math.exp(-(dt - TRAVEL) / 0.8);
      color.copy(link.out ? warm : cool).multiplyScalar(0.28 + 1.8 * trace);
    },
    [links, cool, warm],
  );
  const placePulse = useMemo<Place>(
    () => (index, time, object, color) => {
      const link = links[index];
      const dt = wrap(time, link.start, LOOP);
      if (dt > TRAVEL) {
        object.scale.setScalar(0);
        return;
      }
      object.position.lerpVectors(link.from, link.to, dt / TRAVEL);
      object.scale.setScalar(0.03);
      color.copy(link.out ? warm : cool).multiplyScalar(4);
    },
    [links, cool, warm],
  );
  const beads = useMemo(
    () => [
      ...LANG_Y.map((y) => ({ x: X.lang, y, warm: false, r: 0.075 })),
      ...TOOL_Y.map((y) => ({ x: X.tool, y, warm: true, r: 0.05 })),
    ],
    [],
  );
  const placeBead = useMemo<Place>(
    () => (index, time, object, color) => {
      const bead = beads[index];
      object.position.set(bead.x, bead.y, 0);
      object.scale.setScalar(bead.r * 0.45);
      const beat =
        0.5 + 0.5 * Math.sin((time / LOOP) * Math.PI * 2 * 2 + index);
      color.copy(bead.warm ? warm : cool).multiplyScalar(1 + 0.8 * beat);
    },
    [beads, cool, warm],
  );

  const pill = useMemo(
    () => plate(roundedRect(1.5, 0.3, 0.15), 0.06, 0.015),
    [],
  );
  const base = useMemo(
    () => plate(roundedRect(8.2, 0.7, 0.08), 0.08, 0.015),
    [],
  );
  useLayoutEffect(
    () => () => {
      pill.dispose();
      base.dispose();
    },
    [pill, base],
  );

  let barX = BAR.x0;
  return (
    <group>
      <group position-y={LIFT}>
        {/* Base and rails */}
        <mesh
          geometry={base}
          rotation-x={-Math.PI / 2}
          position={[0, BOTTOM - 0.55, 0]}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color="#1b222c"
            metalness={0.85}
            roughness={0.4}
          />
        </mesh>
        {[X.lang, X.tool].map((x) => (
          <mesh
            key={x}
            position={[x, (TOP + BOTTOM - 0.55) / 2 + 0.1, -0.03]}
            castShadow
          >
            <cylinderGeometry args={[0.012, 0.012, TOP - BOTTOM + 0.75, 12]} />
            <meshStandardMaterial
              color={STEEL}
              metalness={1}
              roughness={0.28}
            />
          </mesh>
        ))}
        {beads.map((bead, i) => (
          <mesh key={i} position={[bead.x, bead.y, 0]}>
            <sphereGeometry args={[bead.r, 24, 18]} />
            <meshPhysicalMaterial
              color="#1a2430"
              roughness={0.08}
              clearcoat={1}
              transparent
              opacity={0.55}
              envMapIntensity={2.2}
              depthWrite={false}
            />
          </mesh>
        ))}
        {STACK.languages.map((name, i) => (
          <Anchor
            key={name}
            name={`l-${i}`}
            container={anchors}
            position={[X.lang - 0.12, LANG_Y[i], 0]}
          />
        ))}
        {STACK.tools.map((name, i) => (
          <Anchor
            key={name}
            name={`t-${i}`}
            container={anchors}
            position={[X.tool + 0.1, TOOL_Y[i], 0]}
          />
        ))}

        {/* Projects: glass plates on a central spine */}
        <mesh
          position={[X.proj, (TOP + BOTTOM - 0.55) / 2 + 0.1, -0.12]}
          castShadow
        >
          <cylinderGeometry args={[0.014, 0.014, TOP - BOTTOM + 0.75, 12]} />
          <meshStandardMaterial color={STEEL} metalness={1} roughness={0.28} />
        </mesh>
        {STACK.projects.map((name, i) => (
          <group key={name} position={[X.proj, PROJ_Y[i], 0]}>
            <mesh geometry={pill} position={[0, 0, -0.03]}>
              <meshPhysicalMaterial
                color={
                  set.emissive < 1
                    ? name === "This Profile"
                      ? "#fbe9e1"
                      : "#f7fafc"
                    : name === "This Profile"
                      ? "#3a1c10"
                      : "#14202b"
                }
                roughness={0.12}
                clearcoat={1}
                metalness={0.3}
                transparent
                opacity={0.85}
                envMapIntensity={1.8}
              />
            </mesh>
            <mesh position={[0, -0.152, 0.035]}>
              <boxGeometry args={[1.3, 0.005, 0.005]} />
              <meshBasicMaterial
                color={(name === "This Profile" ? warm : cool)
                  .clone()
                  .multiplyScalar(1.3)}
                toneMapped={false}
              />
            </mesh>
            <Anchor
              name={`p-${i}`}
              container={anchors}
              position={[0, 0, 0.05]}
            />
          </group>
        ))}

        <Field count={links.length} clock={clock} place={placeLink} colored>
          <cylinderGeometry args={[1, 1, 1, 6, 1, true]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
        <Field count={links.length} clock={clock} place={placePulse} colored>
          <sphereGeometry args={[1, 12, 8]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
        <Field count={beads.length} clock={clock} place={placeBead} colored>
          <sphereGeometry args={[1, 16, 12]} />
          <meshBasicMaterial toneMapped={false} />
        </Field>
      </group>

      {/* Public code by language */}
      {LANGUAGES.map(([name, share], i) => {
        const w = (BAR.x1 - BAR.x0) * share;
        const x = barX + w / 2;
        barX += w;
        const legendX = LEGEND_X[i];
        return (
          <group key={name}>
            <mesh position={[x, BAR.y, BAR.z]} castShadow receiveShadow>
              <boxGeometry args={[Math.max(0.02, w - 0.03), BAR.h, 0.2]} />
              <meshStandardMaterial
                color={LANG_COLORS[i]}
                emissive={LANG_COLORS[i]}
                emissiveIntensity={0.35 * set.emissive}
                metalness={0.3}
                roughness={0.35}
              />
            </mesh>
            <mesh position={[legendX, 0.06, BAR.z + 1.55]}>
              <boxGeometry args={[0.11, 0.11, 0.11]} />
              <meshStandardMaterial
                color={LANG_COLORS[i]}
                emissive={LANG_COLORS[i]}
                emissiveIntensity={0.3}
              />
            </mesh>
            <Anchor
              name={`g-${i}`}
              container={anchors}
              position={[legendX + 0.1, 0.06, BAR.z + 1.55]}
            />
          </group>
        );
      })}
    </group>
  );
});

export const stack: CardSubject = {
  loop: LOOP,
  size: [1200, 664],
  colors: { colorPrincipal: "#3FD0E0", colorSecundario: "#FF6A2B" },
  lightColors: { colorPrincipal: "#0E97A6", colorSecundario: "#E4521B" },
  camera: {
    fov: 18,
    bounds: [5.9, 2.9],
    target: [0, 1.75, 0.4],
    angle: [-0.25, 0.1],
    placement: [0, -0.08],
    fill: [1, 0.98],
  },
  focus: [0, LIFT, 0],
  aim: [0, LIFT, 0],
  tubes: [],
  shadow: [9, 1.4],
  shadowAt: [0, 0, 0],
  halo: { color: "principal", glow: 0.08, size: [12, 5], offset: [0, 0.5] },
  air: [6, 3, 1.8],
  motes: 22,
  bokeh: 0.9,
  motion: { sway: 0.03, tilt: 0.01, push: 0.25 },
  labels: [
    ...STACK.languages.map((text, i) => ({
      name: `l-${i}`,
      text,
      side: "left" as const,
    })),
    ...STACK.tools.map((text, i) => ({
      name: `t-${i}`,
      text,
      side: "right" as const,
    })),
    ...STACK.projects.map((text, i) => ({
      name: `p-${i}`,
      text,
      side: "center" as const,
    })),
    ...LANGUAGES.map(([name, share], i) => ({
      name: `g-${i}`,
      text: legendText([name, share]),
      side: "right" as const,
    })),
  ],
  Subject: Stack,
};
