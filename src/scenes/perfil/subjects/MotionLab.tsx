"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { Color, type Group, type MeshBasicMaterial } from "three";
import { useCanvasImage, useCanvasTexture } from "../../parts/canvasTexture";
import { plate, roundedRect } from "../../parts/shapes";
import { Anchor } from "../../parts/Anchor";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Motion lab — the six formats of Motion Forge as a wall of screens.
 *
 * Six thin monitors stand in two rows on a steel bar, the wall turned away
 * from the camera so it recedes. Each shows its format's poster. Every 1.5 s
 * the next one slides forward and lights its frame (the card's list of
 * formats follows the same beat), and the camera drifts along the wall.
 */

const LOOP = 9;
const BEAT = LOOP / 6;
const FORMATS = [
  "revelado",
  "producto",
  "datos",
  "explotada",
  "boceto",
  "maqueta",
];
const SCREEN = { w: 1.6, h: 0.9, gap: 0.14 };

const spot = (index: number) => {
  const col = index % 3;
  const row = Math.floor(index / 3);
  return {
    x: (col - 1) * (SCREEN.w + SCREEN.gap),
    y: 1.0 + (1 - row) * (SCREEN.h + SCREEN.gap),
  };
};

const Screen = memo(function Screen({
  id,
  index,
  resolveAsset,
  frame,
  register,
  anchors,
}: {
  id: string;
  index: number;
  resolveAsset: (path: string) => string;
  frame: Color;
  register: (
    index: number,
    group: Group | null,
    glow: MeshBasicMaterial | null,
  ) => void;
  anchors: SubjectProps["anchors"];
}) {
  const image = useCanvasImage(resolveAsset(`formatos/${id}.jpg`));
  const picture = useCanvasTexture(
    640,
    360,
    (context, width, height) => {
      context.fillStyle = "#000";
      context.fillRect(0, 0, width, height);
      if (image) context.drawImage(image, 0, 0, width, height);
    },
    [image],
  );
  const body = useMemo(
    () =>
      plate(roundedRect(SCREEN.w + 0.06, SCREEN.h + 0.06, 0.035), 0.035, 0.008),
    [],
  );
  useLayoutEffect(() => () => body.dispose(), [body]);
  const group = useRef<Group>(null);
  const glow = useRef<MeshBasicMaterial>(null);
  useLayoutEffect(() => {
    register(index, group.current, glow.current);
    return () => register(index, null, null);
  }, [index, register]);
  const { x, y } = spot(index);

  return (
    <group ref={group} position={[x, y, 0]}>
      <mesh geometry={body} position={[0, 0, -0.04]} castShadow>
        <meshStandardMaterial
          color="#12171e"
          metalness={0.85}
          roughness={0.35}
        />
      </mesh>
      {/* The lit frame of the active screen */}
      <mesh position={[0, 0, -0.045]}>
        <planeGeometry args={[SCREEN.w + 0.12, SCREEN.h + 0.12]} />
        <meshBasicMaterial ref={glow} color={frame} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.0]}>
        <planeGeometry args={[SCREEN.w, SCREEN.h]} />
        <meshBasicMaterial map={picture} toneMapped={false} />
      </mesh>
      <Anchor
        name={`f-${index}`}
        container={anchors}
        position={[-SCREEN.w / 2 + 0.06, -SCREEN.h / 2 - 0.02, 0]}
      />
    </group>
  );
});

const MotionLab = memo(function MotionLab({
  palette,
  set,
  clock,
  anchors,
  resolveAsset,
}: SubjectProps) {
  const accent = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const slots = useRef<
    { group: Group | null; glow: MeshBasicMaterial | null }[]
  >([]);
  const register = useMemo(
    () =>
      (index: number, group: Group | null, glow: MeshBasicMaterial | null) => {
        slots.current[index] = { group, glow };
      },
    [],
  );

  // Which screen is up: one per beat. Each one slides forward and its frame
  // lights; the change is eased so nothing jumps, and beat 6 is beat 0.
  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        slots.current.forEach((slot, index) => {
          if (!slot?.group || !slot.glow) return;
          const centre = index * BEAT + BEAT / 2;
          let d = Math.abs(time - centre);
          d = Math.min(d, LOOP - d);
          const on = Math.max(
            0,
            1 - Math.max(0, d - BEAT * 0.35) / (BEAT * 0.3),
          );
          const e = on * on * (3 - 2 * on);
          slot.group.position.z = 0.22 * e;
          slot.glow.color.copy(accent).multiplyScalar(0.03 + 2.2 * e);
        });
      }),
    [clock, accent],
  );

  return (
    <group rotation-y={-0.42} position={[0.3, 0, 0]}>
      {/* The bar the wall stands on */}
      <mesh position={[0, 0.03, -0.1]} castShadow receiveShadow>
        <boxGeometry args={[3 * (SCREEN.w + SCREEN.gap) + 0.2, 0.06, 0.32]} />
        <meshStandardMaterial
          color="#1b222c"
          metalness={0.85}
          roughness={0.4}
        />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[side * (SCREEN.w + SCREEN.gap) * 0.5, 0.9, -0.1]}
          castShadow
        >
          <cylinderGeometry args={[0.014, 0.014, 1.8, 12]} />
          <meshStandardMaterial
            color="#5b6674"
            metalness={1}
            roughness={0.28}
          />
        </mesh>
      ))}
      {FORMATS.map((id, index) => (
        <Screen
          key={id}
          id={id}
          index={index}
          resolveAsset={resolveAsset}
          frame={accent}
          register={register}
          anchors={anchors}
        />
      ))}
    </group>
  );
});

export const motionLab: CardSubject = {
  loop: LOOP,
  size: [1200, 470],
  colors: { colorPrincipal: "#FF5FA2", colorSecundario: "#8C6BFF" },
  lightColors: { colorPrincipal: "#D63384", colorSecundario: "#6F4FE0" },
  camera: {
    fov: 24,
    bounds: [2.9, 1.15],
    target: [0.2, 1.45, 0],
    angle: [-0.1, -0.2],
    placement: [0.42, 0.02],
    fill: [0.52, 0.8],
  },
  focus: [0, 1.4, 0.3],
  aim: [0, 1.4, 0],
  tubes: [],
  shadow: [5.4, 0.8],
  halo: { color: "principal", glow: 0.08, size: [8, 3.5], offset: [0.4, 0.3] },
  air: [3.5, 2.5, 1.5],
  motes: 20,
  bokeh: 1.4,
  motion: { sway: 0.06, tilt: 0.01, push: 0.25 },
  labels: [],
  Subject: MotionLab,
};
