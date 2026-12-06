"use client";

import { useThree } from "@react-three/fiber";
import { memo, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import {
  Color,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
} from "three";
import { mix, postFor } from "../formats/palette";
import type { Palette } from "../formats/types";
import type { ProductoKind } from "../formats/producto";
import { createRandom } from "../lib/prng";
import type { ProductoThree } from "../timelines/producto";
import { CameraRig, framedDistance } from "./parts/CameraRig";
import { PostFX, usePostFXRefs } from "./parts/PostFX";
import { StudioLights } from "./parts/StudioLights";
import {
  canvasFont,
  paintSpot,
  useCanvasFonts,
  useCanvasImage,
  useCanvasTexture,
} from "./parts/canvasTexture";
import { isFile, type Brand, type Fonts } from "./producto/artwork";
import { Caja, Lata, Movil } from "./producto/models";
import { defaultResolveAsset, type SceneProps } from "./types";

/**
 * Producto — the scene of the "producto" format.
 *
 * A can, a box or a phone on a low plinth in a small studio: a disc of colour
 * behind, a floor that fades into the background and a few beads floating
 * around. Everything is procedural; the label and the screen are painted from
 * the brand's name, tagline and symbol (src/scenes/producto/artwork.ts).
 *
 * DECLARATIVE: it draws the resting pose. Movement comes from
 * `buildProducto(tl, refs)` in src/timelines/producto.ts. No useFrame() here.
 */

export type ProductoParams = {
  /** Which object. */
  producto: ProductoKind;
  /** Brand name, printed on the label or shown on the screen. */
  nombre: string;
  /** Small line under the name. */
  eslogan: string;
  /** Small print at the foot (quantity, edition…). */
  detalle: string;
  /** gota | rayo | hoja | estrella | onda | ninguno, or an image in /public. */
  logo: string;
  /** Phones only: inicio | tarjetas | panel, or a screenshot in /public. */
  pantalla: string;
};

export type ProductoProps = SceneProps<ProductoThree, ProductoParams>;

const FOV = 26;
/** Half the height of the tallest product, plus air. */
const BOUNDS = 0.72;
const TARGET: [number, number, number] = [0, 0.6, 0];
/** A slightly high camera: the top of the product and the plinth are seen. */
const ANGLE: [number, number] = [-0.1, 0];
const DEFAULT_FILL: [number, number] = [0.8, 0.4];

/** Footprint of each product's shadow on the plinth: [width, depth]. */
const SHADOW: Record<ProductoKind, [number, number]> = {
  lata: [1.02, 1.02],
  caja: [1.22, 0.86],
  movil: [1.0, 0.36],
};

const PLINTH = [
  [0.001, -0.16],
  [0.64, -0.16],
  [0.64, -0.014],
  [0.626, 0],
  [0.001, 0],
].map(([x, y]) => new Vector2(x, y));

type BeadsProps = {
  groupRef: RefObject<Group | null>;
  palette: Palette;
  count: number;
  /** Camera distance of the framed shot: tells where a bead is seen. */
  distance: number;
  /** How far to the left and to the right of the product beads may be seen (world units). */
  reach: [number, number];
};

/** Half the width beads leave free around the product's axis: nothing over the label. */
const PRODUCT_CLEAR = 0.5;
/**
 * With the product on the right of a 16:9 frame, the text column ends about
 * this far (world units) to the left of the product's centre.
 */
const TEXT_EDGE = 0.85;
/** Beads may sit this far past the edge of the frame, cut by it. */
const EDGE_SPILL = 0.12;

type Bead = {
  x: number;
  y: number;
  z: number;
  /** Where it is seen (across, up) and how big, measured at the product's depth. */
  seen: number;
  up: number;
  looks: number;
  size: number;
  second: boolean;
};

/**
 * Glossy beads around the product: bubbles for a drink, confetti for a box.
 *
 * They are placed by where the camera SEES them, not by where they are: that
 * is what keeps them off the label and off the text in any aspect ratio.
 */
const Beads = memo(function Beads({ groupRef, palette, count, distance, reach }: BeadsProps) {
  const mesh = useRef<InstancedMesh>(null);

  const beads = useMemo(() => {
    const random = createRandom(31);
    const [left, right] = reach;
    const room = [Math.max(0, left - PRODUCT_CLEAR), Math.max(0, right - PRODUCT_CLEAR)];
    const placed: Bead[] = [];
    for (let i = 0; i < count; i++) {
      const size = 0.02 + Math.pow(random(), 2) * 0.055;
      // A few tries each. A bead that finds no room is left out, never piled on another.
      for (let attempt = 0; attempt < 16; attempt++) {
        // Sides in proportion to their room, so the narrow one is not crowded.
        const side = random() * (room[0] + room[1]) < room[0] ? 0 : 1;
        const free = room[side] - size * 2;
        const seen = (side === 0 ? -1 : 1) * (PRODUCT_CLEAR + size + random() * Math.max(0, free));
        // Low enough to stay clear of a title above once they have risen.
        const y = -0.05 + random() * 0.85;
        // From well behind the product to a little in front of it.
        const z = -1.1 + random() * 1.9;
        // `seen` is measured at the product's depth: a near bead sits closer to
        // the axis than it looks, looks bigger than it is, and (the camera
        // looks down a little) lower than a far one at the same height.
        const depth = (distance - z) / distance;
        const looks = size / depth;
        const up = (y - TARGET[1] + z * ANGLE[0]) / depth;
        const crowded = placed.some(
          (other) => Math.hypot(other.seen - seen, other.up - up) < other.looks + looks + 0.1,
        );
        if (free <= 0 || crowded) continue;
        placed.push({ x: seen * depth, y, z, seen, up, looks, size, second: i % 3 !== 0 });
        break;
      }
    }
    return placed;
  }, [count, distance, reach]);

  useLayoutEffect(() => {
    const instanced = mesh.current;
    if (!instanced) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    const scale = new Vector3();
    const position = new Vector3();
    // A lighter tint: the main colour itself would vanish against the disc.
    const first = new Color(mix(palette.primary, "#ffffff", 0.45));
    const second = new Color(palette.secondary);
    beads.forEach((bead, i) => {
      position.set(bead.x, bead.y, bead.z);
      scale.setScalar(bead.size);
      instanced.setMatrixAt(i, matrix.compose(position, rotation, scale));
      instanced.setColorAt(i, bead.second ? second : first);
    });
    instanced.instanceMatrix.needsUpdate = true;
    if (instanced.instanceColor) instanced.instanceColor.needsUpdate = true;
  }, [beads, palette]);

  return (
    <group ref={groupRef}>
      <instancedMesh
        key={beads.length}
        ref={mesh}
        args={[undefined, undefined, beads.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 28, 28]} />
        <meshPhysicalMaterial roughness={0.2} metalness={0} clearcoat={1} clearcoatRoughness={0.12} />
      </instancedMesh>
    </group>
  );
});

export const Producto = memo(function Producto({
  palette,
  look,
  refs,
  onReady,
  placement,
  fill = DEFAULT_FILL,
  quality = "high",
  resolveAsset = defaultResolveAsset,
  params,
}: ProductoProps) {
  const { producto, nombre, eslogan, detalle, logo, pantalla } = params;

  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);

  const cameraOrbit = useRef<Group>(null);
  const cameraDolly = useRef<Group>(null);
  const product = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);
  const shadowMaterial = useRef<MeshBasicMaterial>(null);
  const beads = useRef<Group>(null);
  const screen = useRef<MeshPhysicalMaterial>(null);
  const fx = usePostFXRefs();

  // The artwork is drawn on a canvas, which does not wait for web fonts or
  // images by itself: suspend until they are ready.
  const fonts = useMemo<Fonts>(
    () => ({
      display: canvasFont("--font-mf-display", "Impact, sans-serif"),
      sans: canvasFont("--font-mf-sans", "system-ui, sans-serif"),
      mono: canvasFont("--font-mf-mono", "monospace"),
    }),
    [],
  );
  useCanvasFonts([
    `800 80px ${fonts.display}`,
    `500 40px ${fonts.sans}`,
    `600 40px ${fonts.sans}`,
    `500 40px ${fonts.mono}`,
  ]);
  const logoImage = useCanvasImage(isFile(logo) ? resolveAsset(logo.trim()) : null);
  const screenImage = useCanvasImage(
    producto === "movil" && isFile(pantalla) ? resolveAsset(pantalla.trim()) : null,
  );

  const brand = useMemo<Brand>(
    () => ({ nombre, eslogan, detalle, logo: logo.trim().toLowerCase(), logoImage, palette, fonts }),
    [nombre, eslogan, detalle, logo, logoImage, palette, fonts],
  );

  const spot = useCanvasTexture(256, 256, paintSpot, [], "data");

  const distance = useMemo(
    () => framedDistance(FOV, BOUNDS, fill, size.width / Math.max(1, size.height)),
    [fill, size],
  );

  // What the camera sees to each side of the product, at the product's depth.
  const reach = useMemo<[number, number]>(() => {
    const half = distance * Math.tan((FOV * Math.PI) / 360) * (size.width / Math.max(1, size.height));
    const shift = (placement?.[0] ?? 0) * half;
    // A product pushed to the right shares the frame with text on its left.
    const textLeft = shift > half * 0.2;
    return [textLeft ? TEXT_EDGE : half + shift + EDGE_SPILL, half - shift + EDGE_SPILL];
  }, [distance, size, placement]);

  // Hand the animatable objects to whoever builds the timeline.
  useLayoutEffect(() => {
    if (
      !product.current ||
      !shadow.current ||
      !shadowMaterial.current ||
      !beads.current ||
      !cameraOrbit.current ||
      !cameraDolly.current
    ) {
      return;
    }
    refs.current = {
      product: product.current,
      shadow: { scale: shadow.current.scale, material: shadowMaterial.current },
      beads: beads.current,
      lights: scene.environmentRotation,
      screen: screen.current,
      cameraDistance: distance,
      cameraOrbit: cameraOrbit.current,
      cameraDolly: cameraDolly.current,
      bloom: fx.bloom.current,
      dof: fx.dof.current,
      grain: fx.grain.current,
    };
    onReady?.();
    return () => {
      refs.current = null;
      scene.environmentRotation.set(0, 0, 0);
    };
    // `quality`, `look`, `palette` and the product change which objects exist.
  }, [refs, onReady, fx, scene, distance, quality, look, palette, producto]);

  const post = useMemo(() => postFor(look.post, palette), [look.post, palette]);
  const detail = quality === "max" || quality === "high" ? 1 : 0.5;
  const tint = useMemo(
    () => ({
      disc: mix(palette.background, palette.primary, 0.22),
      floor: mix(palette.background, palette.primary, 0.12),
      plinth: mix(palette.background, palette.primary, 0.42),
    }),
    [palette],
  );
  const [shadowWidth, shadowDepth] = SHADOW[producto];

  return (
    <>
      <color attach="background" args={[palette.background]} />

      <CameraRig
        orbit={cameraOrbit}
        dolly={cameraDolly}
        fov={FOV}
        bounds={BOUNDS}
        target={TARGET}
        angle={ANGLE}
        placement={placement}
        fill={fill}
      />

      <StudioLights lighting={look.lighting} palette={palette} resolveAsset={resolveAsset} />

      {/* Set: a disc of colour behind, a floor that melts away, the plinth. */}
      <mesh position={[0, 0.74, -1.5]}>
        <circleGeometry args={[1.08, 128]} />
        <meshBasicMaterial color={tint.disc} />
      </mesh>
      <mesh position-y={-0.16} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[6, 96]} />
        {/* Unlit, like the disc: a pool of colour that does not change as the lights turn. */}
        <meshBasicMaterial color={tint.floor} alphaMap={spot} transparent />
      </mesh>
      <mesh>
        <latheGeometry args={[PLINTH, 128]} />
        <meshPhysicalMaterial
          color={tint.plinth}
          roughness={0.38}
          metalness={0}
          clearcoat={0.5}
          clearcoatRoughness={0.3}
        />
      </mesh>
      {/* The plinth's own shadow on the floor, then the product's on the plinth. */}
      <mesh position-y={-0.158} rotation-x={-Math.PI / 2} scale={[2.3, 2.3, 1]}>
        <planeGeometry />
        <meshBasicMaterial color="#000000" alphaMap={spot} transparent opacity={0.4} depthWrite={false} />
      </mesh>
      <group position-y={0.002} rotation-x={-Math.PI / 2} scale={[shadowWidth, shadowDepth, 1]}>
        <mesh ref={shadow}>
          <planeGeometry />
          <meshBasicMaterial
            ref={shadowMaterial}
            color="#000000"
            alphaMap={spot}
            transparent
            opacity={1}
            depthWrite={false}
          />
        </mesh>
      </group>

      <Beads
        groupRef={beads}
        palette={palette}
        count={quality === "low" ? 8 : 14}
        distance={distance}
        reach={reach}
      />

      <group ref={product}>
        {producto === "caja" ? (
          <Caja brand={brand} detail={detail} />
        ) : producto === "movil" ? (
          <Movil
            brand={brand}
            detail={detail}
            pantalla={pantalla.trim().toLowerCase()}
            screenImage={screenImage}
            screen={screen}
          />
        ) : (
          <Lata brand={brand} detail={detail} />
        )}
      </group>

      <PostFX post={post} quality={quality} focusTarget={TARGET} fx={fx} />
    </>
  );
});
