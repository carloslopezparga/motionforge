"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Shape,
  ShapeGeometry,
  TubeGeometry,
  Vector3,
  type Group,
  type MeshBasicMaterial,
} from "three";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { useCanvasTexture } from "../../parts/canvasTexture";
import { Field, type Place } from "../../parts/Field";
import { plate, roundedRect } from "../../parts/shapes";
import { easeInOut, gaussian, placeBetween, smooth, wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Quant Vol Stack — pricing a 15-minute Bitcoin Up/Down market.
 *
 * A glass trading panel stands on the floor. On it, the BTC price runs up to
 * "now"; from there a fan of simulated paths spreads to the close, and at the
 * close a Student-t density stands on its side: green above the price to
 * beat (Up), red below. Two fans per loop, each a fresh draw.
 */

const LOOP = 6;
const S = 1.06; // price now (world height)
const K = 0.98; // price to beat
const NOW = 0;
const CLOSE = 2.0;
const START = -2.45;
const PATHS = 26;
const STEPS = 20;
const NU = 3.5;

const BLUE = "#58A6FF";

/** Student-t density (unnormalised) with ν degrees of freedom. */
const studentT = (x: number) => (1 + (x * x) / NU) ** (-(NU + 1) / 2);

type Path = { points: Vector3[]; up: boolean; glow: number };

const makeFan = (seed: number): Path[] => {
  const random = createRandom(seed);
  return Array.from({ length: PATHS }, () => {
    const points = [new Vector3(NOW, S, 0.02)];
    let y = S;
    const kick = gaussian(random) * 0.02;
    for (let j = 1; j <= STEPS; j++) {
      // Fat tails: now and then a bigger step.
      const jump = random() < 0.07 ? gaussian(random) * 0.07 : 0;
      y += gaussian(random) * 0.032 + kick + jump;
      points.push(
        new Vector3(
          NOW + (CLOSE - NOW) * (j / STEPS),
          y,
          0.02 + (random() - 0.5) * 0.04,
        ),
      );
    }
    return { points, up: y > K, glow: 0.35 + random() * 0.8 };
  });
};

const FANS = [makeFan(41), makeFan(77)];

/** Grid of the glass panel: faint lines, a brighter rule at the strike. */
const paintGrid = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) => {
  context.clearRect(0, 0, width, height);
  context.strokeStyle = "rgba(150,180,210,0.22)";
  context.lineWidth = 1;
  for (let x = 0; x <= width; x += width / 26) {
    context.beginPath();
    context.moveTo(x + 0.5, 0);
    context.lineTo(x + 0.5, height);
    context.stroke();
  }
  for (let y = 0; y <= height; y += height / 9) {
    context.beginPath();
    context.moveTo(0, y + 0.5);
    context.lineTo(width, y + 0.5);
    context.stroke();
  }
};

const PANEL = { width: 5.6, height: 1.75, y: 1.06 };

const Quant = memo(function Quant({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const green = useMemo(
    () =>
      new Color(palette.primary).multiplyScalar(Math.max(0.55, set.emissive)),
    [palette.primary, set],
  );
  const red = useMemo(
    () =>
      new Color(palette.secondary).multiplyScalar(Math.max(0.55, set.emissive)),
    [palette.secondary, set],
  );
  const grid = useCanvasTexture(1024, 320, paintGrid, [], "color");
  const nowDot = useRef<Group>(null);
  const densityGroup = useRef<Group>(null);
  const nowMaterial = useRef<MeshBasicMaterial>(null);

  // The past: one seeded random walk up to "now".
  const past = useMemo(() => {
    const random = createRandom(9);
    const points: Vector3[] = [];
    const n = 70;
    let y = S - 0.18;
    for (let i = 0; i <= n; i++) {
      const x = START + (NOW - START) * (i / n);
      y += gaussian(random) * 0.03 + (S - y) * 0.04 * (i / n);
      points.push(new Vector3(x, i === n ? S : y, 0.02));
    }
    return new TubeGeometry(
      new CatmullRomCurve3(points),
      220,
      0.0075,
      6,
      false,
    );
  }, []);
  useLayoutEffect(() => () => past.dispose(), [past]);

  // The density at the close, on its side: above the strike green, below red.
  const density = useMemo(() => {
    const half = 0.78;
    const width = 0.62;
    const sample = (from: number, to: number) => {
      const shape = new Shape();
      shape.moveTo(0, from);
      const n = 48;
      for (let i = 0; i <= n; i++) {
        const y = from + ((to - from) * i) / n;
        shape.lineTo(width * studentT((y - S) / 0.22), y);
      }
      shape.lineTo(0, to);
      shape.lineTo(0, from);
      return new ShapeGeometry(shape, 1);
    };
    const outline: Vector3[] = [];
    for (let i = 0; i <= 80; i++) {
      const y = S - half + (2 * half * i) / 80;
      outline.push(new Vector3(width * studentT((y - S) / 0.22), y, 0));
    }
    return {
      up: sample(K, S + half),
      down: sample(S - half, K),
      line: new TubeGeometry(
        new CatmullRomCurve3(outline),
        160,
        0.006,
        6,
        false,
      ),
    };
  }, []);
  useLayoutEffect(
    () => () => {
      density.up.dispose();
      density.down.dispose();
      density.line.dispose();
    },
    [density],
  );

  const base = useMemo(
    () => plate(roundedRect(PANEL.width + 0.2, 0.42, 0.05), 0.05, 0.01),
    [],
  );
  useLayoutEffect(() => () => base.dispose(), [base]);

  // Fans: segment j of a path is on once the fan has been drawn that far.
  const a = useMemo(() => new Vector3(), []);
  const b = useMemo(() => new Vector3(), []);
  const placeSegment = useMemo<Place>(
    () => (index, time, object, color) => {
      const fanIndex = Math.floor(index / (PATHS * STEPS));
      const rest = index % (PATHS * STEPS);
      const path = FANS[fanIndex][Math.floor(rest / STEPS)];
      const step = rest % STEPS;
      const local = wrap(time, fanIndex * (LOOP / 2), LOOP);
      const drawn = easeInOut((local - 0.15) / 1.5) * STEPS;
      const fade = 1 - smooth((local - 2.35) / 0.55);
      if (local > LOOP / 2 || drawn <= step || fade <= 0) {
        object.scale.setScalar(0);
        return;
      }
      const part = Math.min(1, drawn - step);
      a.copy(path.points[step]);
      b.copy(path.points[step + 1])
        .sub(a)
        .multiplyScalar(part)
        .add(a);
      placeBetween(object, a, b, 0.0034);
      color.copy(path.up ? green : red).multiplyScalar(path.glow * fade * 1.6);
    },
    [green, red, a, b],
  );

  // Life that is not a field: the dot at "now" breathes; the density swells
  // a little as each new fan lands.
  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        const beat = 0.5 - 0.5 * Math.cos((time / LOOP) * Math.PI * 4);
        if (nowDot.current) nowDot.current.scale.setScalar(1 + 0.35 * beat);
        if (nowMaterial.current)
          nowMaterial.current.color
            .set("#ffffff")
            .multiplyScalar(1.6 + 2.2 * beat);
        if (densityGroup.current)
          densityGroup.current.scale.x = 0.92 + 0.1 * beat;
      }),
    [clock],
  );

  const blue = useMemo(() => new Color(BLUE).multiplyScalar(1.5), []);
  const dashes = useMemo(
    () => Array.from({ length: 22 }, (_, i) => NOW + 0.05 + i * 0.12),
    [],
  );

  return (
    <group>
      {/* The panel: tinted glass on a steel foot. */}
      <mesh
        geometry={base}
        rotation-x={-Math.PI / 2}
        position={[0, 0.01, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={set.theme === "light" ? "#c3cad3" : "#1a212b"}
          metalness={set.theme === "light" ? 0.4 : 0.9}
          roughness={0.35}
        />
      </mesh>
      <mesh position={[0, PANEL.y, -0.06]}>
        <boxGeometry args={[PANEL.width, PANEL.height + 0.3, 0.03]} />
        <meshPhysicalMaterial
          color={set.theme === "light" ? "#f3f6f9" : "#0d1620"}
          metalness={0.1}
          roughness={0.12}
          clearcoat={1}
          clearcoatRoughness={0.05}
          transparent
          opacity={set.theme === "light" ? 0.9 : 0.72}
          envMapIntensity={1.4}
        />
      </mesh>
      <mesh position={[0, PANEL.y, -0.04]}>
        <planeGeometry args={[PANEL.width - 0.1, PANEL.height + 0.2]} />
        <meshBasicMaterial
          map={grid}
          transparent
          toneMapped={false}
          opacity={0.9}
          depthWrite={false}
        />
      </mesh>
      {/* Two posts hold the glass. */}
      {[-PANEL.width / 2 + 0.25, PANEL.width / 2 - 0.25].map((x) => (
        <mesh
          key={x}
          position={[x, (PANEL.y - PANEL.height / 2) / 2, -0.06]}
          castShadow
        >
          <cylinderGeometry
            args={[0.018, 0.018, PANEL.y - PANEL.height / 2, 12]}
          />
          <meshStandardMaterial color="#6b7684" metalness={1} roughness={0.3} />
        </mesh>
      ))}

      {/* Past price */}
      <mesh geometry={past}>
        <meshBasicMaterial color={blue} toneMapped={false} />
      </mesh>
      {/* Now: a rule and a dot */}
      <mesh position={[NOW, PANEL.y, 0.0]}>
        <boxGeometry args={[0.006, PANEL.height, 0.006]} />
        <meshBasicMaterial
          color={new Color("#cfd8e3").multiplyScalar(0.55)}
          toneMapped={false}
        />
      </mesh>
      <group ref={nowDot} position={[NOW, S, 0.03]}>
        <mesh>
          <sphereGeometry args={[0.03, 20, 14]} />
          <meshBasicMaterial
            ref={nowMaterial}
            color="#ffffff"
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* The price to beat */}
      {dashes.map((x) => (
        <mesh key={x} position={[x + 0.035, K, 0.015]}>
          <boxGeometry args={[0.07, 0.006, 0.006]} />
          <meshBasicMaterial
            color={new Color("#e6edf3").multiplyScalar(0.9)}
            toneMapped={false}
          />
        </mesh>
      ))}

      <Field
        count={FANS.length * PATHS * STEPS}
        clock={clock}
        place={placeSegment}
        colored
      >
        <cylinderGeometry args={[1, 1, 1, 5, 1, true]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      {/* Student-t at the close */}
      <group ref={densityGroup} position={[CLOSE + 0.04, 0, 0.02]}>
        <mesh geometry={density.up}>
          <meshBasicMaterial
            color={green.clone().multiplyScalar(0.55)}
            transparent
            opacity={0.4}
            side={DoubleSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={density.down}>
          <meshBasicMaterial
            color={red.clone().multiplyScalar(0.55)}
            transparent
            opacity={0.4}
            side={DoubleSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
        <mesh geometry={density.line}>
          <meshBasicMaterial
            color={new Color("#e6edf3").multiplyScalar(1.3)}
            toneMapped={false}
          />
        </mesh>
      </group>
      <mesh position={[CLOSE + 0.04, PANEL.y, 0.0]}>
        <boxGeometry args={[0.006, PANEL.height, 0.006]} />
        <meshBasicMaterial
          color={new Color("#cfd8e3").multiplyScalar(0.35)}
          toneMapped={false}
        />
      </mesh>

      <Anchor
        name="past"
        container={anchors}
        position={[START + 0.15, S - 0.05, 0]}
      />
      <Anchor
        name="now"
        container={anchors}
        position={[NOW, PANEL.y + PANEL.height / 2 - 0.02, 0]}
      />
      <Anchor
        name="strike"
        container={anchors}
        position={[CLOSE + 0.66, K, 0]}
      />
      <Anchor
        name="pup"
        container={anchors}
        position={[CLOSE + 0.42, S + 0.3, 0]}
      />
    </group>
  );
});

export const quant: CardSubject = {
  loop: LOOP,
  colors: { colorPrincipal: "#3FB950", colorSecundario: "#F85149" },
  camera: {
    fov: 24,
    bounds: [3.3, 1.05],
    target: [0.2, 0.98, 0],
    angle: [-0.08, 0.24],
    placement: [-0.03, -0.02],
    fill: [0.8, 0.8],
  },
  focus: [0.8, 1.0, 0],
  aim: [0, 1.0, 0],
  tubes: [],
  shadow: [6.2, 0.9],
  halo: { color: "principal", glow: 0.1, size: [8, 3], offset: [0.4, 0.4] },
  air: [3.4, 2.2, 1.6],
  bokeh: 1.8,
  motes: 22,
  labels: [
    { name: "past", text: "BTC · 1-min bars", side: "above" },
    { name: "now", text: "now", side: "below" },
    { name: "strike", text: "to beat", side: "right" },
    { name: "pup", text: "P(Up) 0.61", side: "right", accent: true },
  ],
  Subject: Quant,
};
