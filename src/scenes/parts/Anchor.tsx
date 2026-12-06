"use client";

import { useThree } from "@react-three/fiber";
import { memo, useLayoutEffect, useRef, type RefObject } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  MeshBasicMaterial,
  Object3D,
  Vector3,
  type Mesh,
} from "three";

/**
 * Anchor — keeps a DOM element on top of a point of the 3D scene: the label of
 * a tower, the name of a part. The text stays DOM (sharp, selectable); only
 * its position comes from the scene.
 *
 *   scene:    <Anchor name="top-2" container={anchors} position={[0, 2.1, 0]} />
 *   overlay:  <div data-mf-anchor="top-2" style={{ position: "absolute", left: 0, top: 0 }}>…</div>
 *
 * The element is moved with a `translate3d` to the pixel the point is drawn
 * at, so put what should be animated (opacity, a small slide) on a CHILD of
 * it: the timeline owns that child, this component owns the wrapper.
 *
 * No useFrame and no animation here: the position is worked out while the
 * frame is being drawn (three.js calls `onBeforeRender` with the very camera
 * it draws with), so it depends on the state of the scene at that instant
 * alone. A point that moves because the timeline moves its parent is followed
 * for free.
 */

// One triangle with no area: it reaches the renderer (so `onBeforeRender`
// runs) and never touches a pixel, whatever material a pass forces on it.
const POINT = new BufferGeometry();
POINT.setAttribute("position", new Float32BufferAttribute(9, 3));
const UNSEEN = new MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });

const idle = Object3D.prototype.onBeforeRender;

type Props = {
  /** Matches `data-mf-anchor="<name>"` on the element to move. */
  name: string;
  /** The DOM layer the element lives in. Without it the anchor does nothing. */
  container: RefObject<HTMLElement | null> | undefined;
  position?: [number, number, number];
};

export const Anchor = memo(function Anchor({ name, container, position }: Props) {
  const mesh = useRef<Mesh>(null);
  const size = useThree((state) => state.size);
  const mainCamera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    const object = mesh.current;
    if (!object || !container) return;

    const point = new Vector3();
    let element: HTMLElement | null = null;
    let last = "";

    object.onBeforeRender = (_renderer, _scene, camera) => {
      // Only the picture the viewer sees counts (not a shadow or probe pass).
      if (camera !== mainCamera) return;
      if (!element || !element.isConnected) {
        element =
          container.current?.querySelector<HTMLElement>(`[data-mf-anchor="${name}"]`) ?? null;
        last = "";
      }
      if (!element) return;

      point.setFromMatrixPosition(object.matrixWorld).project(camera);
      const x = (point.x * 0.5 + 0.5) * size.width;
      const y = (0.5 - point.y * 0.5) * size.height;
      const transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      if (transform !== last) {
        element.style.transform = transform;
        last = transform;
      }
    };

    return () => {
      object.onBeforeRender = idle;
    };
  }, [container, name, size, mainCamera]);

  return (
    <mesh
      ref={mesh}
      position={position}
      geometry={POINT}
      material={UNSEEN}
      frustumCulled={false}
      dispose={null}
    />
  );
});
