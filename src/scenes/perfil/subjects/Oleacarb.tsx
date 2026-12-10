"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  Color,
  TubeGeometry,
  Vector3,
  type MeshBasicMaterial,
} from "three";
import { Anchor } from "../../parts/Anchor";
import { Field, type Place } from "../../parts/Field";
import { brushedMetal, disposeMaps } from "../../parts/textures";
import { wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";
import { PLANT } from "./plant-data";

/**
 * Oleacarb — the plant, as a model on a desk at night.
 *
 * The team's layout (200 × 200 m) built in blocks: halls, silos, the stack.
 * Olive pits come in on the conveyor from the mill next door and run the
 * process route over the roofs: olive green on the way in, glowing amber
 * through the 1,300 °C kilns, graphite once they are hard carbon. The kiln
 * hall breathes, the stack smokes and its beacon blinks.
 */

const LOOP = 6;
const S = 0.021; // world units per metre
const H = 1.5; // heights exaggerated a little so the model reads from above
const ROUTE_Y = 0.5;

const at = (x: number, y: number, h = 0): Vector3 =>
  new Vector3((x - 100) * S, h, (y - 100) * S);

const WALL: Record<string, [string, string]> = {
  Proceso: ["#3e4a26", "#6d7a44"],
  Almacenes: ["#5a4520", "#8a6a33"],
  Servicios: ["#363c44", "#59616b"],
  Seguridad: ["#5a3326", "#87513e"],
  Personas: ["#1d4249", "#2f6a73"],
};

const PITS = 34;

const Oleacarb = memo(function Oleacarb({
  palette,
  clock,
  anchors,
}: SubjectProps) {
  // Corrugated cladding and weathered roofs: no surface is a flat colour.
  const sheet = useMemo(() => brushedMetal(21), []);
  useEffect(() => () => disposeMaps(sheet), [sheet]);
  const olive = useMemo(() => new Color(palette.primary), [palette.primary]);
  const amber = useMemo(
    () => new Color(palette.secondary),
    [palette.secondary],
  );
  const graphite = useMemo(() => new Color("#9fb3c8"), []);
  const kilnGlow = useRef<MeshBasicMaterial[]>([]);
  const beacon = useRef<MeshBasicMaterial>(null);

  // The process route: in from the mill on the conveyor, then hall to hall.
  const route = useMemo(() => {
    const points = [
      at(40, -14, 0.08),
      at(40, 12, 0.3),
      at(40, 41, ROUTE_Y),
      ...PLANT.route.slice(2).map(([x, y]) => at(x, y, ROUTE_Y)),
    ];
    return new CatmullRomCurve3(points, false, "centripetal", 0.2);
  }, []);
  const guide = useMemo(
    () => new TubeGeometry(route, 200, 0.006, 6, false),
    [route],
  );
  useLayoutEffect(() => () => guide.dispose(), [guide]);

  const mixed = useMemo(() => new Color(), []);
  const placePit = useMemo<Place>(
    () => (index, time, object, color) => {
      const p = wrap(time, (index * LOOP) / PITS, LOOP) / LOOP;
      route.getPointAt(p, object.position);
      object.position.y += 0.035;
      object.scale.setScalar(0.022);
      // Olive → amber in the kilns (the middle of the route) → graphite.
      if (p < 0.5) mixed.copy(olive).multiplyScalar(1.5);
      else if (p < 0.75)
        mixed
          .copy(olive)
          .lerp(amber, Math.min(1, (p - 0.5) / 0.06))
          .multiplyScalar(1.5 + 2.6 * Math.sin(((p - 0.5) / 0.25) * Math.PI));
      else
        mixed
          .copy(amber)
          .lerp(graphite, Math.min(1, (p - 0.75) / 0.08))
          .multiplyScalar(1.4);
      color.copy(mixed);
    },
    [route, olive, amber, graphite, mixed],
  );

  // Smoke from the stack: puffs that rise, swell and fade, two per second.
  const stack = PLANT.zones.find((z) => z.id === "CH")!;
  const stackTop = at(stack.x + stack.w / 2, stack.y + stack.h / 2, 30 * S * H);
  const placePuff = useMemo<Place>(
    () => (index, time, object, color) => {
      const phase = wrap(time * 2, (index / 12) * 2, 2) / 2;
      object.position.set(
        stackTop.x + phase * 0.35 + Math.sin(index * 1.7) * 0.02,
        stackTop.y + phase * 0.42,
        stackTop.z - phase * 0.08,
      );
      object.scale.setScalar(0.025 + phase * 0.11);
      color.setScalar(0.32 * (1 - phase) * Math.min(1, phase * 6));
    },
    [stackTop],
  );

  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        const phase = (time / LOOP) * Math.PI * 2;
        for (const material of kilnGlow.current) {
          if (material)
            material.color
              .copy(amber)
              .multiplyScalar(1.6 + 0.9 * (0.5 + 0.5 * Math.sin(phase * 3)));
        }
        if (beacon.current) {
          const on = wrap(time, 0, 1) < 0.18;
          beacon.current.color.set("#ff3b2f").multiplyScalar(on ? 4 : 0.25);
        }
      }),
    [clock, amber],
  );

  const blocks = PLANT.zones.filter(
    (z) => z.type === "nave" || z.type === "edif",
  );
  const silos = PLANT.zones.find((z) => z.type === "silo")!;
  const pads = PLANT.zones.filter(
    (z) => z.type === "exterior" && z.id !== "CH",
  );

  return (
    <group>
      {/* The parcel on its board */}
      <mesh position={[0, 0.012, 0]} receiveShadow castShadow>
        <boxGeometry args={[200 * S + 0.12, 0.024, 200 * S + 0.12]} />
        <meshStandardMaterial color="#141b17" roughness={0.8} metalness={0.1} />
      </mesh>
      {PLANT.roads.map(([x, y, w, d], i) => (
        <mesh key={i} position={at(x + w / 2, y + d / 2, 0.026)} receiveShadow>
          <boxGeometry args={[w * S, 0.004, d * S]} />
          <meshStandardMaterial color="#2a322e" roughness={0.9} />
        </mesh>
      ))}
      <mesh
        position={at(
          PLANT.green[0] + PLANT.green[2] / 2,
          PLANT.green[1] + PLANT.green[3] / 2,
          0.027,
        )}
        receiveShadow
      >
        <boxGeometry args={[PLANT.green[2] * S, 0.006, PLANT.green[3] * S]} />
        <meshStandardMaterial color="#23331f" roughness={0.9} />
      </mesh>

      {/* Halls and buildings */}
      {blocks.map((zone) => {
        const height = (zone.h_m ?? 6) * S * H;
        const [wall, roof] = WALL[zone.cat];
        const centre = at(
          zone.x + zone.w / 2,
          zone.y + zone.h / 2,
          0.024 + height / 2,
        );
        const kiln = zone.id === "N4" || zone.id === "N2";
        return (
          <group key={zone.id}>
            <mesh position={centre} castShadow receiveShadow>
              <boxGeometry args={[zone.w * S, height, zone.h * S]} />
              <meshStandardMaterial
                color={wall}
                roughness={0.7}
                metalness={0.25}
                roughnessMap={sheet.roughnessMap}
                normalMap={sheet.normalMap}
              />
            </mesh>
            <mesh
              position={[centre.x, centre.y + height / 2 + 0.003, centre.z]}
              receiveShadow
            >
              <boxGeometry
                args={[zone.w * S * 0.98, 0.006, zone.h * S * 0.98]}
              />
              <meshStandardMaterial
                color={roof}
                roughness={0.5}
                metalness={0.45}
                roughnessMap={sheet.roughnessMap}
                normalMap={sheet.normalMap}
              />
            </mesh>
            {/* A row of lit windows on the south face */}
            <mesh
              position={[
                centre.x,
                centre.y - height * 0.12,
                centre.z + (zone.h * S) / 2 + 0.002,
              ]}
            >
              <planeGeometry args={[zone.w * S * 0.84, height * 0.16]} />
              <meshBasicMaterial
                ref={(material) => {
                  if (kiln && material && !kilnGlow.current.includes(material))
                    kilnGlow.current.push(material);
                }}
                color={
                  kiln
                    ? amber.clone().multiplyScalar(2)
                    : new Color("#ffd9a0").multiplyScalar(0.9)
                }
                toneMapped={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Four silos */}
      {[
        [7.5, 7.5],
        [22.5, 7.5],
        [7.5, 22.5],
        [22.5, 22.5],
      ].map(([a, b], i) => (
        <mesh
          key={i}
          position={at(silos.x + a, silos.y + b, 0.024 + (16 * S * H) / 2)}
          castShadow
          receiveShadow
        >
          <cylinderGeometry args={[5.25 * S, 5.25 * S, 16 * S * H, 32]} />
          <meshStandardMaterial
            color="#8a7a5a"
            roughness={0.35}
            metalness={0.6}
          />
        </mesh>
      ))}

      {/* Yards and tanks: low pads */}
      {pads.map((zone) => (
        <mesh
          key={zone.id}
          position={at(zone.x + zone.w / 2, zone.y + zone.h / 2, 0.03)}
          receiveShadow
        >
          <boxGeometry args={[zone.w * S, 0.012, zone.h * S]} />
          <meshStandardMaterial
            color={zone.id === "BP" ? "#0e2230" : WALL[zone.cat][0]}
            roughness={zone.id === "BP" ? 0.1 : 0.8}
            metalness={zone.id === "BP" ? 0.6 : 0.1}
          />
        </mesh>
      ))}

      {/* The stack and its beacon */}
      <mesh
        position={at(
          stack.x + stack.w / 2,
          stack.y + stack.h / 2,
          (30 * S * H) / 2 + 0.024,
        )}
        castShadow
      >
        <cylinderGeometry
          args={[1.1 * S * 1.6, 1.5 * S * 1.6, 30 * S * H, 20]}
        />
        <meshStandardMaterial color="#6b716c" roughness={0.5} metalness={0.4} />
      </mesh>
      <mesh position={[stackTop.x, stackTop.y + 0.01, stackTop.z]}>
        <sphereGeometry args={[0.012, 12, 10]} />
        <meshBasicMaterial ref={beacon} color="#ff3b2f" toneMapped={false} />
      </mesh>

      {/* The mill's conveyor coming in from the north */}
      <mesh position={at(40, -2, 0.12)} rotation-x={0.25} castShadow>
        <boxGeometry args={[1.4 * S * 2, 0.02, 30 * S]} />
        <meshStandardMaterial color="#b9862c" roughness={0.6} metalness={0.3} />
      </mesh>

      {/* The route, faint, and the pits running it */}
      <mesh geometry={guide}>
        <meshBasicMaterial
          color={olive.clone().multiplyScalar(0.55)}
          toneMapped={false}
          transparent
          opacity={0.7}
        />
      </mesh>
      <Field count={PITS} clock={clock} place={placePit} colored>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={12} clock={clock} place={placePuff} colored>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial
          toneMapped={false}
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
        />
      </Field>

      <Anchor
        name="in"
        container={anchors}
        position={at(40, -12, 0.1).toArray()}
      />
      <Anchor
        name="kilns"
        container={anchors}
        position={at(146, 51, ROUTE_Y + 0.08).toArray()}
      />
      <Anchor
        name="out"
        container={anchors}
        position={at(154, 131, ROUTE_Y).toArray()}
      />
    </group>
  );
});

export const oleacarb: CardSubject = {
  loop: LOOP,
  colors: { colorPrincipal: "#B7CF54", colorSecundario: "#F4A73A" },
  camera: {
    fov: 26,
    bounds: [3.15, 1.3],
    target: [0.15, 0.22, 0.1],
    angle: [-0.6, -0.42],
    placement: [0.04, -0.2],
    fill: [0.8, 0.86],
  },
  focus: [0.3, 0.2, 0],
  aim: [0, 0.3, 0],
  tubes: [],
  shadow: [5.2, 5.2],
  halo: null,
  air: [2.8, 1.4, 2.4],
  motes: 16,
  bokeh: 1.4,
  labels: [
    { name: "in", text: "olive pits in", side: "left" },
    { name: "kilns", text: "1,300 °C kilns", side: "above", accent: true },
    { name: "out", text: "hard carbon out", side: "right" },
  ],
  Subject: Oleacarb,
};
