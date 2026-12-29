"use client";

import { Lightformer } from "@react-three/drei";
import { Canvas, useThree } from "@react-three/fiber";
import { memo, Suspense, useCallback, useLayoutEffect, useMemo, type RefObject } from "react";
import { NeutralToneMapping, PerspectiveCamera, Vector3 } from "three";
import { Anchor } from "../scenes/parts/Anchor";
import { LightBox } from "../scenes/parts/LightBox";
import { SunLight } from "../scenes/parts/lights";
import { Machine, type MachineClock, type Skin } from "./Machine";
import type { Shot } from "./timeline";
import type { BakedHead, Follow, MachineMeta } from "./types";

/**
 * The WebGL half of the workshop: one machine, its light and its camera. It is
 * loaded on its own (next/dynamic), so the page can be read before three.js
 * arrives.
 *
 * It only draws when something changes: a stopped machine costs nothing.
 */

const FOV = 26;
const RAD = Math.PI / 180;

export type StageApi = {
  /** Places the camera and asks for a frame. */
  look: (shot: Shot) => void;
};

type Props = {
  machine: MachineMeta;
  head: BakedHead;
  /** Most device pixels per CSS pixel: the page lowers it if the device cannot keep up. */
  sharpness: number;
  skin: Skin;
  /** What to keep the labels `data-mf-anchor="follow-<n>"` on. */
  follow: readonly Follow[];
  clock: RefObject<MachineClock | null>;
  api: RefObject<StageApi | null>;
  /** The layer with the numbered buttons that float over the parts. */
  labels: RefObject<HTMLElement | null>;
  onReady: () => void;
};

const eye = new Vector3();
const aim = new Vector3();
const right = new Vector3();
const up = new Vector3();
const forward = new Vector3();
const corner = new Vector3();

/**
 * How far the camera has to be for the whole machine to fit, from any side and
 * in any shape of window: the furthest any corner of its box asks for.
 */
const fitDistance = (camera: PerspectiveCamera, head: BakedHead, height: number) => {
  const [x0, y0, x1, y1] = head.base;
  const tanV = Math.tan((camera.fov * RAD) / 2);
  const tanH = tanV * camera.aspect;
  const middle: [number, number, number] = [(x0 + x1) / 2, height / 2 - 0.15, -(y0 + y1) / 2];
  let distance = 0;
  for (const x of [x0 - 0.15, x1 + 0.15]) {
    for (const y of [-0.3, height]) {
      for (const z of [-y0 + 0.15, -y1 - 0.15]) {
        corner.set(x - middle[0], y - middle[1], z - middle[2]);
        const depth = corner.dot(forward);
        distance = Math.max(
          distance,
          Math.abs(corner.dot(right)) / tanH - depth,
          Math.abs(corner.dot(up)) / tanV - depth,
        );
      }
    }
  }
  return distance * 1.04;
};

/** Hands the page a way to place the camera; the page's timelines do the rest. */
function CameraMan({ head, height, api }: { head: BakedHead; height: number; api: Props["api"] }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    let last: Shot | null = null;
    const look = (shot: Shot) => {
      last = shot;
      const azimuth = shot.azimuth * RAD;
      const elevation = shot.elevation * RAD;
      // From Blender's axes (z up) to three's (y up).
      eye.set(
        Math.sin(azimuth) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(azimuth) * Math.cos(elevation),
      );
      forward.copy(eye).negate();
      right.set(Math.cos(azimuth), 0, -Math.sin(azimuth));
      up.crossVectors(right, forward).normalize();
      const distance = fitDistance(camera, head, height) / shot.zoom;
      aim.set(shot.x, shot.z, -shot.y);
      camera.position.copy(aim).addScaledVector(eye, distance);
      camera.lookAt(aim);
      camera.updateMatrixWorld();
      invalidate();
    };
    const previous = api.current;
    api.current = { look };
    // The window changed its shape: frame the same thing again.
    if (previous && last) look(last);
    return () => {
      api.current = null;
    };
  }, [api, head, camera, height, invalidate, size]);

  return null;
}

/** The light of the photo studio: a warm window, a cool edge behind and a quiet fill. */
const StudioLight = memo(function StudioLight() {
  return (
    <>
      <LightBox intensity={0.78}>
        <color attach="background" args={["#66717f"]} />
        <Lightformer form="rect" color="#fff1e2" intensity={4.4} position={[-6, 8.5, 6]} scale={[8, 8]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#bfe4ff" intensity={4.2} position={[7, 5.5, -7.5]} scale={[7, 5]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#e9ddd6" intensity={1.5} position={[-9, 3, -6]} scale={[5, 5]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#ffffff" intensity={1.1} position={[0, 10, 0]} scale={[14, 6]} target={[0, 0, 0]} />
        <Lightformer form="rect" color="#dfe9f5" intensity={1.3} position={[0, 3, 11]} scale={[16, 3]} target={[0, 0, 0]} />
      </LightBox>
      <SunLight
        position={[-6.4, 10.2, 6.4]}
        target={[0, 0.4, 0]}
        color="#fff0df"
        intensity={1.9}
        shadowArea={7.6}
        shadowRadius={5}
      />
      <SunLight position={[7, 6, -8]} color="#bfe0ff" intensity={0.9} />
    </>
  );
});

function Workbench({ machine, head, skin, follow, clock, api, labels, onReady }: Omit<Props, "sharpness">) {
  const invalidate = useThree((state) => state.invalidate);
  const onMove = useCallback(() => invalidate(), [invalidate]);
  const anchors = useMemo(
    () =>
      machine.parts.map(({ id, at: [x, y, z] }) => ({
        id,
        position: [x, z, -y] as [number, number, number],
      })),
    [machine],
  );
  return (
    <>
      <CameraMan head={head} height={machine.height} api={api} />
      <StudioLight />
      <Suspense fallback={null}>
        <Machine
          id={machine.id}
          skin={skin}
          follow={follow}
          labels={labels}
          clock={clock}
          onMove={onMove}
          onReady={onReady}
        />
        {anchors.map(({ id, position }) => (
          <Anchor key={id} name={id} container={labels} position={position} />
        ))}
        {follow.map((target, i) =>
          typeof target === "string" ? null : (
            <Anchor
              key={target.join()}
              name={`follow-${i}`}
              container={labels}
              position={[target[0], target[2], -target[1]]}
            />
          ),
        )}
      </Suspense>
    </>
  );
}

export default function Stage({ sharpness, ...props }: Props) {
  return (
    <Canvas
      frameloop="demand"
      shadows="percentage"
      dpr={[1, sharpness]}
      camera={{ fov: FOV, near: 0.5, far: 200, position: [0, 6, 24] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.toneMapping = NeutralToneMapping;
        gl.toneMappingExposure = 1;
      }}
    >
      <Workbench {...props} />
    </Canvas>
  );
}
