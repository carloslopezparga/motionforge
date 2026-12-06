"use client";

import { useThree } from "@react-three/fiber";
import { memo, useEffect, useMemo, type ReactNode } from "react";
import { Color, PlaneGeometry, UniformsLib, UniformsUtils, type ShaderMaterial } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

/**
 * How the mirror is painted: the reflection times `color`, fading into the
 * scene's fog with distance like everything else.
 */
const MirrorShader = {
  name: "MirrorShader",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    ...UniformsUtils.clone(UniformsLib.fog),
  },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vMirrorUv;
    #include <common>
    #include <fog_pars_vertex>
    void main() {
      vMirrorUv = textureMatrix * vec4(position, 1.0);
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 color;
    uniform sampler2D tDiffuse;
    varying vec4 vMirrorUv;
    #include <common>
    #include <fog_pars_fragment>
    void main() {
      vec4 reflection = texture2DProj(tDiffuse, vMirrorUv);
      gl_FragColor = vec4(reflection.rgb * color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }
  `,
};

type Props = {
  /** Side of the floor, in world units. */
  size: number;
  y?: number;
  /**
   * How bright the reflection is, 0–1. A dark, slightly dimmed mirror reads as
   * water or polished stone; 1 is a looking glass.
   */
  strength?: number;
  /**
   * Size of the reflection as a fraction of the frame. It is seen through
   * puddles and at grazing angles, so 0.5–0.7 is plenty.
   */
  resolution?: number;
  /**
   * What lies ON the mirror: a transparent or alpha-masked surface (asphalt
   * with puddles for holes, a glaze). It is drawn a hair above the mirror.
   */
  children?: ReactNode;
};

const QUARTER = -Math.PI / 2;

/**
 * A floor that mirrors the scene for real: every light, every lit window and
 * every neon appears twice. Lay a surface with holes over it (`children`) and
 * the holes are puddles.
 *
 * It uses three.js' own Reflector, which draws the scene a second time from
 * under the floor right before the floor itself is drawn. That happens inside
 * the same draw, with the camera and the state of that very instant, so it
 * needs no useFrame and it is correct in every sub-frame of the motion blur.
 */
export const MirrorFloor = memo(function MirrorFloor({
  size,
  y = 0,
  strength = 0.6,
  resolution = 0.6,
  children,
}: Props) {
  const frame = useThree((state) => state.size);
  const pixelRatio = useThree((state) => state.viewport.dpr);

  const width = Math.max(64, Math.round(frame.width * pixelRatio * resolution));
  const height = Math.max(64, Math.round(frame.height * pixelRatio * resolution));

  const mirror = useMemo(() => {
    const reflector = new Reflector(new PlaneGeometry(size, size), {
      textureWidth: width,
      textureHeight: height,
      clipBias: 0.003,
      multisample: 4,
      shader: MirrorShader,
      color: new Color().setScalar(Math.min(1, Math.max(0, strength))),
    });
    (reflector.material as ShaderMaterial).fog = true;
    reflector.rotation.x = QUARTER;
    return reflector;
  }, [size, width, height, strength]);

  useEffect(
    () => () => {
      mirror.geometry.dispose();
      mirror.dispose();
    },
    [mirror],
  );

  return (
    <group position-y={y}>
      <primitive object={mirror} dispose={null} />
      <group position-y={0.002}>{children}</group>
    </group>
  );
});
