"use client";

import { memo, useEffect, useMemo, type ReactNode } from "react";
import { Color } from "three";
import type { Look, Palette } from "../../formats/types";
import { createRandom } from "../../lib/prng";
import { PERFIL_THEMES, type PerfilSet } from "../../perfil/look";
import { ContactShadow } from "../parts/ContactShadow";
import { Field, type Clock, type Place } from "../parts/Field";
import { LightTube } from "../parts/LightTube";
import { MirrorFloor } from "../parts/MirrorFloor";
import { PostFX, type PostFXRefs, type Quality } from "../parts/PostFX";
import { SkyDome } from "../parts/SkyDome";
import { StudioLights } from "../parts/StudioLights";
import { SunLight } from "../parts/lights";
import { GlowMaterial } from "../parts/Glow";
import { paintSpot, useCanvasTexture } from "../parts/canvasTexture";
import { disposeMaps, glaze } from "../parts/textures";

/**
 * Stage — the set every profile loop is shot on.
 *
 * A night-blue room with a polished black floor that mirrors whatever glows,
 * two light tubes in shot (cyan on one side, orange on the other) for the
 * rims, and motes adrift in the air that the depth of field turns into
 * bokeh. The subject and its camera come in as children.
 *
 * Declarative like every scene: the motes follow the loop's clock, which the
 * timeline owns; nothing here moves by itself.
 */

const QUARTER = -Math.PI / 2;
const FLOOR_SIZE = 30;

export type StageTube = {
  position: [number, number, number];
  height: number;
  color: "principal" | "secundario";
};

type Props = {
  palette: Palette;
  /** The dark or the light studio. */
  set?: PerfilSet;
  look: Look;
  quality: Quality;
  fx: PostFXRefs;
  clock: Clock;
  /** The point the lens is focused on. */
  focus: [number, number, number];
  /** Where the subject stands: tubes face it. */
  aim: [number, number, number];
  tubes: readonly StageTube[];
  /** Footprint of the contact shadow under the subject, [width, depth]. 0 = none. */
  shadow?: [number, number];
  shadowAt?: [number, number, number];
  /** Box the motes float in: [half width, height, half depth] around `aim`. */
  air?: [number, number, number];
  motes?: number;
  /** The motes drift on closed paths (true) or hang still (false). */
  drift?: boolean;
  /** Where the key light comes from (it casts the shadows), and how strong it is. */
  key?: { from: [number, number, number]; intensity: number; area: number };
  /** The pool of light behind the subject. null = none. */
  halo?: {
    color: "principal" | "secundario";
    glow: number;
    size: [number, number];
    offset: [number, number];
  } | null;
  /** How long the loop lasts: the motes drift in whole cycles of it. */
  loop: number;
  resolveAsset: (path: string) => string;
  children: ReactNode;
};

export const Stage = memo(function Stage({
  palette,
  set = PERFIL_THEMES.dark,
  look,
  quality,
  fx,
  clock,
  focus,
  aim,
  tubes,
  shadow = [0, 0],
  shadowAt = [0, 0, 0],
  air = [3.2, 2.6, 2.6],
  motes = 46,
  drift = false,
  key = { from: [-3, 5.2, 4], intensity: 1.6, area: 3 },
  halo = {
    color: "principal",
    glow: 0.2,
    size: [7.5, 3.4],
    offset: [0.2, 0.75],
  },
  loop,
  resolveAsset,
  children,
}: Props) {
  const polish = useMemo(() => glaze(0.45, 9), []);
  const spot = useCanvasTexture(256, 256, paintSpot, [], "data");
  useEffect(() => () => disposeMaps(polish), [polish]);

  // Motes: seeded spots, each drifting on a closed path that takes a whole
  // number of loops, so second `loop` looks exactly like second 0.
  const specks = useMemo(() => {
    const random = createRandom(23);
    return Array.from({ length: motes }, () => ({
      x: aim[0] + (random() - 0.5) * 2 * air[0],
      y: 0.15 + random() * air[1],
      z: aim[2] + (random() - 0.65) * 2 * air[2],
      size: 0.008 + random() * 0.014,
      glow: 0.6 + random() * 1.6,
      warm: random() < 0.28,
      phase: random() * Math.PI * 2,
      turns: 1 + Math.floor(random() * 2),
    }));
  }, [motes, aim, air]);
  const cool = useMemo(() => new Color(palette.primary), [palette.primary]);
  const warm = useMemo(() => new Color(palette.secondary), [palette.secondary]);
  const placeMote = useMemo<Place>(
    () => (index, time, object, color) => {
      const mote = specks[index];
      // Still by default: in an animated WebP every drifting speck widens the
      // area each frame has to repaint.
      const a =
        (drift ? (time / loop) * Math.PI * 2 * mote.turns : 0) + mote.phase;
      object.position.set(
        mote.x + Math.sin(a) * 0.12,
        mote.y + Math.sin(a * 2 + 1) * 0.06,
        mote.z,
      );
      object.scale.setScalar(mote.size * (0.85 + 0.15 * Math.sin(a * 3)));
      color.copy(mote.warm ? warm : cool).multiplyScalar(mote.glow * set.glow);
    },
    [specks, loop, cool, warm, drift, set.glow],
  );

  return (
    <>
      <color attach="background" args={[set.background]} />
      <fog attach="fog" args={[set.fog, ...set.fogRange]} />
      <SkyDome
        colors={set.sky}
        ground={set.ground}
        horizon={0.32}
        radius={45}
      />

      <StudioLights
        lighting={look.lighting}
        palette={palette}
        resolveAsset={resolveAsset}
      />
      <hemisphereLight args={set.hemisphere} />
      {/* A cool key from above the camera's left, with soft shadows. The rims
          come from the lightformers: a directional rim would paint a broad
          highlight on the polished floor, right under the card's text. */}
      <SunLight
        position={key.from}
        target={aim}
        color="#dce9ff"
        intensity={key.intensity * (set.key / 1.6)}
        shadowArea={key.area}
        shadowRadius={6}
      />

      {/* A soft pool of light on the back wall: what the subject stands out against. */}
      {halo ? (
        <mesh
          position={[
            aim[0] + halo.offset[0],
            aim[1] + halo.offset[1],
            aim[2] - 3.4,
          ]}
          scale={[halo.size[0], halo.size[1], 1]}
        >
          <planeGeometry />
          <GlowMaterial
            color={
              halo.color === "principal" ? palette.primary : palette.secondary
            }
            glow={halo.glow * set.glow}
            additive
            alphaMap={spot}
            fog={false}
          />
        </mesh>
      ) : null}

      {tubes.map((tube, index) => (
        <LightTube
          key={index}
          position={tube.position}
          height={tube.height}
          color={
            tube.color === "principal" ? palette.primary : palette.secondary
          }
          glow={3.2}
          intensity={2.2}
          facing={aim}
          metal="#2a3038"
        />
      ))}

      <MirrorFloor size={FLOOR_SIZE} strength={set.mirror} resolution={0.6}>
        <mesh rotation-x={QUARTER} receiveShadow>
          <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
          <meshStandardMaterial
            color={set.floor}
            roughnessMap={polish.roughnessMap}
            alphaMap={polish.alphaMap}
            transparent
            depthWrite={false}
            roughness={1}
            metalness={0}
            envMapIntensity={0.7}
          />
        </mesh>
      </MirrorFloor>
      {shadow[0] > 0 ? (
        <ContactShadow
          position={shadowAt}
          size={shadow}
          opacity={0.85}
          color={set.shadow}
        />
      ) : null}

      {children}

      <Field count={motes} clock={clock} place={placeMote} colored>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      <PostFX post={look.post} quality={quality} focusTarget={focus} fx={fx} />
    </>
  );
});
