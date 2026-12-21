"use client";

import gsap from "gsap";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { Group, MeshPhysicalMaterial, PointLight } from "three";
import { postFor } from "../formats/palette";
import {
  OBJECT_REVEAL_MATERIAL as MATERIAL,
  type ObjectRevealThree,
} from "../timelines/objectReveal";
import { CameraRig } from "./parts/CameraRig";
import { PostFX, usePostFXRefs } from "./parts/PostFX";
import { Sparks } from "./parts/Sparks";
import { StudioLights } from "./parts/StudioLights";
import { defaultResolveAsset, type SceneProps } from "./types";

/**
 * ObjectReveal — the scene of the "revelado" format.
 *
 * A faceted core that heats up, three steel rings that assemble around it and
 * a shell of sparks. Fully procedural: no model, no texture, no HDRI file.
 * The glow takes the video's main colour, the rings its second colour.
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

export type ObjectRevealProps = SceneProps<ObjectRevealThree>;

const ORIGIN: [number, number, number] = [0, 0, 0];

export const ObjectReveal = memo(function ObjectReveal({
  palette,
  look,
  refs,
  onReady,
  placement,
  fill,
  quality = "high",
  interactive = false,
  resolveAsset = defaultResolveAsset,
}: ObjectRevealProps) {
  const cameraOrbit = useRef<Group>(null);
  const cameraDolly = useRef<Group>(null);
  const pointerRig = useRef<Group>(null);
  const object = useRef<Group>(null);
  const coreMaterial = useRef<MeshPhysicalMaterial>(null);
  const innerLight = useRef<PointLight>(null);
  const ringPrecess = useRef<(Group | null)[]>([]);
  const ringTilt = useRef<(Group | null)[]>([]);
  const sparks = useRef<Group>(null);
  const fx = usePostFXRefs();
  // Light backgrounds keep only a hint of the vignette (see postFor).
  const post = useMemo(() => postFor(look.post, palette), [look.post, palette]);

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
      bloom: fx.bloom.current,
      dof: fx.dof.current,
      grain: fx.grain.current,
    };
    onReady?.();
    return () => {
      refs.current = null;
    };
    // `quality`, `look` and `palette` change which effects/materials exist.
  }, [refs, onReady, fx, quality, look, palette]);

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

  const segments = quality === "low" ? 96 : 200;

  return (
    <>
      <color attach="background" args={[palette.background]} />

      <CameraRig
        orbit={cameraOrbit}
        dolly={cameraDolly}
        fov={FOV}
        bounds={BOUNDS}
        placement={placement}
        fill={fill}
        order="XYZ"
      />

      <StudioLights lighting={look.lighting} palette={palette} resolveAsset={resolveAsset} />

      <group ref={pointerRig}>
        <group ref={object}>
          {/* Core */}
          <mesh>
            <icosahedronGeometry args={[0.6, 1]} />
            <meshPhysicalMaterial
              ref={coreMaterial}
              color={MATERIAL.core.color}
              roughness={MATERIAL.core.roughness}
              metalness={MATERIAL.core.metalness}
              clearcoat={MATERIAL.core.clearcoat}
              clearcoatRoughness={0.2}
              emissive={palette.primary}
              emissiveIntensity={MATERIAL.core.emissiveRest}
              flatShading
            />
          </mesh>
          <pointLight
            ref={innerLight}
            color={palette.primary}
            intensity={MATERIAL.innerLight}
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
                      color={palette.secondary}
                      roughness={MATERIAL.rings.roughness}
                      metalness={MATERIAL.rings.metalness}
                    />
                  </mesh>
                </group>
              </group>
            </group>
          ))}
        </group>

        <Sparks
          groupRef={sparks}
          count={
            quality === "low" ? Math.round(MATERIAL.sparks.count / 2) : MATERIAL.sparks.count
          }
          color={palette.primary}
          intensity={MATERIAL.sparks.intensity}
        />
      </group>

      <PostFX post={post} quality={quality} focusTarget={ORIGIN} fx={fx} />
    </>
  );
});
