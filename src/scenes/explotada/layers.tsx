"use client";

import { RoundedBox } from "@react-three/drei";
import { memo, useEffect, useMemo, type RefObject } from "react";
import {
  AdditiveBlending,
  RepeatWrapping,
  Vector2,
  type BufferGeometry,
  type MeshStandardMaterial,
} from "three";
import type { CapaTipo } from "../../formats/explotada";
import { mix } from "../../formats/palette";
import type { Palette } from "../../formats/types";
import type { Lang } from "../../i18n/lang";
import { useCanvasTexture } from "../parts/canvasTexture";
import { face, plate, roundedFrame, roundedRect } from "../parts/shapes";
import { brushedMetal, disposeMaps } from "../parts/textures";
import { boardColors, paintBattery, paintBoard, paintDisplay, type Fonts } from "./artwork";

/**
 * The layers of the device of the "explotada" format, built from plates and
 * primitives. Each lies flat with its underside on y = 0: x is the device's
 * right, -z its top, y the way it opens. The artwork is painted by
 * ./artwork.ts — there is no model or image file.
 */

/** The device's footprint, and the room inside its shell. */
export const DEVICE = { width: 0.72, length: 1.5, corner: 0.105, wall: 0.03 };
const INNER = {
  width: DEVICE.width - DEVICE.wall * 2 - 0.004,
  length: DEVICE.length - DEVICE.wall * 2 - 0.004,
  corner: DEVICE.corner - DEVICE.wall,
};

/** How thick each kind of layer is. */
export const THICKNESS: Record<CapaTipo, number> = {
  cristal: 0.01,
  pantalla: 0.016,
  marco: 0.028,
  placa: 0.036,
  bateria: 0.03,
  bobina: 0.009,
  tapa: 0.014,
};

const FLAT = -Math.PI / 2;
const OUTLINE = roundedRect(INNER.width, INNER.length, INNER.corner);
const BEZEL = roundedFrame(INNER.width, INNER.length, INNER.corner, 0.02);
const SCREEN = { width: INNER.width - 0.036, length: INNER.length - 0.036 };
const SCREEN_SHAPE = roundedRect(SCREEN.width, SCREEN.length, INNER.corner - 0.016);
const RING = roundedFrame(INNER.width, INNER.length, INNER.corner, 0.045);
const MIDPLATE = roundedRect(INNER.width - 0.08, INNER.length - 0.08, INNER.corner - 0.04);
const SHELL_FLOOR = roundedRect(DEVICE.width, DEVICE.length, DEVICE.corner);
const SHELL_WALL = roundedFrame(DEVICE.width, DEVICE.length, DEVICE.corner, DEVICE.wall);

// The board runs under everything; its parts stand where the battery is not.
const BOARD_SHAPE = roundedRect(INNER.width - 0.012, INNER.length - 0.012, INNER.corner - 0.006);
export const BOARD_THICKNESS = 0.011;

/** What stands on the board: [x, z, width, depth, height, kind]. z grows towards the device's foot. */
const PARTS: [number, number, number, number, number, "chip" | "shield" | "gold"][] = [
  [0.07, -0.47, 0.25, 0.2, 0.017, "shield"],
  [-0.19, -0.27, 0.13, 0.13, 0.012, "chip"],
  [0.19, -0.235, 0.17, 0.1, 0.01, "chip"],
  [0.02, -0.255, 0.07, 0.07, 0.008, "chip"],
  [-0.225, 0.16, 0.13, 0.25, 0.015, "shield"],
  [-0.225, 0.46, 0.1, 0.14, 0.011, "chip"],
  [0.1, -0.15, 0.2, 0.028, 0.008, "gold"],
  [-0.225, 0.655, 0.13, 0.03, 0.008, "gold"],
  [-0.225, -0.03, 0.09, 0.05, 0.007, "chip"],
];
/** The camera modules: [x, z, radius]. */
const LENSES: [number, number, number][] = [
  [-0.2, -0.59, 0.062],
  [0.21, -0.63, 0.04],
];

const BATTERY = { width: 0.42, length: 0.78, x: 0.115, z: 0.3 };

/**
 * Where the note of a layer points: its corner nearest the camera on the
 * right, on its top face. Every kind has material there, so the notes of an
 * open stack hang one under another.
 */
export const noteCorner = (tipo: CapaTipo, shellHeight: number): [number, number, number] => {
  if (tipo === "tapa") {
    const inset = DEVICE.corner * 0.3;
    // Part way up its wall: its rim is too close to the layer above it.
    return [DEVICE.width / 2 - inset, shellHeight * 0.4, DEVICE.length / 2 - inset];
  }
  if (tipo === "bateria") {
    return [BATTERY.x + BATTERY.width / 2 - 0.006, THICKNESS.bateria, BATTERY.z + BATTERY.length / 2 - 0.006];
  }
  const inset = INNER.corner * 0.3 + (tipo === "bobina" ? 0.04 : tipo === "placa" ? 0.006 : 0);
  const top = tipo === "placa" ? BOARD_THICKNESS : tipo === "bobina" ? 0.003 : THICKNESS[tipo];
  return [INNER.width / 2 - inset, top, INNER.length / 2 - inset];
};
const COIL = { rings: 9, from: 0.1, step: 0.018, tube: 0.0062, z: 0.06 };

export type LayerColors = {
  /** The device's own colour: its shell and its frame. */
  body: string;
  metal: string;
  /** A soft dark of the room, for what glass does to what is behind it. */
  shade: string;
  /** The supporting pieces: the battery's wrap, the chips. */
  part: string;
  chip: string;
};

type LayerProps = {
  tipo: CapaTipo;
  palette: Palette;
  colors: LayerColors;
  fonts: Fonts;
  /** The brand, on the display and on the battery. */
  brand: string;
  /** The language of what else is written there. */
  lang: Lang;
  /** How bright the display is at rest. */
  screenOn: number;
  /** Receives the display's material, for the timeline. */
  screen?: RefObject<MeshStandardMaterial | null>;
  /** 1 = full-size artwork (videos), 0.5 = half (phones, slow machines). */
  detail: number;
  /** The shell's walls reach this high (the thickness of the closed device). */
  shellHeight: number;
};

const useGeometry = <T extends BufferGeometry>(build: () => T, deps: readonly unknown[]): T => {
  const geometry = useMemo(build, deps);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return geometry;
};

const GRAIN = new Vector2(0.4, 0.4);

/** Brushed metal, its scratches running along the device. */
const useBrushed = () => {
  const maps = useMemo(() => {
    const created = brushedMetal(11);
    for (const texture of [created.roughnessMap, created.normalMap]) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.set(2, 3);
    }
    return created;
  }, []);
  useEffect(() => () => disposeMaps(maps), [maps]);
  return maps;
};

// --- Cristal --------------------------------------------------------------------

/**
 * The cover glass. Glass has no colour of its own: a faint shade over what
 * is under it, the black border printed on its underside and the lights it
 * mirrors, added on top.
 */
const Cristal = memo(function Cristal({ colors }: LayerProps) {
  const pane = useGeometry(() => plate(OUTLINE, THICKNESS.cristal, 0.003), []);
  const border = useGeometry(() => face(BEZEL, INNER.width, INNER.length), []);
  return (
    <group>
      <mesh geometry={border} rotation-x={FLAT} position-y={0.0006}>
        <meshStandardMaterial color="#050506" roughness={0.35} />
      </mesh>
      <mesh geometry={pane} rotation-x={FLAT} position-y={0.003} renderOrder={3}>
        <meshBasicMaterial color={colors.shade} transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh geometry={pane} rotation-x={FLAT} position-y={0.003} renderOrder={4}>
        <meshPhysicalMaterial
          color="#000000"
          roughness={0.04}
          metalness={0}
          blending={AdditiveBlending}
          transparent
          depthWrite={false}
          // One clean reflection: any stronger and the screen under it greys out.
          envMapIntensity={0.5}
        />
      </mesh>
      {/* The earpiece and the front camera, printed under the glass. */}
      <mesh rotation-x={FLAT} position={[0, 0.0012, -INNER.length / 2 + 0.035]}>
        <circleGeometry args={[0.011, 24]} />
        <meshStandardMaterial color="#11131a" roughness={0.1} metalness={0.6} />
      </mesh>
    </group>
  );
});

// --- Pantalla -------------------------------------------------------------------

const Pantalla = memo(function Pantalla({ palette, fonts, brand, lang, screenOn, screen, detail }: LayerProps) {
  const body = useGeometry(() => plate(OUTLINE, THICKNESS.pantalla, 0.003), []);
  const glass = useGeometry(() => face(SCREEN_SHAPE, SCREEN.width, SCREEN.length), []);
  const height = Math.round(1536 * detail);
  const display = useCanvasTexture(
    Math.round((height * SCREEN.width) / SCREEN.length),
    height,
    (ctx, w, h) => paintDisplay(ctx, w, h, palette, fonts, brand, lang),
    [palette, fonts, brand, lang],
  );
  return (
    <group>
      <mesh geometry={body} rotation-x={FLAT} position-y={0.003} castShadow receiveShadow>
        <meshStandardMaterial color="#0b0c10" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh geometry={glass} rotation-x={FLAT} position-y={THICKNESS.pantalla + 0.0006}>
        <meshStandardMaterial
          ref={screen}
          // It shows only what it emits: lit as well, it would wash out.
          color="#000000"
          emissiveMap={display}
          emissive="#ffffff"
          emissiveIntensity={screenOn}
          roughness={0.22}
          metalness={0}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
});

// --- Marco ----------------------------------------------------------------------

const Marco = memo(function Marco({ colors }: LayerProps) {
  const ring = useGeometry(() => plate(RING, THICKNESS.marco, 0.004), []);
  const mid = useGeometry(() => plate(MIDPLATE, 0.005, 0.001), []);
  const metal = useBrushed();
  return (
    <group>
      <mesh geometry={ring} rotation-x={FLAT} position-y={0.004} castShadow receiveShadow>
        <meshStandardMaterial color={colors.metal} metalness={1} roughness={0.34} {...metal} normalScale={GRAIN} />
      </mesh>
      <mesh geometry={mid} rotation-x={FLAT} position-y={0.012} castShadow receiveShadow>
        <meshStandardMaterial
          color={mix(colors.metal, "#000000", 0.45)}
          metalness={1}
          roughness={0.5}
          {...metal}
          normalScale={GRAIN}
        />
      </mesh>
      {/* Screw bosses in the corners of the plate. */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh
            key={`${sx}${sz}`}
            position={[sx * (INNER.width / 2 - 0.07), 0.019, sz * (INNER.length / 2 - 0.075)]}
            castShadow
          >
            <cylinderGeometry args={[0.016, 0.018, 0.008, 20]} />
            <meshStandardMaterial color={colors.metal} metalness={1} roughness={0.25} />
          </mesh>
        )),
      )}
    </group>
  );
});

// --- Placa ----------------------------------------------------------------------

const Placa = memo(function Placa({ palette, colors, detail }: LayerProps) {
  const board = useGeometry(() => plate(BOARD_SHAPE, BOARD_THICKNESS, 0.002), []);
  const top = useGeometry(() => face(BOARD_SHAPE, INNER.width, INNER.length), []);
  const tones = useMemo(() => boardColors(palette), [palette]);
  const height = Math.round(1536 * detail);
  const circuit = useCanvasTexture(
    Math.round((height * INNER.width) / INNER.length),
    height,
    (ctx, w, h) => paintBoard(ctx, w, h, tones),
    [tones],
  );
  const metal = useBrushed();
  return (
    <group>
      <mesh geometry={board} rotation-x={FLAT} position-y={0.002} castShadow receiveShadow>
        <meshStandardMaterial color={tones.mask} roughness={0.5} />
      </mesh>
      <mesh geometry={top} rotation-x={FLAT} position-y={BOARD_THICKNESS + 0.0005} receiveShadow>
        <meshPhysicalMaterial
          map={circuit}
          roughness={0.5}
          metalness={0.2}
          clearcoat={0.35}
          clearcoatRoughness={0.4}
        />
      </mesh>
      {PARTS.map(([x, z, width, depth, tall, kind], index) => (
        <RoundedBox
          key={index}
          args={[width, tall, depth]}
          radius={Math.min(0.004, tall * 0.3)}
          smoothness={3}
          position={[x, BOARD_THICKNESS + tall / 2, z]}
          castShadow
          receiveShadow
        >
          {kind === "shield" ? (
            <meshStandardMaterial color={colors.metal} metalness={1} roughness={0.36} {...metal} normalScale={GRAIN} />
          ) : kind === "gold" ? (
            <meshStandardMaterial color={tones.gold} metalness={1} roughness={0.3} />
          ) : (
            <meshPhysicalMaterial color={colors.chip} roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.3} />
          )}
        </RoundedBox>
      ))}
      {LENSES.map(([x, z, radius], index) => (
        <group key={index} position={[x, BOARD_THICKNESS, z]}>
          <RoundedBox args={[radius * 2.5, 0.016, radius * 2.5]} radius={0.004} smoothness={3} position-y={0.008} castShadow>
            <meshStandardMaterial color="#15161a" roughness={0.5} metalness={0.4} />
          </RoundedBox>
          <mesh position-y={0.019} castShadow>
            <cylinderGeometry args={[radius, radius * 1.04, 0.007, 40]} />
            <meshStandardMaterial color={colors.metal} metalness={1} roughness={0.22} />
          </mesh>
          {/* The lens: dark glass with a tint of the main colour deep inside. */}
          <mesh position-y={0.0232} rotation-x={FLAT}>
            <circleGeometry args={[radius * 0.78, 40]} />
            <meshPhysicalMaterial
              color={mix(palette.primary, "#020308", 0.86)}
              roughness={0.04}
              metalness={0.4}
              clearcoat={1}
              clearcoatRoughness={0.02}
              envMapIntensity={1.8}
            />
          </mesh>
          <mesh position-y={0.0236} rotation-x={FLAT}>
            <ringGeometry args={[radius * 0.3, radius * 0.36, 32]} />
            <meshStandardMaterial color={mix(palette.primary, "#ffffff", 0.3)} roughness={0.3} metalness={0.6} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

// --- Bateria --------------------------------------------------------------------

const Bateria = memo(function Bateria({ palette, colors, fonts, brand, lang, detail }: LayerProps) {
  const height = Math.round(1024 * detail);
  const label = useCanvasTexture(
    Math.round((height * BATTERY.width) / BATTERY.length),
    height,
    (ctx, w, h) => paintBattery(ctx, w, h, palette, fonts, brand, lang, colors.part),
    [palette, fonts, brand, lang, colors.part],
  );
  const tall = THICKNESS.bateria;
  return (
    <group position={[BATTERY.x, 0, BATTERY.z]}>
      <RoundedBox
        args={[BATTERY.width, tall, BATTERY.length]}
        radius={0.011}
        smoothness={4}
        position-y={tall / 2}
        castShadow
        receiveShadow
      >
        <meshPhysicalMaterial color={colors.part} roughness={0.3} clearcoat={0.6} clearcoatRoughness={0.25} />
      </RoundedBox>
      <mesh rotation-x={FLAT} position-y={tall + 0.0006}>
        <planeGeometry args={[BATTERY.width - 0.03, BATTERY.length - 0.03]} />
        <meshPhysicalMaterial map={label} roughness={0.32} clearcoat={0.7} clearcoatRoughness={0.2} />
      </mesh>
      {/* Its connector, towards the board, and the tab it is pulled out by. */}
      <RoundedBox
        args={[0.11, 0.006, 0.05]}
        radius={0.002}
        smoothness={2}
        position={[-0.1, tall * 0.5, -BATTERY.length / 2 - 0.018]}
        castShadow
      >
        <meshStandardMaterial color="#e2b64c" metalness={1} roughness={0.3} />
      </RoundedBox>
      <mesh rotation-x={FLAT} position={[0.08, tall + 0.0012, BATTERY.length / 2 - 0.06]}>
        <planeGeometry args={[0.16, 0.07]} />
        <meshStandardMaterial color={palette.primary} roughness={0.5} />
      </mesh>
    </group>
  );
});

// --- Bobina ---------------------------------------------------------------------

/** The wireless-charging coil: turns of copper on a sheet of graphite. */
const Bobina = memo(function Bobina() {
  const sheet = useGeometry(() => plate(MIDPLATE, 0.003, 0.0008), []);
  return (
    <group>
      <mesh geometry={sheet} rotation-x={FLAT} position-y={0.0008} castShadow receiveShadow>
        <meshStandardMaterial color="#1b1c20" roughness={0.75} metalness={0.2} />
      </mesh>
      {Array.from({ length: COIL.rings }, (_, index) => (
        <mesh key={index} rotation-x={FLAT} position={[0, 0.003 + COIL.tube, COIL.z]} castShadow>
          <torusGeometry args={[COIL.from + index * COIL.step, COIL.tube, 10, 96]} />
          <meshStandardMaterial color="#d08046" metalness={1} roughness={0.28} />
        </mesh>
      ))}
      {/* Its two leads, up to the board. */}
      {[-0.012, 0.012].map((x) => (
        <mesh key={x} position={[x, 0.0045, COIL.z - COIL.from - 0.16]} castShadow>
          <boxGeometry args={[0.008, 0.003, 0.32]} />
          <meshStandardMaterial color="#d08046" metalness={1} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
});

// --- Tapa -----------------------------------------------------------------------

/** The shell: the back of the device and the walls everything else sits inside. */
export const Shell = memo(function Shell({ colors, height }: { colors: LayerColors; height: number }) {
  const floor = useGeometry(() => plate(SHELL_FLOOR, THICKNESS.tapa, 0.005), []);
  const wall = useGeometry(() => plate(SHELL_WALL, height, 0.006), [height]);
  const liner = useGeometry(() => plate(OUTLINE, 0.003, 0.0006), []);
  const metal = useBrushed();
  return (
    <group>
      <mesh geometry={floor} rotation-x={FLAT} position-y={0.005} castShadow receiveShadow>
        <meshStandardMaterial color={colors.body} metalness={0.75} roughness={0.42} {...metal} normalScale={GRAIN} />
      </mesh>
      <mesh geometry={wall} rotation-x={FLAT} position-y={0.006} castShadow receiveShadow>
        {/* Anodised and smooth: the brushing is only seen on its flat back. */}
        <meshStandardMaterial color={colors.body} metalness={0.8} roughness={0.3} />
      </mesh>
      {/* The cavity is machined, not anodised: darker than the outside. */}
      <mesh geometry={liner} rotation-x={FLAT} position-y={THICKNESS.tapa - 0.0015} receiveShadow>
        <meshStandardMaterial
          color={mix(colors.body, "#0e1014", 0.62)}
          metalness={0.85}
          roughness={0.46}
          {...metal}
          normalScale={GRAIN}
        />
      </mesh>
      {/* Ribs across it: what the battery and the board are screwed to. */}
      {[-0.42, -0.1, 0.36].map((z) => (
        <mesh key={z} position={[0, THICKNESS.tapa + 0.003, z]} receiveShadow>
          <boxGeometry args={[INNER.width - 0.02, 0.005, 0.012]} />
          <meshStandardMaterial color={mix(colors.body, "#0e1014", 0.45)} metalness={0.85} roughness={0.4} />
        </mesh>
      ))}
      {/* The buttons on its right side. */}
      {[-0.34, -0.14].map((z, index) => (
        <RoundedBox
          key={z}
          args={[0.012, height * 0.42, index === 0 ? 0.11 : 0.2]}
          radius={0.004}
          smoothness={3}
          position={[DEVICE.width / 2 + 0.003, height * 0.52, z]}
        >
          <meshStandardMaterial color={colors.body} metalness={0.8} roughness={0.3} />
        </RoundedBox>
      ))}
    </group>
  );
});

/** One layer of the device, by its kind. */
export const Layer = memo(function Layer(props: LayerProps) {
  switch (props.tipo) {
    case "cristal":
      return <Cristal {...props} />;
    case "pantalla":
      return <Pantalla {...props} />;
    case "marco":
      return <Marco {...props} />;
    case "placa":
      return <Placa {...props} />;
    case "bateria":
      return <Bateria {...props} />;
    case "bobina":
      return <Bobina />;
    default:
      return <Shell colors={props.colors} height={props.shellHeight} />;
  }
});
