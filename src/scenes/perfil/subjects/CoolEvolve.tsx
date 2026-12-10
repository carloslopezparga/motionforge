"use client";

import { memo, useEffect, useMemo } from "react";
import { Color, Vector3 } from "three";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { useCanvasTexture } from "../../parts/canvasTexture";
import { GlowMaterial } from "../../parts/Glow";
import { AreaLight } from "../../parts/lights";
import { Field, type Place } from "../../parts/Field";
import { plate, roundedRect } from "../../parts/shapes";
import { brushedMetal, disposeMaps } from "../../parts/textures";
import { bezier, wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Cool Evolve — the first mission: the cooling of a data hall.
 *
 * Two rows of racks face each other across a cold aisle. Cold air (ice blue)
 * rises from the perforated tiles, is drawn through the servers and leaves
 * their backs hot (orange), climbing to the returns. Status lights blink on
 * every rack. The agent's job is to make that loop cost less energy.
 */

const LOOP = 6;
const RACKS = 7;
const RACK = { w: 0.34, h: 1.05, d: 0.55 };
const AISLE = 0.62; // half width of the cold aisle
const ROWS = [-1, 1];
const XS = Array.from(
  { length: RACKS },
  (_, i) => (i - (RACKS - 1) / 2) * (RACK.w + 0.03),
);
const AIR = 150;
const LEDS = 5;

type Flow = {
  x: number;
  row: number;
  start: number;
  height: number;
  drift: number;
};

/** A rack door: a perforated face with the server units behind it. */
const paintDoor = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) => {
  context.fillStyle = "#0b0f15";
  context.fillRect(0, 0, width, height);
  const units = 14;
  for (let u = 0; u < units; u++) {
    const y = 10 + (u * (height - 20)) / units;
    context.fillStyle = u % 3 === 1 ? "#1d2633" : "#151b24";
    context.fillRect(8, y, width - 16, (height - 20) / units - 4);
    context.fillStyle = "#2b3644";
    for (let x = 16; x < width - 24; x += 7) context.fillRect(x, y + 4, 3, 3);
  }
};

const Cool = memo(function Cool({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  // On the white set the raised floor and the ducts are painted steel, not
  // black slabs: only the racks stay dark, as they are in a real hall.
  const light = set.theme === "light";
  const door = useCanvasTexture(128, 384, paintDoor, [], "color");
  const metal = useMemo(() => brushedMetal(11), []);
  useEffect(() => () => disposeMaps(metal), [metal]);
  const ice = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const heat = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const green = useMemo(
    () => new Color("#5BE38A").multiplyScalar(set.emissive),
    [set],
  );
  const body = useMemo(
    () => plate(roundedRect(RACK.w, RACK.d, 0.02), RACK.h, 0.008),
    [],
  );

  const flows = useMemo<Flow[]>(() => {
    const random = createRandom(13);
    return Array.from({ length: AIR }, (_, i) => ({
      x: XS[Math.floor(random() * RACKS)] + (random() - 0.5) * RACK.w * 0.8,
      row: ROWS[i % 2],
      start: random() * LOOP,
      height: 0.15 + random() * (RACK.h - 0.3),
      drift: (random() - 0.5) * 0.1,
    }));
  }, []);

  const a = useMemo(() => new Vector3(), []);
  const c = useMemo(() => new Vector3(), []);
  const b = useMemo(() => new Vector3(), []);
  const mixed = useMemo(() => new Color(), []);
  const placeAir = useMemo<Place>(
    () => (index, time, object, color) => {
      const flow = flows[index];
      const travel = 2.4;
      const u = wrap(time, flow.start, LOOP) / travel;
      if (u > 1) {
        object.scale.setScalar(0);
        return;
      }
      const front = flow.row * AISLE;
      const back = flow.row * (AISLE + RACK.d + 0.05);
      if (u < 0.45) {
        // Up from the tile, then into the rack's front.
        a.set(flow.x + flow.drift, 0.02, flow.row * 0.18);
        c.set(flow.x, flow.height * 0.6, flow.row * 0.25);
        b.set(flow.x, flow.height, front);
        bezier(object.position, a, c, b, u / 0.45);
        mixed.copy(ice).multiplyScalar(1.6);
      } else if (u < 0.6) {
        // Through the servers.
        const s = (u - 0.45) / 0.15;
        object.position.set(flow.x, flow.height, front + (back - front) * s);
        mixed.copy(ice).lerp(heat, s).multiplyScalar(1.2);
      } else {
        // Out of the back, climbing to the return.
        const s = (u - 0.6) / 0.4;
        a.set(flow.x, flow.height, back);
        c.set(flow.x, flow.height + 0.25, back + flow.row * 0.25);
        b.set(flow.x + flow.drift * 2, RACK.h + 0.55, back + flow.row * 0.15);
        bezier(object.position, a, c, b, s);
        mixed.copy(heat).multiplyScalar(1.8 * (1 - s * 0.7));
      }
      object.scale.setScalar(0.013);
      color.copy(mixed);
    },
    [flows, ice, heat, a, b, c, mixed],
  );

  // Status lights on the front of each rack: mostly steady, one blinking.
  const placeLed = useMemo<Place>(
    () => (index, time, object, color) => {
      const rack = Math.floor(index / LEDS) % RACKS;
      const row = ROWS[Math.floor(index / (LEDS * RACKS))];
      const led = index % LEDS;
      object.position.set(
        XS[rack] + RACK.w / 2 - 0.05,
        0.2 + led * 0.16,
        row * (AISLE - 0.006),
      );
      object.scale.set(0.014, 0.014, 0.004);
      const blink =
        (Math.sin(time * Math.PI * 2 * (1 + ((index * 7) % 3)) + index) + 1) /
          2 >
        0.5
          ? 1
          : 0.25;
      color
        .copy(led === 0 ? ice : green)
        .multiplyScalar(2.6 * (led === 2 ? blink : 1));
    },
    [ice, green],
  );

  return (
    <group>
      {/* The floor of the hall: a raised floor with the cold aisle's perforated tiles */}
      <mesh position={[0, 0.008, 0]} receiveShadow>
        <boxGeometry
          args={[
            RACKS * (RACK.w + 0.03) + 0.6,
            0.016,
            2 * (AISLE + RACK.d) + 0.7,
          ]}
        />
        <meshStandardMaterial
          color={light ? "#c4cbd4" : "#121821"}
          roughness={0.6}
          metalness={light ? 0.2 : 0.4}
        />
      </mesh>
      {XS.map((x) => (
        <mesh key={x} position={[x, 0.018, 0]} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[RACK.w - 0.02, AISLE * 1.5]} />
          <meshBasicMaterial
            color={ice.clone().multiplyScalar(0.55)}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Racks */}
      {ROWS.map((row) =>
        XS.map((x) => (
          <group
            key={`${row}${x}`}
            position={[x, 0.016, row * (AISLE + RACK.d / 2)]}
          >
            <mesh
              geometry={body}
              rotation-x={-Math.PI / 2}
              castShadow
              receiveShadow
            >
              <meshStandardMaterial
                color="#1a1f27"
                metalness={0.85}
                roughness={0.38}
              />
            </mesh>
            {/* The perforated door */}
            <mesh
              position={[0, RACK.h / 2, -row * (RACK.d / 2 + 0.002)]}
              rotation-y={row > 0 ? Math.PI : 0}
            >
              <planeGeometry args={[RACK.w - 0.04, RACK.h - 0.06]} />
              <meshStandardMaterial
                map={door}
                metalness={0.5}
                roughness={0.45}
              />
            </mesh>
          </group>
        )),
      )}
      <Field
        count={LEDS * RACKS * ROWS.length}
        clock={clock}
        place={placeLed}
        colored
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      {/* Overhead returns: a duct over each row */}
      {ROWS.map((row) => (
        <mesh
          key={row}
          position={[0, RACK.h + 0.6, row * (AISLE + RACK.d + 0.1)]}
          castShadow
        >
          <boxGeometry args={[RACKS * (RACK.w + 0.03), 0.12, 0.28]} />
          <meshStandardMaterial
            color={light ? "#b8c1cc" : "#232a34"}
            metalness={light ? 0.45 : 0.9}
            roughness={0.35}
          />
        </mesh>
      ))}

      <Field count={AIR} clock={clock} place={placeAir} colored>
        <sphereGeometry args={[1, 8, 6]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      <pointLight
        position={[0, 0.3, 0]}
        color={palette.primary}
        intensity={1.2}
        distance={2.5}
        decay={2}
      />
      {/* Light strips over the aisle: the hall's own lights, in shot. */}
      {[-0.18, 0.18].map((z) => (
        <mesh key={z} position={[0, RACK.h + 0.42, z]}>
          <boxGeometry args={[RACKS * (RACK.w + 0.03), 0.015, 0.03]} />
          <GlowMaterial color="#e8f4ff" glow={2.4} />
        </mesh>
      ))}
      <AreaLight
        position={[0, RACK.h + 0.4, 0]}
        target={[0, 0, 0]}
        color="#dff0ff"
        intensity={5}
        width={RACKS * (RACK.w + 0.03)}
        height={0.5}
      />

      <Anchor
        name="cold"
        container={anchors}
        position={[XS[RACKS - 2], 0.05, AISLE + RACK.d + 0.45]}
      />
      <Anchor
        name="hot"
        container={anchors}
        position={[XS[0] - 0.2, RACK.h + 0.35, -(AISLE + RACK.d + 0.1)]}
      />
    </group>
  );
});

export const coolEvolve: CardSubject = {
  loop: LOOP,
  size: [1200, 300],
  colors: { colorPrincipal: "#69C9FF", colorSecundario: "#FF5A36" },
  lightColors: { colorPrincipal: "#1E7FC2", colorSecundario: "#E4521B" },
  camera: {
    fov: 28,
    bounds: [2.1, 1.15],
    target: [0.3, 0.7, 0],
    angle: [-0.22, -1.08],
    placement: [0.44, -0.06],
    fill: [0.48, 0.92],
  },
  focus: [0.2, 0.6, 0],
  aim: [0, 0.7, 0],
  tubes: [],
  shadow: [3.2, 3.2],
  halo: { color: "principal", glow: 0.1, size: [8, 3.2], offset: [0, 0.6] },
  air: [3, 2, 2.2],
  motes: 18,
  bokeh: 1.7,
  labels: [
    { name: "cold", text: "cold aisle", side: "right", accent: true },
    { name: "hot", text: "hot exhaust", side: "above" },
  ],
  Subject: Cool,
};
