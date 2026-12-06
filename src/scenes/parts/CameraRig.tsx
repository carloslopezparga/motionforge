"use client";

import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, type RefObject } from "react";
import type { Group, PerspectiveCamera } from "three";

type Props = {
  /** The timeline rotates this group to orbit the camera around `target`. */
  orbit: RefObject<Group | null>;
  /** The timeline moves this group's z to dolly in and out (0 = framed shot). */
  dolly: RefObject<Group | null>;
  fov: number;
  /**
   * What must stay in frame, centred on `target`: the radius of a sphere, or
   * [half width, half height] for a subject that is clearly wider or taller.
   */
  bounds: number | [number, number];
  /** Point the camera looks at and orbits around. */
  target?: [number, number, number];
  /**
   * Resting angle of the camera: [elevation, azimuth] in radians. A negative
   * elevation looks down on the subject. The timeline's orbit is added on top.
   */
  angle?: [number, number];
  /**
   * Where the subject sits on screen, in view units: [-1, 1] is the left/right
   * edge, [-1, 1] the bottom/top edge. Implemented as a lens shift, so there
   * is no perspective distortion and the camera can still orbit the subject.
   */
  placement?: [number, number];
  /** Fraction of the view width / height the subject may fill. */
  fill?: [number, number];
  /** Euler order of the orbit group. "YXZ" keeps the horizon level. */
  order?: "XYZ" | "YXZ";
  near?: number;
  far?: number;
};

const CENTRE: [number, number, number] = [0, 0, 0];
const LEVEL: [number, number] = [0, 0];
const DEFAULT_FILL: [number, number] = [0.76, 0.5];

/**
 * Distance at which `bounds` (a sphere's radius, or [half width, half height])
 * fills `fill` of the view. Scenes that publish it let their timeline dolly by
 * a fraction of it, so a close-up is the same close-up in a reel and in 16:9.
 */
export const framedDistance = (
  fov: number,
  bounds: number | [number, number],
  fill: [number, number],
  aspect: number,
): number => {
  const [halfWidth, halfHeight] = typeof bounds === "number" ? [bounds, bounds] : bounds;
  const tanHalfFov = Math.tan(((fov * Math.PI) / 180) / 2);
  const visibleHeight = Math.max(
    (2 * halfHeight) / fill[1],
    (2 * halfWidth) / fill[0] / aspect,
  );
  return visibleHeight / (2 * tanHalfFov);
};

/**
 * The camera of every scene: R3F's own default camera, re-parented under two
 * groups the timeline animates. A second camera with `makeDefault` would swap
 * in AFTER the first commit and rebuild every effect, which leaves the
 * timeline holding stale objects — never do that.
 *
 * It frames the subject for any aspect ratio: limited by height on wide
 * screens and by width on tall ones (reels, phones).
 */
export function CameraRig({
  orbit,
  dolly,
  fov,
  bounds,
  target = CENTRE,
  angle = LEVEL,
  placement = LEVEL,
  fill = DEFAULT_FILL,
  order = "YXZ",
  near = 0.1,
  far = 80,
}: Props) {
  const size = useThree((state) => state.size);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  const aspect = size.width / Math.max(1, size.height);

  const distance = useMemo(
    () => framedDistance(fov, bounds, fill, aspect),
    [aspect, bounds, fill, fov],
  );

  const [placeX, placeY] = placement;

  // Aspect ratio + lens shift.
  useLayoutEffect(() => {
    const { width, height } = size;
    camera.aspect = width / Math.max(1, height);
    camera.setViewOffset(
      width,
      height,
      (-placeX * width) / 2,
      (placeY * height) / 2,
      width,
      height,
    );
    camera.updateProjectionMatrix();
    return () => {
      camera.clearViewOffset();
    };
  }, [camera, size, placeX, placeY]);

  return (
    <group position={target} rotation={[angle[0], angle[1], 0, "YXZ"]}>
      <group ref={orbit} rotation-order={order}>
        <group ref={dolly}>
          <primitive
            object={camera}
            fov={fov}
            near={near}
            far={far}
            position={[0, 0, distance]}
            rotation={[0, 0, 0]}
          />
        </group>
      </group>
    </group>
  );
}
