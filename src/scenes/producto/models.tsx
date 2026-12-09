"use client";

import { RoundedBox } from "@react-three/drei";
import { memo, useEffect, useLayoutEffect, useMemo, type RefObject } from "react";
import { Path, RepeatWrapping, Shape, Vector2, type MeshPhysicalMaterial } from "three";
import { mix } from "../../formats/palette";
import type { ProductoKind } from "../../formats/producto";
import { PRODUCTO_SCREEN_ON } from "../../timelines/producto";
import { useCanvasTexture } from "../parts/canvasTexture";
import { brushedMetal, disposeMaps } from "../parts/textures";
import { paintBack, paintLabel, paintScreen, paintSide, type Brand } from "./artwork";
import { Droplets } from "./dressing";

/**
 * The three products of the "producto" format, built from primitives. Each
 * stands on y = 0 with its front towards +z, about 1.2 units tall. Their
 * artwork is painted by ./artwork.ts — there is no model or image file.
 */

type ModelProps = {
  brand: Brand;
  /** 1 = full-size artwork (videos), 0.5 = half (phones, slow machines). */
  detail: number;
};

const TAU = Math.PI * 2;
const profile = (points: [number, number][]) => points.map(([x, y]) => new Vector2(x, y));

const roundedRect = (width: number, height: number, radius: number): Shape => {
  const shape = new Shape();
  const x = width / 2;
  const y = height / 2;
  const r = Math.min(radius, x, y);
  shape.moveTo(-x + r, -y);
  shape.lineTo(x - r, -y);
  shape.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(x, y - r);
  shape.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-x + r, y);
  shape.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-x, -y + r);
  shape.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return shape;
};

const ALUMINIUM = { color: "#dfe3e8", metalness: 1, roughness: 0.3 } as const;
const TURNED = new Vector2(0.35, 0.35);
/** Printed surfaces: ink under a thin varnish. */
const PRINT = { roughness: 0.34, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.14 } as const;

// --- Lata -------------------------------------------------------------------

const CAN_R = 0.33;
const CAN_LABEL = { bottom: 0.07, top: 1.0 };
/** Profiles go bottom → top: that is what gives the lathe outward faces. */
const CAN_BASE = profile([
  [0.001, 0.03],
  [0.2, 0.028],
  [0.25, 0],
  [0.274, 0],
  [0.302, 0.016],
  [CAN_R * 0.994, 0.05],
  [CAN_R, CAN_LABEL.bottom],
]);
const CAN_SHOULDER = profile([
  [CAN_R, CAN_LABEL.top],
  [CAN_R * 0.992, 1.03],
  [0.306, 1.085],
  [0.281, 1.118],
  [0.272, 1.128],
]);
const CAN_RIM = profile([
  [0.272, 1.128],
  [0.279, 1.142],
  [0.283, 1.152],
  [0.279, 1.159],
  [0.271, 1.159],
  [0.266, 1.15],
  [0.262, 1.138],
]);
/** The lid itself: flat, so it gets a duller finish than the rim (a flat mirror shows one colour). */
const CAN_LID_DISC = profile([
  [0.262, 1.138],
  [0.2, 1.136],
  [0.001, 1.136],
]);

/** The pull tab: a stamped tongue with its finger hole, riveted to the lid. */
const CAN_LID = 1.136;
const CAN_TAB = (() => {
  const shape = roundedRect(0.1, 0.2, 0.046);
  const hole = new Path();
  hole.absellipse(0, 0.046, 0.027, 0.036, 0, TAU, true);
  shape.holes.push(hole);
  return shape;
})();
const CAN_TAB_EXTRUDE = {
  depth: 0.005,
  bevelEnabled: true,
  bevelThickness: 0.002,
  bevelSize: 0.002,
  bevelSegments: 2,
  curveSegments: 20,
};

/** Bare aluminium, turned on a lathe: fine rings that break up its highlights. */
const useTurnedMetal = () => {
  const maps = useMemo(() => {
    const created = brushedMetal(3);
    for (const texture of [created.roughnessMap, created.normalMap]) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.set(1, 3);
    }
    return created;
  }, []);
  useEffect(() => () => disposeMaps(maps), [maps]);
  return maps;
};

type LataProps = ModelProps & {
  /** Cold from the fridge: covered in drops. */
  wet?: boolean;
};

export const Lata = memo(function Lata({ brand, detail, wet = false }: LataProps) {
  const height = CAN_LABEL.top - CAN_LABEL.bottom;
  const metal = useTurnedMetal();
  const width = Math.round(4096 * detail);
  const label = useCanvasTexture(
    width,
    Math.round((width * height) / (TAU * CAN_R)),
    (ctx, w, h) => paintLabel(ctx, w, h, brand, true),
    [brand],
  );

  return (
    <group>
      {/* The sheet's centre (u = 0.5) is the front: turn it towards +z. */}
      <mesh position-y={(CAN_LABEL.top + CAN_LABEL.bottom) / 2} rotation-y={Math.PI} castShadow>
        <cylinderGeometry args={[CAN_R, CAN_R, height, 128, 1, true]} />
        <meshPhysicalMaterial map={label} {...PRINT} />
      </mesh>
      <mesh castShadow>
        <latheGeometry args={[CAN_SHOULDER, 128]} />
        <meshPhysicalMaterial color={brand.palette.primary} {...PRINT} />
      </mesh>
      <mesh castShadow>
        <latheGeometry args={[CAN_RIM, 128]} />
        <meshStandardMaterial {...ALUMINIUM} {...metal} normalScale={TURNED} />
      </mesh>
      <mesh>
        <latheGeometry args={[CAN_LID_DISC, 96]} />
        <meshStandardMaterial {...ALUMINIUM} {...metal} normalScale={TURNED} roughness={0.62} envMapIntensity={0.55} />
      </mesh>
      <mesh castShadow>
        <latheGeometry args={[CAN_BASE, 128]} />
        <meshStandardMaterial {...ALUMINIUM} {...metal} normalScale={TURNED} />
      </mesh>
      {/* The lid's furniture: the score of the opening, the tab and its rivet. */}
      <mesh position={[0, CAN_LID + 0.0006, 0.13]} rotation-x={-Math.PI / 2} scale={[1, 0.78, 1]}>
        <torusGeometry args={[0.074, 0.0032, 8, 56]} />
        <meshStandardMaterial {...ALUMINIUM} color="#aab0b8" />
      </mesh>
      <mesh position={[0, CAN_LID + 0.004, -0.045]} rotation-x={-Math.PI / 2} castShadow>
        <extrudeGeometry args={[CAN_TAB, CAN_TAB_EXTRUDE]} />
        <meshStandardMaterial {...ALUMINIUM} roughness={0.22} />
      </mesh>
      <mesh position={[0, CAN_LID + 0.006, 0.03]}>
        <cylinderGeometry args={[0.017, 0.019, 0.012, 24]} />
        <meshStandardMaterial {...ALUMINIUM} roughness={0.2} />
      </mesh>
      {wet ? (
        <Droplets
          radius={CAN_R + 0.0004}
          from={CAN_LABEL.bottom + 0.03}
          to={CAN_LABEL.top - 0.02}
          count={detail >= 1 ? 460 : 200}
        />
      ) : null}
      {/* Pull tab */}
      <group position={[0, 1.142, 0.07]}>
        <mesh rotation-x={-Math.PI / 2} scale={[1, 1.5, 0.42]}>
          <torusGeometry args={[0.042, 0.012, 12, 40]} />
          <meshStandardMaterial {...ALUMINIUM} roughness={0.34} />
        </mesh>
        <mesh position={[0, 0.001, -0.095]}>
          <cylinderGeometry args={[0.022, 0.022, 0.012, 24]} />
          <meshStandardMaterial {...ALUMINIUM} roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
});

// --- Caja -------------------------------------------------------------------

const BOX = { width: 0.74, height: 1.1, depth: 0.4, radius: 0.022 };
/** The printed panels stop short of the rounded edges. */
const BOX_INSET = 0.024;
const CARD = { roughness: 0.5, metalness: 0, clearcoat: 0.4, clearcoatRoughness: 0.35 } as const;

export const Caja = memo(function Caja({ brand, detail }: ModelProps) {
  const faceW = BOX.width - BOX_INSET * 2;
  const faceH = BOX.height - BOX_INSET * 2;
  const sideW = BOX.depth - BOX_INSET * 2;
  const pixels = Math.round(2048 * detail);

  const front = useCanvasTexture(
    Math.round((pixels * faceW) / faceH),
    pixels,
    (ctx, w, h) => paintLabel(ctx, w, h, brand, false),
    [brand],
  );
  const back = useCanvasTexture(
    Math.round((pixels * faceW) / faceH / 2),
    pixels / 2,
    (ctx, w, h) => paintBack(ctx, w, h, brand),
    [brand],
  );
  const side = useCanvasTexture(
    Math.round((pixels * sideW) / faceH / 2),
    pixels / 2,
    (ctx, w, h) => paintSide(ctx, w, h, brand),
    [brand],
  );

  const lift = 0.0008;
  return (
    <group position-y={BOX.height / 2}>
      <RoundedBox args={[BOX.width, BOX.height, BOX.depth]} radius={BOX.radius} smoothness={5} castShadow>
        <meshPhysicalMaterial color={brand.palette.primary} {...CARD} />
      </RoundedBox>
      <mesh position-z={BOX.depth / 2 + lift}>
        <planeGeometry args={[faceW, faceH]} />
        <meshPhysicalMaterial map={front} {...CARD} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      <mesh position-z={-BOX.depth / 2 - lift} rotation-y={Math.PI}>
        <planeGeometry args={[faceW, faceH]} />
        <meshPhysicalMaterial map={back} {...CARD} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {[1, -1].map((dir) => (
        <mesh key={dir} position-x={dir * (BOX.width / 2 + lift)} rotation-y={(dir * Math.PI) / 2}>
          <planeGeometry args={[sideW, faceH]} />
          <meshPhysicalMaterial map={side} {...CARD} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
    </group>
  );
});

// --- Móvil ------------------------------------------------------------------

const PHONE = { width: 0.59, height: 1.22, corner: 0.096 };
const PHONE_DEPTH = 0.05;
const PHONE_BEVEL = 0.012;
/** z of the flat front face once the body is centred. */
const PHONE_FRONT = PHONE_DEPTH / 2 + PHONE_BEVEL;
const SCREEN = { width: PHONE.width - 0.044, height: PHONE.height - 0.044 };

const PHONE_BODY = roundedRect(PHONE.width, PHONE.height, PHONE.corner);
const PHONE_GLASS = roundedRect(PHONE.width - 0.02, PHONE.height - 0.02, PHONE.corner - 0.008);
const PHONE_SCREEN = roundedRect(SCREEN.width, SCREEN.height, PHONE.corner - 0.02);
const PHONE_ISLAND = roundedRect(0.25, 0.27, 0.06);
const PHONE_EXTRUDE = {
  depth: PHONE_DEPTH,
  bevelEnabled: true,
  bevelThickness: PHONE_BEVEL,
  bevelSize: PHONE_BEVEL,
  bevelOffset: -PHONE_BEVEL,
  bevelSegments: 6,
  curveSegments: 24,
};
const ISLAND_EXTRUDE = {
  depth: 0.008,
  bevelEnabled: true,
  bevelThickness: 0.004,
  bevelSize: 0.004,
  bevelOffset: -0.004,
  bevelSegments: 3,
  curveSegments: 16,
};

type MovilProps = ModelProps & {
  pantalla: string;
  screenImage: HTMLImageElement | null;
  /** The timeline switches the screen on through this material. */
  screen: RefObject<MeshPhysicalMaterial | null>;
};

export const Movil = memo(function Movil({ brand, detail, pantalla, screenImage, screen }: MovilProps) {
  const pixels = Math.round(2048 * detail);
  const picture = useCanvasTexture(
    Math.round((pixels * SCREEN.width) / SCREEN.height),
    pixels,
    (ctx, w, h) => paintScreen(ctx, w, h, brand, pantalla, screenImage),
    [brand, pantalla, screenImage],
  );
  // A shape's UVs are its coordinates in scene units: map them to 0–1.
  useLayoutEffect(() => {
    picture.repeat.set(1 / SCREEN.width, 1 / SCREEN.height);
    picture.offset.set(0.5, 0.5);
  }, [picture]);

  const body = mix(brand.palette.primary, "#8a9099", 0.3);

  return (
    <group position-y={PHONE.height / 2}>
      <mesh position-z={-PHONE_DEPTH / 2} castShadow>
        <extrudeGeometry args={[PHONE_BODY, PHONE_EXTRUDE]} />
        <meshStandardMaterial color={body} metalness={0.9} roughness={0.32} />
      </mesh>

      {/* Front glass, then the lit picture a hair above it. */}
      <mesh position-z={PHONE_FRONT + 0.0004}>
        <shapeGeometry args={[PHONE_GLASS, 24]} />
        <meshPhysicalMaterial color="#040506" roughness={0.07} metalness={0} />
      </mesh>
      <mesh position-z={PHONE_FRONT + 0.0009}>
        <shapeGeometry args={[PHONE_SCREEN, 24]} />
        <meshPhysicalMaterial
          ref={screen}
          color="#000000"
          emissive="#ffffff"
          emissiveMap={picture}
          emissiveIntensity={PRODUCTO_SCREEN_ON}
          roughness={0.07}
          metalness={0}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      <mesh position={[0, PHONE.height / 2 - 0.052, PHONE_FRONT + 0.0014]}>
        <circleGeometry args={[0.0105, 24]} />
        <meshBasicMaterial color="#000000" />
      </mesh>

      {/* Side buttons */}
      <mesh position={[PHONE.width / 2 + 0.002, 0.2, 0]}>
        <boxGeometry args={[0.008, 0.17, 0.022]} />
        <meshStandardMaterial color={body} metalness={0.9} roughness={0.32} />
      </mesh>
      {[0.3, 0.14].map((y) => (
        <mesh key={y} position={[-PHONE.width / 2 - 0.002, y, 0]}>
          <boxGeometry args={[0.008, 0.1, 0.022]} />
          <meshStandardMaterial color={body} metalness={0.9} roughness={0.32} />
        </mesh>
      ))}

      {/* Camera island on the back */}
      <group position={[0.145, PHONE.height / 2 - 0.185, -PHONE_FRONT]} rotation-y={Math.PI}>
        <mesh>
          <extrudeGeometry args={[PHONE_ISLAND, ISLAND_EXTRUDE]} />
          <meshStandardMaterial color={mix(body, "#000000", 0.18)} metalness={0.9} roughness={0.28} />
        </mesh>
        {[
          [-0.055, 0.058],
          [0.055, -0.058],
        ].map(([x, y]) => (
          <group key={x} position={[x, y, 0.013]}>
            <mesh rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.046, 0.046, 0.012, 40]} />
              <meshPhysicalMaterial color="#07090c" roughness={0.05} metalness={0.3} clearcoat={1} />
            </mesh>
            <mesh position-z={0.004}>
              <torusGeometry args={[0.047, 0.005, 10, 40]} />
              <meshStandardMaterial {...ALUMINIUM} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
});

/** Size of each product: how tall it is and how far its side and its front are from its axis. */
export const PRODUCT_SHAPE: Record<ProductoKind, { height: number; half: number; front: number }> = {
  lata: { height: 1.159, half: CAN_R, front: CAN_R },
  caja: { height: BOX.height, half: BOX.width / 2, front: BOX.depth / 2 },
  movil: { height: PHONE.height, half: PHONE.width / 2, front: PHONE_FRONT },
};
