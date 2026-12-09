"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect, type RefObject } from "react";
import { Vector3, type PerspectiveCamera } from "three";
import { takeOf, type Shot, type ShotCameraHandle, type Take } from "../../timelines/shared";
import type { PostFXRefs } from "./PostFX";

const seen = new Vector3();

type Props = {
  /** Filled with the handle the timeline films with (`cameraMove` in shared.ts). */
  handle: RefObject<ShotCameraHandle | null>;
  /** The shot the scene rests on: its last one. */
  rest: Shot;
  /** The lens: its focus point and its blur follow every shot. */
  fx: PostFXRefs;
  /** Blur of the look (`look.post.dof.bokehScale`): a shot's aperture multiplies it. */
  bokehScale: number;
  near?: number;
  far?: number;
};

/**
 * The camera of a scene filmed shot by shot: it stands where a shot says,
 * looks at its target and focuses its lens on the shot's focus point. Use it
 * instead of <CameraRig> when the camera travels through the scene (a street,
 * a room) rather than around one object.
 *
 * Like <CameraRig> it is R3F's own default camera, never a second one. It
 * does not move by itself: the timeline does, with `cameraMove`.
 */
export function ShotCamera({ handle, rest, fx, bokehScale, near = 0.1, far = 200 }: Props) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;

  useLayoutEffect(() => {
    camera.near = near;
    camera.far = far;

    const take = (to: Take) => {
      camera.position.set(to.px, to.py, to.pz);
      camera.up.set(0, 1, 0);
      camera.lookAt(to.tx, to.ty, to.tz);
      if (camera.fov !== to.fov) {
        camera.fov = to.fov;
        camera.updateProjectionMatrix();
      }
      const lens = fx.dof.current;
      if (lens) {
        lens.target?.set(to.fx, to.fy, to.fz);
        lens.bokehScale = bokehScale * to.aperture;
        // A tilt-shift lens keeps its sharp band on what the shot focuses on.
        if (lens.tilt) {
          camera.updateMatrixWorld();
          seen.set(to.fx, to.fy, to.fz).project(camera);
          lens.tilt.focus = Math.min(1, Math.max(-1, seen.y));
        }
      }
    };

    camera.fov = rest.fov;
    camera.updateProjectionMatrix();
    take(takeOf(rest));
    handle.current = { take };
    return () => {
      handle.current = null;
    };
  }, [camera, handle, rest, fx, bokehScale, near, far]);

  return null;
}
