"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Color, Quaternion, Vector3, type Group, type PointLight } from "three";
import { PERFIL_THEMES, type PerfilSet } from "../../perfil/look";
import type { PerfilThree } from "../../timelines/perfil";
import { Anchor } from "../parts/Anchor";
import { CameraRig } from "../parts/CameraRig";
import { Field, createClock, type Place } from "../parts/Field";
import { usePostFXRefs } from "../parts/PostFX";
import { plate, roundedRect } from "../parts/shapes";
import { brushedMetal, disposeMaps } from "../parts/textures";
import { defaultResolveAsset, type SceneProps } from "../types";
import {
  ARRIVALS,
  BASE,
  EDGES,
  HOP,
  NETWORK_BOUNDS,
  NETWORK_LOOP,
  NETWORK_Y,
  NODES,
  PULSES,
  flash,
  since,
} from "./network";
import { Stage, type StageTube } from "./Stage";

/**
 * Red — the profile's hero: a neural network built as a desk instrument.
 *
 * Four steel rails on a brushed base plate carry the layers as glass beads;
 * thin filaments join them. Three forward passes per loop run left to right:
 * cyan pulses travel the filaments, each bead flares as it is reached, and
 * the output that answers lights up orange and throws its light on the base.
 *
 * Declarative: the beads, filaments and pulses are drawn from the loop's
 * clock (data in ./network.ts), which the timeline owns.
 */

const FOV = 26;
const TARGET: [number, number, number] = [0, NETWORK_Y - 0.08, 0];
const FOCUS: [number, number, number] = [0.25, NETWORK_Y, 0.05];
const QUARTER = -Math.PI / 2;

// No tubes in shot: the name sits to the left of the network, and a bar of
// light there would fight it. The beads and pulses are the lights in frame.
const TUBES: readonly StageTube[] = [];

const RADIUS = { io: 0.1, hidden: 0.074 };
const CORE = 0.42;

export type RedProps = SceneProps<PerfilThree> & { set?: PerfilSet };

/** How lit a bead is at `time`: its last flash, fading. Reads module data only. */
const activation = (node: number, time: number) => {
  const hold =
    NODES[node].layer === 3 ? 0.95 : NODES[node].layer === 0 ? 0.55 : 0.32;
  let level = 0;
  for (const at of ARRIVALS[node])
    level = Math.max(level, flash(since(time, at), hold));
  return level;
};

const UP = new Vector3(0, 1, 0);
const direction = new Vector3();
const turn = new Quaternion();

export const Red = memo(function Red({
  palette,
  look,
  refs,
  onReady,
  placement,
  fill,
  quality = "high",
  anchors,
  resolveAsset = defaultResolveAsset,
  set = PERFIL_THEMES.dark,
}: RedProps) {
  const cameraOrbit = useRef<Group>(null);
  const cameraDolly = useRef<Group>(null);
  const outputLights = useRef<(PointLight | null)[]>([]);
  const fx = usePostFXRefs();
  const clock = useMemo(() => createClock(0), []);

  const metal = useMemo(() => brushedMetal(5), []);
  useEffect(() => () => disposeMaps(metal), [metal]);
  const baseGeometry = useMemo(
    () => plate(roundedRect(BASE.width, BASE.depth, 0.08), BASE.height, 0.012),
    [],
  );
  useEffect(() => () => baseGeometry.dispose(), [baseGeometry]);

  const cool = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const warm = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );

  // Where things are, once.
  const points = useMemo(
    () => NODES.map((n) => new Vector3(n.x, n.y, n.z)),
    [],
  );
  const pulsesOf = useMemo(
    () => EDGES.map((_, e) => PULSES.filter((p) => p.edge === e)),
    [],
  );
  const rails = useMemo(
    () =>
      [0, 1, 2, 3].map((layer) => {
        const column = NODES.filter((n) => n.layer === layer);
        const top = Math.max(...column.map((n) => n.y)) + 0.2;
        return { x: column[0].x, top };
      }),
    [],
  );

  // --- Drawn from the clock -----------------------------------------------
  const placeCore = useMemo<Place>(
    () => (index, time, object, color) => {
      const node = NODES[index];
      object.position.copy(points[index]);
      const radius =
        node.layer === 0 || node.layer === 3 ? RADIUS.io : RADIUS.hidden;
      const level = activation(index, time);
      object.scale.setScalar(radius * CORE * (1 + 0.25 * level));
      color
        .copy(node.layer === 3 ? warm : cool)
        .multiplyScalar(
          node.layer === 1 || node.layer === 2
            ? 0.55 + 2.6 * level
            : 0.9 + 4.2 * level,
        );
    },
    [points, cool, warm],
  );

  const placeEdge = useMemo<Place>(
    () => (index, time, object, color) => {
      const edge = EDGES[index];
      const a = points[edge.from];
      const b = points[edge.to];
      direction.subVectors(b, a);
      const length = direction.length();
      object.position.addVectors(a, b).multiplyScalar(0.5);
      object.quaternion.copy(
        turn.setFromUnitVectors(UP, direction.normalize()),
      );
      let trace = 0;
      for (const pulse of pulsesOf[index]) {
        const dt = since(time, pulse.start);
        trace = Math.max(
          trace,
          dt < HOP ? (dt / HOP) * 0.9 : 0.9 * Math.exp(-(dt - HOP) / 0.75),
        );
      }
      object.scale.set(
        0.0042 * (1 + trace * 0.6),
        length,
        0.0042 * (1 + trace * 0.6),
      );
      color
        .copy(edge.layer === 2 ? warm : cool)
        .multiplyScalar(0.09 + 2.6 * trace);
    },
    [points, pulsesOf, cool, warm],
  );

  const placePulse = useMemo<Place>(
    () => (index, time, object, color) => {
      const pulse = PULSES[index];
      const dt = since(time, pulse.start);
      if (dt >= HOP) {
        object.scale.setScalar(0);
        return;
      }
      const edge = EDGES[pulse.edge];
      const a = points[edge.from];
      const b = points[edge.to];
      const p = 0.5 - 0.5 * Math.cos((dt / HOP) * Math.PI);
      object.position.lerpVectors(a, b, p);
      direction.subVectors(b, a).normalize();
      object.quaternion.copy(turn.setFromUnitVectors(UP, direction));
      object.scale.set(0.016, 0.05, 0.016);
      color.copy(pulse.warm ? warm : cool).multiplyScalar(3.6);
    },
    [points, cool, warm],
  );

  // The outputs light the base and the floor when they answer.
  const outputs = useMemo(
    () => NODES.map((n, i) => ({ n, i })).filter(({ n }) => n.layer === 3),
    [],
  );
  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        outputs.forEach(({ i }, k) => {
          const light = outputLights.current[k];
          if (light) light.intensity = 0.15 + 2.4 * activation(i, time);
        });
      }),
    [clock, outputs],
  );

  useLayoutEffect(() => {
    if (!cameraOrbit.current || !cameraDolly.current) return;
    refs.current = {
      cameraOrbit: cameraOrbit.current,
      cameraDolly: cameraDolly.current,
      bloom: fx.bloom.current,
      dof: fx.dof.current,
      grain: fx.grain.current,
      clock,
    };
    onReady?.();
    return () => {
      refs.current = null;
    };
  }, [refs, onReady, fx, clock, quality, look, palette]);

  return (
    <Stage
      palette={palette}
      set={set}
      look={look}
      quality={quality}
      fx={fx}
      clock={clock}
      focus={FOCUS}
      aim={[0, NETWORK_Y, 0]}
      tubes={TUBES}
      shadow={[BASE.width * 1.25, BASE.depth * 2.2]}
      air={[3.6, 2.8, 2.4]}
      loop={NETWORK_LOOP}
      resolveAsset={resolveAsset}
    >
      <CameraRig
        orbit={cameraOrbit}
        dolly={cameraDolly}
        fov={FOV}
        bounds={NETWORK_BOUNDS}
        target={TARGET}
        angle={[-0.07, 0.42]}
        placement={placement}
        fill={fill}
        order="YXZ"
        far={90}
      />

      {/* Base plate: brushed dark steel with an eased edge. */}
      <mesh
        geometry={baseGeometry}
        rotation-x={QUARTER}
        position-y={0.012}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color="#1b222c"
          metalness={0.85}
          roughness={0.42}
          roughnessMap={metal.roughnessMap}
          normalMap={metal.normalMap}
        />
      </mesh>
      {/* An inlaid cyan line along the front edge: the instrument is on. */}
      <mesh position={[0, BASE.height + 0.002, BASE.depth / 2 - 0.07]}>
        <boxGeometry args={[BASE.width - 0.5, 0.004, 0.01]} />
        <meshBasicMaterial
          color={cool.clone().multiplyScalar(1.15)}
          toneMapped={false}
        />
      </mesh>

      {/* Rails */}
      {rails.map((rail, i) => (
        <group key={i} position={[rail.x, 0, 0]}>
          <mesh
            position-y={BASE.height + (rail.top - BASE.height) / 2}
            castShadow
          >
            <cylinderGeometry
              args={[0.011, 0.011, rail.top - BASE.height, 16]}
            />
            <meshStandardMaterial
              color="#5b6674"
              metalness={1}
              roughness={0.28}
            />
          </mesh>
          <mesh position-y={BASE.height + 0.02}>
            <cylinderGeometry args={[0.045, 0.06, 0.04, 24]} />
            <meshStandardMaterial
              color="#2a323d"
              metalness={0.9}
              roughness={0.35}
            />
          </mesh>
          <mesh position-y={rail.top + 0.012}>
            <sphereGeometry args={[0.018, 16, 12]} />
            <meshStandardMaterial
              color="#8d98a6"
              metalness={1}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}

      {/* Glass beads */}
      {NODES.map((node, i) => {
        const radius =
          node.layer === 0 || node.layer === 3 ? RADIUS.io : RADIUS.hidden;
        return (
          <group key={i} position={[node.x, node.y, node.z]}>
            <mesh>
              <sphereGeometry args={[radius, 32, 24]} />
              <meshPhysicalMaterial
                color="#1a2430"
                metalness={0.2}
                roughness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.04}
                transparent
                opacity={0.62}
                envMapIntensity={2.2}
                depthWrite={false}
              />
            </mesh>
            {/* The collar that holds the bead on its rail. */}
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[radius * 0.72, 0.006, 10, 40]} />
              <meshStandardMaterial
                color="#7b8796"
                metalness={1}
                roughness={0.25}
              />
            </mesh>
          </group>
        );
      })}

      <Field count={NODES.length} clock={clock} place={placeCore} colored>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={EDGES.length} clock={clock} place={placeEdge} colored>
        <cylinderGeometry args={[1, 1, 1, 6, 1, true]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
      <Field count={PULSES.length} clock={clock} place={placePulse} colored>
        <sphereGeometry args={[1, 12, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      {outputs.map(({ n }, k) => (
        <pointLight
          key={k}
          ref={(light) => {
            outputLights.current[k] = light;
          }}
          position={[n.x + 0.05, n.y, n.z + 0.12]}
          color={palette.secondary}
          intensity={0.15}
          distance={2.4}
          decay={2}
        />
      ))}

      {NODES.map((node, i) =>
        node.layer === 0 || node.layer === 3 ? (
          <Anchor
            key={i}
            name={`node-${i}`}
            container={anchors}
            position={[node.x, node.y, node.z]}
          />
        ) : null,
      )}
    </Stage>
  );
});
