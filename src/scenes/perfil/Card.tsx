"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import type { Group } from "three";
import type { PerfilSet } from "../../perfil/look";
import type { PerfilThree } from "../../timelines/perfil";
import { CameraRig } from "../parts/CameraRig";
import { createClock } from "../parts/Field";
import { usePostFXRefs } from "../parts/PostFX";
import { defaultResolveAsset, type SceneProps } from "../types";
import { Stage } from "./Stage";
import type { CardSubject } from "./subject";

/**
 * Card — the 3D of one project card: the subject on the shared stage, with a
 * locked-off camera (a still camera keeps the animated WebP light).
 */
export type CardProps = SceneProps<
  PerfilThree,
  { subject: CardSubject; set: PerfilSet }
>;

export const Card = memo(function Card({
  palette,
  look,
  refs,
  onReady,
  quality = "high",
  anchors,
  params,
  resolveAsset = defaultResolveAsset,
}: CardProps) {
  const { subject, set } = params;
  const cameraOrbit = useRef<Group>(null);
  const cameraDolly = useRef<Group>(null);
  const fx = usePostFXRefs();
  const clock = useMemo(() => createClock(0), []);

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
  }, [refs, onReady, fx, clock, quality, look, palette, subject, set]);

  const { Subject, camera } = subject;
  return (
    <Stage
      palette={palette}
      set={set}
      look={look}
      quality={quality}
      fx={fx}
      clock={clock}
      focus={subject.focus}
      aim={subject.aim}
      tubes={subject.tubes}
      shadow={subject.shadow}
      shadowAt={subject.shadowAt}
      halo={subject.halo}
      air={subject.air}
      motes={subject.motes}
      loop={subject.loop}
      resolveAsset={resolveAsset}
    >
      <CameraRig
        orbit={cameraOrbit}
        dolly={cameraDolly}
        fov={camera.fov}
        bounds={camera.bounds}
        target={camera.target}
        angle={camera.angle}
        placement={camera.placement}
        fill={camera.fill}
        order="YXZ"
        far={90}
      />
      <Subject
        palette={palette}
        set={set}
        clock={clock}
        anchors={anchors}
        loop={subject.loop}
        resolveAsset={resolveAsset}
      />
    </Stage>
  );
});
