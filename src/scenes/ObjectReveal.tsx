"use client";

import { useThree } from "@react-three/fiber";
import gsap from "gsap";
import type { BloomEffect, DepthOfFieldEffect } from "postprocessing";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from "react";
import type {
  Group,
  MeshPhysicalMaterial,
  PerspectiveCamera as ThreePerspectiveCamera,
  PointLight,
} from "three";
import type { SceneStyle } from "../styles/types";
import type { ObjectRevealThree } from "../timelines/objectReveal";
import type { GrainEffect } from "./parts/GrainEffect";
import { PostFX, type Quality } from "./parts/PostFX";
import { Sparks } from "./parts/Sparks";
import { StudioLights } from "./parts/StudioLights";

/**
 * ObjectReveal — the example scene.
 *
 * A faceted core that heats up, three steel rings that assemble around it and
 * a shell of sparks. Fully procedural: no model, no texture, no HDRI file.
 *
 * This component is DECLARATIVE: it draws the finished, resting pose and
 * contains no animation. Movement comes from `buildObjectReveal(tl, refs)` in
 * src/timelines/objectReveal.ts, which tweens the objects exposed via `refs`.
 * Do not add useFrame() here.
 */

const FOV = 30;
/** Radius of the sphere that contains the object (outer ring + margin). */
const BOUNDS = 1.56;

const RINGS = [
  { radius: 1.0, tube: 0.03, tilt: [1.36, 0, 0.2] },
  { radius: 1.24, tube: 0.022, tilt: [0.42, 0.9, 0] },
  { radius: 1.48, tube: 0.016, tilt: [-0.72, -0.5, 0.3] },
] as const;

export type ObjectRevealProps = {
  style: SceneStyle;
  /** Filled with the animatable objects once the scene is mounted. */
  refs: RefObject<ObjectRevealThree | null>;
  /** Called when `refs` is (re)filled — the web uses it to build the timeline. */
  onReady?: () => void;
  /**
   * Where the object sits on screen, in view units: [-1, 1] is the left/right
   * edge, [-1, 1] the bottom/top edge. [0, 0] is the centre.
   * Implemented as a lens shift, so there is no perspective distortion and the
   * camera can still orbit the object.
   */
  placement?: [number, number];
  /** Fraction of the view width / height the object may fill. */
  fill?: [number, number];
  quality?: Quality;
  /** Web only: the object leans gently towards the pointer. Off by default. */
  interactive?: boolean;
  resolveAsset?: (path: string) => string;
};

const defaultResolveAsset = (path: string) => `/${path}`;
const DEFAULT_FILL: [number, number] = [0.76, 0.5];
const ORIGIN: [number, number, number] = [0, 0, 0];

export const ObjectReveal = memo(function ObjectReveal({
  style,
  refs,
  onReady,
  placement = [0, 0],
  fill = DEFAULT_FILL,
  quality = "high",
  interactive = false,
  resolveAsset = defaultResolveAsset,
}: ObjectRevealProps) {
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);
  // R3F's own default camera, re-parented below. A second camera with
  // `makeDefault` would swap in AFTER the first commit and rebuild every
  // effect, which leaves the timeline holding stale objects.
  const camera = useThree((state) => state.camera) as ThreePerspectiveCamera;

  const cameraOrbit = useRef<Group>(null);
  const cameraDolly = useRef<Group>(null);
  const pointerRig = useRef<Group>(null);
  const object = useRef<Group>(null);
  const coreMaterial = useRef<MeshPhysicalMaterial>(null);
  const innerLight = useRef<PointLight>(null);
  const ringPrecess = useRef<(Group | null)[]>([]);
  const ringTilt = useRef<(Group | null)[]>([]);
  const sparks = useRef<Group>(null);
  const bloom = useRef<BloomEffect>(null);
  const dof = useRef<DepthOfFieldEffect>(null);
  const grain = useRef<GrainEffect>(null);
  const fx = useMemo(() => ({ bloom, dof, grain }), []);

  // Camera distance that frames the object for this aspect ratio: limited by
  // height on wide screens and by width on tall ones (reels, phones).
  const distance = useMemo(() => {
    const tanHalfFov = Math.tan(((FOV * Math.PI) / 180) / 2);
    const visibleHeight = Math.max(
      (2 * BOUNDS) / fill[1],
      (2 * BOUNDS) / fill[0] / aspect,
    );
    return visibleHeight / (2 * tanHalfFov);
  }, [aspect, fill]);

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

  // Hand the animatable objects to whoever builds the timeline.
  useLayoutEffect(() => {
    if (
      !object.current ||
      !coreMaterial.current ||
      !sparks.current ||
      !cameraOrbit.current ||
      !cameraDolly.current
    ) {
      return;
    }
    refs.current = {
      object: object.current,
      coreMaterial: coreMaterial.current,
      innerLight: innerLight.current,
      rings: RINGS.map((_, i) => ({
        precess: ringPrecess.current[i]!,
        tilt: ringTilt.current[i]!,
      })),
      sparks: sparks.current,
      cameraOrbit: cameraOrbit.current,
      cameraDolly: cameraDolly.current,
      bloom: bloom.current,
      dof: dof.current,
      grain: grain.current,
    };
    onReady?.();
    return () => {
      refs.current = null;
    };
    // `quality` and `style` change which effects/materials exist.
  }, [refs, onReady, quality, style]);

  // Web-only extra, never part of the timeline and off unless asked for.
  useEffect(() => {
    const rig = pointerRig.current;
    if (!interactive || !rig) return;
    const toX = gsap.quickTo(rig.rotation, "x", { duration: 0.9, ease: "power3.out" });
    const toY = gsap.quickTo(rig.rotation, "y", { duration: 0.9, ease: "power3.out" });
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      toY((event.clientX / window.innerWidth - 0.5) * 0.5);
      toX((event.clientY / window.innerHeight - 0.5) * 0.3);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      gsap.killTweensOf(rig.rotation);
      rig.rotation.set(0, 0, 0);
    };
  }, [interactive]);

  const { palette, material } = style;
  const segments = quality === "low" ? 96 : 200;

  return (
    <>
      <color attach="background" args={[palette.background]} />

      <group ref={cameraOrbit}>
        <group ref={cameraDolly}>
          <primitive
            object={camera}
            fov={FOV}
            near={0.1}
            far={80}
            position={[0, 0, distance]}
            rotation={[0, 0, 0]}
          />
        </group>
      </group>

      <StudioLights lighting={style.lighting} resolveAsset={resolveAsset} />

      <group ref={pointerRig}>
        <group ref={object}>
          {/* Core */}
          <mesh>
            <icosahedronGeometry args={[0.6, 1]} />
            <meshPhysicalMaterial
              ref={coreMaterial}
              color={material.core.color}
              roughness={material.core.roughness}
              metalness={material.core.metalness}
              clearcoat={material.core.clearcoat}
              clearcoatRoughness={0.2}
              emissive={palette.accent}
              emissiveIntensity={material.core.emissiveRest}
              flatShading
            />
          </mesh>
          <pointLight
            ref={innerLight}
            color={palette.accent}
            intensity={material.innerLight}
            distance={7}
            decay={2}
          />

          {/* Rings */}
          {RINGS.map((ring, i) => (
            <group
              key={i}
              ref={(node) => {
                ringPrecess.current[i] = node;
              }}
            >
              <group rotation={ring.tilt}>
                <group
                  ref={(node) => {
                    ringTilt.current[i] = node;
                  }}
                >
                  <mesh>
                    <torusGeometry args={[ring.radius, ring.tube, 20, segments]} />
                    <meshStandardMaterial
                      color={material.rings.color}
                      roughness={material.rings.roughness}
                      metalness={material.rings.metalness}
                    />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>

        <Sparks
          groupRef={sparks}
          count={quality === "low" ? Math.round(material.sparks.count / 2) : material.sparks.count}
          color={palette.accent}
          intensity={material.sparks.intensity}
        />
      </group>

      <PostFX post={style.post} quality={quality} focusTarget={ORIGIN} fx={fx} />
    </>
  );
});
