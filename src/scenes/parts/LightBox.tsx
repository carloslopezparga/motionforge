"use client";

import { createPortal, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HalfFloatType, Scene, WebGLCubeRenderTarget, type CubeCamera } from "three";

type Props = {
  /** The light panels, and a `<color attach="background" />` for the walls. */
  children: ReactNode;
  intensity: number;
  resolution?: number;
};

/**
 * Image-based light made of panels: they are photographed once, all around,
 * and that picture is what the metals of the scene reflect.
 *
 * It is what drei's `<Environment>` does with panels inside. That component
 * also brings the readers of every kind of HDRI file, 105 kB that a page
 * downloads and never runs. The look that names a file still uses it: Hdri.tsx.
 */
export function LightBox({ children, intensity, resolution = 256 }: Props) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useRef<CubeCamera>(null);
  const [room] = useState(() => new Scene());
  const picture = useMemo(
    () => new WebGLCubeRenderTarget(resolution, { type: HalfFloatType }),
    [resolution],
  );
  useEffect(() => () => picture.dispose(), [picture]);

  useLayoutEffect(() => {
    const { autoClear } = gl;
    gl.autoClear = true;
    camera.current?.update(gl, room);
    gl.autoClear = autoClear;

    const { environment, environmentIntensity } = scene;
    Object.assign(scene, { environment: picture.texture, environmentIntensity: intensity });
    return () => {
      Object.assign(scene, { environment, environmentIntensity });
    };
  }, [children, gl, intensity, picture, room, scene]);

  return createPortal(
    <>
      {children}
      <cubeCamera ref={camera} args={[0.1, 1000, picture]} />
    </>,
    room,
  );
}
