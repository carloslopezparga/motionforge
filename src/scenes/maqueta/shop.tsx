"use client";

import { memo, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode, type RefObject } from "react";
import { Color, type Texture } from "three";
import type { LocalId } from "../../formats/maqueta";
import { FLOOR, buildBlocks } from "../datos/city";
import { GlowMaterial } from "../parts/Glow";
import { useCanvasTexture } from "../parts/canvasTexture";
import { Practical, type Dimmer } from "../parts/lights";
import { paintAwning, paintDoor, paintIcon, paintInterior, paintNeon, type ShopColors } from "./artwork";
import { SHOP } from "./town";

/**
 * The shop on the corner: the one building of the "maqueta" neighbourhood
 * that is built piece by piece. Ground floor with its window, door and
 * awnings; flats above; and on the roof, on a steel frame, the neon sign
 * with the name of the video.
 *
 * Everything here is measured from the building's front left corner at
 * pavement level: +x along the front, -z into the building.
 */

/** The neon lettering on the roof: its box, and how far over the roof it stands. */
export const SIGN = { width: 1.2, height: 0.3, lift: 0.07 } as const;

const WINDOW = { x0: 0.1, x1: 0.78, y0: 0.03, y1: 0.165 };
const DOOR = { x: 1, width: 0.17, height: 0.165 };
const SIDE = { from: 0.2, to: 0.86 };
const ICON = { size: 0.15, x: 0.17, y: 0.37 };
const QUARTER = Math.PI / 2;

export type ShopTint = {
  /** Painted woodwork of the shopfront. */
  paint: string;
  /** Frames, cornice and parapet. */
  trim: string;
  glass: string;
  awning: readonly [string, string];
  interior: ShopColors;
  metal: string;
  roof: string;
  foliage: string;
  /** Neon: the gas, its white-hot core, and a tube that is off. */
  neon: string;
  neonCore: string;
  tube: string;
  lamp: string;
  /** How bright each thing is once it is on. */
  neonGlow: number;
  coreGlow: number;
  /**
   * At night the gas adds its light to the dark behind it. Against a light
   * sky that only washes it out, so by day the lit tube covers what is
   * behind: dark glass that turns into the brand colour.
   */
  neonAdditive: boolean;
  signLight: number;
  windowGlow: number;
  windowLight: number;
};

type Slots = ((dimmer: Dimmer | null) => void)[];

/**
 * One switch for a neon sign made of several glowing layers (and the light
 * it throws): the timeline gets a single handle, 0 = off, 1 = on.
 */
const useNeon = (
  target: RefObject<Dimmer | null>,
  layers: number,
  light?: RefObject<Dimmer | null>,
): Slots => {
  const parts = useRef<(Dimmer | null)[]>([]);
  const level = useRef(1);
  const handle = useMemo<Dimmer>(
    () => ({
      get level() {
        return level.current;
      },
      set level(next: number) {
        level.current = next;
        for (const part of parts.current) if (part) part.level = next;
        if (light?.current) light.current.level = next;
      },
    }),
    [light],
  );
  useLayoutEffect(() => {
    target.current = handle;
    return () => {
      target.current = null;
    };
  }, [target, handle]);
  return useMemo(
    () =>
      Array.from({ length: layers }, (_, index) => (dimmer: Dimmer | null) => {
        parts.current[index] = dimmer;
      }),
    [layers],
  );
};

type TubesProps = {
  width: number;
  height: number;
  /** Mask of the glow (a wide tube) and of its core (a thin one). */
  halo: Texture;
  core: Texture;
  tint: ShopTint;
  slots: readonly [(dimmer: Dimmer | null) => void, (dimmer: Dimmer | null) => void];
};

/** Neon tubes: dark glass when off; lit, a coloured glow round a white-hot core. */
const Tubes = memo(function Tubes({ width, height, halo, core, tint, slots }: TubesProps) {
  return (
    <>
      <mesh>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial color={tint.tube} alphaMap={core} transparent depthWrite={false} />
      </mesh>
      <mesh position-z={0.002}>
        <planeGeometry args={[width, height]} />
        <GlowMaterial
          color={tint.neon}
          glow={tint.neonGlow}
          alphaMap={halo}
          additive={tint.neonAdditive}
          dimmer={slots[0]}
          fog={false}
        />
      </mesh>
      <mesh position-z={0.004}>
        <planeGeometry args={[width, height]} />
        <GlowMaterial
          color={tint.neonCore}
          glow={tint.coreGlow}
          alphaMap={core}
          additive
          dimmer={slots[1]}
          fog={false}
        />
      </mesh>
    </>
  );
});

type PaneProps = {
  /** Centre and size, on a wall that faces +z. */
  x: number;
  y: number;
  width: number;
  height: number;
  picture: Texture | null;
  glow: Color;
  tint: ShopTint;
  mullions?: number;
};

/** A shop window: the lit room behind, its frame and the glass in front. */
const Pane = memo(function Pane({ x, y, width, height, picture, glow, tint, mullions = 0 }: PaneProps) {
  const bars = Array.from({ length: mullions }, (_, index) => ((index + 1) / (mullions + 1) - 0.5) * width);
  return (
    <group position={[x, y, 0]}>
      <mesh position-z={0.0015}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial map={picture} color={glow} toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={`h${side}`} position={[0, (side * (height + 0.008)) / 2, 0.006]} castShadow>
          <boxGeometry args={[width + 0.018, 0.008, 0.012]} />
          <meshStandardMaterial color={tint.trim} roughness={0.5} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={`v${side}`} position={[(side * (width + 0.008)) / 2, 0, 0.006]} castShadow>
          <boxGeometry args={[0.008, height, 0.012]} />
          <meshStandardMaterial color={tint.trim} roughness={0.5} />
        </mesh>
      ))}
      {bars.map((bar) => (
        <mesh key={bar} position={[bar, 0, 0.005]}>
          <boxGeometry args={[0.005, height, 0.008]} />
          <meshStandardMaterial color={tint.trim} roughness={0.5} />
        </mesh>
      ))}
      <mesh position-z={0.0085}>
        <planeGeometry args={[width, height]} />
        <meshStandardMaterial
          color={tint.glass}
          transparent
          opacity={0.14}
          roughness={0.04}
          metalness={0.3}
          envMapIntensity={2.4}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
});

type AwningProps = { x: number; top: number; width: number; reach: number; drop: number; cloth: Texture };

/** A striped awning over a window: the cloth and the valance that hangs from its edge. */
const Awning = memo(function Awning({ x, top, width, reach, drop, cloth }: AwningProps) {
  const slope = Math.atan2(drop, reach);
  const length = Math.hypot(drop, reach);
  return (
    <group position={[x, top, 0]}>
      <mesh position={[0, -drop / 2, reach / 2]} rotation-x={slope} castShadow>
        <boxGeometry args={[width, 0.004, length]} />
        <meshStandardMaterial map={cloth} roughness={0.8} />
      </mesh>
      <mesh position={[0, -drop - 0.011, reach + 0.001]}>
        <planeGeometry args={[width, 0.024]} />
        <meshStandardMaterial map={cloth} roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * width) / 2, -drop / 2, reach / 2]} rotation-x={slope}>
          <boxGeometry args={[0.004, 0.006, length]} />
          <meshStandardMaterial color="#20222a" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
});

type ShopProps = {
  rotulo: string;
  local: LocalId;
  /** The display face, ready to paint with (see useCanvasFonts). */
  font: string;
  tint: ShopTint;
  /** The flats above: the same facade as the rest of the street. */
  facade: { map: Texture; glow: Texture; on: number };
  /** Filled with the switches of the neon: the name on the roof and the round sign. */
  sign: RefObject<Dimmer | null>;
  icon: RefObject<Dimmer | null>;
  children?: ReactNode;
};

export const Shop = memo(function Shop({ rotulo, local, font, tint, facade, sign, icon, children }: ShopProps) {
  const { width, depth, ground } = SHOP;
  const roof = ground + SHOP.storeys * FLOOR;

  const upper = useMemo(
    () =>
      buildBlocks([
        { x: width / 2, z: -depth / 2, width, depth, height: roof, from: ground, tone: 1.12, shift: [3, 6] },
      ]),
    [width, depth, ground, roof],
  );
  useEffect(
    () => () => {
      upper.walls.dispose();
      upper.roofs.dispose();
    },
    [upper],
  );

  // --- What is painted -------------------------------------------------------------
  const interior = useCanvasTexture(
    1024,
    208,
    (ctx, w, h) => paintInterior(ctx, w, h, local, tint.interior),
    [local, tint.interior],
  );
  const doorway = useCanvasTexture(128, 256, (ctx, w, h) => paintDoor(ctx, w, h, tint.interior), [tint.interior]);
  const cloth = useCanvasTexture(
    384,
    32,
    (ctx, w, h) => paintAwning(ctx, w, h, tint.awning[0], tint.awning[1], 12),
    [tint.awning],
  );
  const nameHalo = useCanvasTexture(
    1024,
    256,
    (ctx, w, h) => paintNeon(ctx, w, h, rotulo, font, 0.06),
    [rotulo, font],
    "data",
  );
  const nameCore = useCanvasTexture(
    1024,
    256,
    (ctx, w, h) => paintNeon(ctx, w, h, rotulo, font, 0.022),
    [rotulo, font],
    "data",
  );
  const iconHalo = useCanvasTexture(256, 256, (ctx, w, h) => paintIcon(ctx, w, h, local, 0.055), [local], "data");
  const iconCore = useCanvasTexture(256, 256, (ctx, w, h) => paintIcon(ctx, w, h, local, 0.02), [local], "data");

  const windowGlow = useMemo(() => new Color("#ffffff").multiplyScalar(tint.windowGlow), [tint.windowGlow]);
  // --- The neon's switches -----------------------------------------------------------
  const signLight = useRef<Dimmer | null>(null);
  const nameSlots = useNeon(sign, 2, signLight);
  const iconSlots = useNeon(icon, 4);

  const paneY = (WINDOW.y0 + WINDOW.y1) / 2;
  const paneTall = WINDOW.y1 - WINDOW.y0;
  const signY = roof + 0.025 + SIGN.lift + SIGN.height / 2;
  const posts = [0.06, 0.3, 0.54, 0.78, 1.02, 1.24];
  const tables = local === "tienda" ? [] : [0.26, 0.58];

  return (
    <group>
      {/* The ground floor: a painted shopfront. */}
      <mesh position={[width / 2, ground / 2, -depth / 2]} castShadow receiveShadow>
        <boxGeometry args={[width, ground, depth]} />
        <meshStandardMaterial color={tint.paint} roughness={0.42} metalness={0.1} envMapIntensity={1.3} />
      </mesh>
      <mesh position={[width / 2, ground + 0.008, -depth / 2]} castShadow>
        <boxGeometry args={[width + 0.03, 0.016, depth + 0.03]} />
        <meshStandardMaterial color={tint.trim} roughness={0.6} />
      </mesh>

      {/* The flats above, and the roof. */}
      <mesh geometry={upper.walls} castShadow receiveShadow>
        <meshStandardMaterial
          map={facade.map}
          vertexColors
          emissive="#ffffff"
          emissiveMap={facade.glow}
          emissiveIntensity={facade.on}
          roughness={0.7}
          metalness={0}
        />
      </mesh>
      <mesh geometry={upper.roofs} receiveShadow>
        <meshStandardMaterial color={tint.roof} roughness={0.85} />
      </mesh>
      {(
        [
          [width / 2, 0, width + 0.02, 0.02],
          [width / 2, -depth, width + 0.02, 0.02],
          [0, -depth / 2, 0.02, depth],
          [width, -depth / 2, 0.02, depth],
        ] as const
      ).map(([x, z, wide, deep], index) => (
        <mesh key={index} position={[x, roof + 0.012, z]} castShadow>
          <boxGeometry args={[wide, 0.026, deep]} />
          <meshStandardMaterial color={tint.trim} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0.98, roof + 0.06, -0.78]} castShadow>
        <boxGeometry args={[0.26, 0.12, 0.3]} />
        <meshStandardMaterial color={tint.trim} roughness={0.7} />
      </mesh>
      {[0.24, 0.46].map((x) => (
        <mesh key={x} position={[x, roof + 0.028, -0.72]} castShadow>
          <boxGeometry args={[0.11, 0.055, 0.09]} />
          <meshStandardMaterial color={tint.metal} metalness={0.6} roughness={0.5} />
        </mesh>
      ))}

      {/* The front: window, door, awning and a strip of light under the cornice. */}
      <Pane
        x={(WINDOW.x0 + WINDOW.x1) / 2}
        y={paneY}
        width={WINDOW.x1 - WINDOW.x0}
        height={paneTall}
        picture={interior}
        glow={windowGlow}
        tint={tint}
        mullions={2}
      />
      <Pane x={DOOR.x} y={DOOR.height / 2 + 0.004} width={DOOR.width} height={DOOR.height - 0.008} picture={doorway} glow={windowGlow} tint={tint} mullions={1} />
      <mesh position={[DOOR.x, 0.003, 0.02]} receiveShadow>
        <boxGeometry args={[DOOR.width + 0.08, 0.006, 0.05]} />
        <meshStandardMaterial color={tint.trim} roughness={0.6} />
      </mesh>
      <Awning x={0.6} top={ground - 0.012} width={1.1} reach={0.14} drop={0.036} cloth={cloth} />
      <mesh position={[width / 2, ground - 0.006, 0.004]}>
        <boxGeometry args={[width - 0.14, 0.004, 0.004]} />
        <GlowMaterial color={tint.lamp} glow={2.6} />
      </mesh>

      {/* The side, on the other street: a second window under its own awning. */}
      <group rotation-y={-QUARTER}>
        <Pane
          x={-(SIDE.from + SIDE.to) / 2}
          y={paneY}
          width={SIDE.to - SIDE.from}
          height={paneTall}
          picture={interior}
          glow={windowGlow}
          tint={tint}
          mullions={2}
        />
        <Awning x={-(SIDE.from + SIDE.to) / 2} top={ground - 0.012} width={SIDE.to - SIDE.from + 0.1} reach={0.1} drop={0.03} cloth={cloth} />
      </group>

      {/* The round signs: one on each street, flat against the first floor. */}
      <group position={[ICON.x, ICON.y, 0]}>
        <mesh position-z={0.008} rotation-x={QUARTER} castShadow>
          <cylinderGeometry args={[ICON.size * 0.56, ICON.size * 0.56, 0.016, 40]} />
          <meshStandardMaterial color={tint.paint} roughness={0.4} metalness={0.3} />
        </mesh>
        <group position-z={0.018}>
          <Tubes width={ICON.size} height={ICON.size} halo={iconHalo} core={iconCore} tint={tint} slots={[iconSlots[0], iconSlots[1]]} />
        </group>
      </group>
      <group rotation-y={-QUARTER}>
        <group position={[-ICON.x, ICON.y, 0]}>
          <mesh position-z={0.008} rotation-x={QUARTER} castShadow>
            <cylinderGeometry args={[ICON.size * 0.56, ICON.size * 0.56, 0.016, 40]} />
            <meshStandardMaterial color={tint.paint} roughness={0.4} metalness={0.3} />
          </mesh>
          <group position-z={0.018}>
            <Tubes width={ICON.size} height={ICON.size} halo={iconHalo} core={iconCore} tint={tint} slots={[iconSlots[2], iconSlots[3]]} />
          </group>
        </group>
      </group>

      {/* The roof sign: letters of neon on an open steel frame. */}
      <group position={[width / 2, signY, -0.06]}>
        <Tubes width={SIGN.width} height={SIGN.height} halo={nameHalo} core={nameCore} tint={tint} slots={[nameSlots[0], nameSlots[1]]} />
      </group>
      {[signY - SIGN.height * 0.42, signY + SIGN.height * 0.42].map((y) => (
        <mesh key={y} position={[width / 2, y, -0.074]} castShadow>
          <boxGeometry args={[SIGN.width + 0.06, 0.007, 0.007]} />
          <meshStandardMaterial color={tint.metal} metalness={0.8} roughness={0.4} />
        </mesh>
      ))}
      {posts.map((x) => (
        <group key={x}>
          <mesh position={[x, (roof + signY + SIGN.height * 0.46) / 2, -0.078]} castShadow>
            <boxGeometry args={[0.007, signY + SIGN.height * 0.46 - roof, 0.007]} />
            <meshStandardMaterial color={tint.metal} metalness={0.8} roughness={0.4} />
          </mesh>
          {/* A strut down to the roof behind it. */}
          <mesh position={[x, roof + (signY - roof) * 0.52, -0.078 - 0.11]} rotation-x={-0.62} castShadow>
            <boxGeometry args={[0.005, Math.hypot(signY - roof, 0.22) * 1.02, 0.005]} />
            <meshStandardMaterial color={tint.metal} metalness={0.8} roughness={0.4} />
          </mesh>
        </group>
      ))}
      {/* What the sign lights: the roof, the top of the facade, the street. */}
      <Practical
        position={[width / 2, signY, 0.3]}
        color={tint.neon}
        intensity={tint.signLight}
        distance={2.8}
        bulb={0}
        dimmer={signLight}
      />
      {/* And the window: a pool of warm light on the pavement. */}
      <Practical
        position={[(WINDOW.x0 + WINDOW.x1) / 2, 0.1, 0.2]}
        color={tint.lamp}
        intensity={tint.windowLight}
        distance={1}
        bulb={0}
      />

      {/* Outside: planters by the door and, if it serves, tables. */}
      {[DOOR.x - 0.16, DOOR.x + 0.16].map((x) => (
        <group key={x} position={[x, 0, 0.06]}>
          <mesh position-y={0.018} castShadow>
            <boxGeometry args={[0.04, 0.036, 0.04]} />
            <meshStandardMaterial color={tint.trim} roughness={0.7} />
          </mesh>
          <mesh position-y={0.056} castShadow>
            <icosahedronGeometry args={[0.027, 1]} />
            <meshStandardMaterial color={tint.foliage} roughness={0.9} flatShading />
          </mesh>
        </group>
      ))}
      {tables.map((x) => (
        <group key={x} position={[x, 0, 0.2]}>
          <mesh position-y={0.034} castShadow>
            <cylinderGeometry args={[0.03, 0.03, 0.004, 20]} />
            <meshStandardMaterial color={tint.trim} roughness={0.4} metalness={0.2} />
          </mesh>
          <mesh position-y={0.017}>
            <cylinderGeometry args={[0.004, 0.004, 0.034, 8]} />
            <meshStandardMaterial color={tint.metal} metalness={0.8} roughness={0.4} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.05, 0.011, 0.012 * side]} castShadow>
              <cylinderGeometry args={[0.014, 0.012, 0.022, 12]} />
              <meshStandardMaterial color={tint.awning[0]} roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      {children}
    </group>
  );
});
