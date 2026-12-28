"use client";

import { useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  type DirectionalLight,
  type Group,
  type MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type RectAreaLight,
} from "three";
import { mix, postFor } from "../formats/palette";
import type { ProductoKind } from "../formats/producto";
import type { Lang } from "../i18n/lang";
import { createRandom } from "../lib/prng";
import type { ProductoCube, ProductoThree } from "../timelines/producto";
import type { Shot, ShotCameraHandle } from "../timelines/shared";
import { Anchor } from "./parts/Anchor";
import { ContactShadow } from "./parts/ContactShadow";
import { Field, createClock, type Place } from "./parts/Field";
import { GlowMaterial } from "./parts/Glow";
import { LightTube } from "./parts/LightTube";
import { MirrorFloor } from "./parts/MirrorFloor";
import { PostFX, usePostFXRefs } from "./parts/PostFX";
import { ShotCamera } from "./parts/ShotCamera";
import { SkyDome } from "./parts/SkyDome";
import { StudioLights } from "./parts/StudioLights";
import {
  canvasFont,
  paintSpot,
  useCanvasFonts,
  useCanvasImage,
  useCanvasTexture,
} from "./parts/canvasTexture";
import { distanceForHeight, distanceForWidth, frameShot } from "./parts/framing";
import { AreaLight, SunLight, type Dimmer } from "./parts/lights";
import { disposeMaps, glaze } from "./parts/textures";
import { isFile, type Brand, type Fonts } from "./producto/artwork";
import { IceCube, layoutCubes } from "./producto/dressing";
import { Caja, Lata, Movil, PRODUCT_SHAPE } from "./producto/models";
import { defaultResolveAsset, type SceneProps } from "./types";

/**
 * Producto — the scene of the "producto" format.
 *
 * A can, a box or a phone in a dark studio: a polished floor that mirrors it,
 * two light tubes standing behind (the rim lights, in shot), a soft box on
 * the label, a pool of light on the back wall and, for the last shot, ice (or
 * acrylic blocks) dropped around it. Everything is procedural; the label and
 * the screen are painted from the brand's name, tagline and symbol
 * (src/scenes/producto/artwork.ts).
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
  /** Language of what else the screen says. */
  idioma: Lang;
};

export type ProductoProps = SceneProps<ProductoThree, ProductoParams>;

type Vec = [number, number, number];

const QUARTER = -Math.PI / 2;
const FLOOR_SIZE = 26;
/** Strength of the soft box and of the light that casts the shadows, once on. */
const KEY_ON = 3.4;
const SUN_ON = 1.1;
const CUBE_SHADOW = 0.55;
const MOTES = 54;

/** The same shot a step closer: the slow push the video ends on. */
const closeOf = (shot: Shot): Shot => ({
  ...shot,
  position: [
    shot.position[0] + (shot.target[0] - shot.position[0]) * 0.06,
    shot.position[1] - 0.02,
    shot.position[2] + (shot.target[2] - shot.position[2]) * 0.06,
  ],
  fov: shot.fov - 0.5,
});

export const Producto = memo(function Producto({
  palette,
  look,
  refs,
  onReady,
  quality = "high",
  resolveAsset = defaultResolveAsset,
  anchors,
  params,
}: ProductoProps) {
  const { producto, nombre, eslogan, detalle, logo, pantalla, idioma } = params;

  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);
  const tall = aspect < 1;

  const camera = useRef<ShotCameraHandle | null>(null);
  const product = useRef<Group>(null);
  const screen = useRef<MeshPhysicalMaterial>(null);
  const keyLight = useRef<RectAreaLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const tubes = useRef<(Dimmer | null)[]>([]);
  const halo = useRef<Dimmer | null>(null);
  const cubeGroups = useRef<(Group | null)[]>([]);
  const cubeShadows = useRef<(MeshBasicMaterial | null)[]>([]);
  const fx = usePostFXRefs();

  const clock = useMemo(() => createClock(8), []);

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
    () => ({ nombre, eslogan, detalle, lang: idioma, logo: logo.trim().toLowerCase(), logoImage, palette, fonts }),
    [nombre, eslogan, detalle, idioma, logo, logoImage, palette, fonts],
  );

  // --- Colours: everything comes from the video's three ---------------------------
  const tint = useMemo(() => {
    const { background, primary, secondary, light } = palette;
    // The room is a step darker than the video's background, so that the
    // lights have somewhere to shine.
    const room = light ? background : mix(background, "#000000", 0.62);
    // The pool of light behind is the brand's own colour: the product stands
    // out against it by its edges of light, not by a clash of colours.
    const glow = light ? mix(background, "#ffffff", 0.75) : mix(primary, secondary, 0.08);
    return {
      room,
      sky: light
        ? [mix(background, "#000000", 0.1), background, mix(background, "#ffffff", 0.3)]
        : [mix(room, "#000000", 0.7), room, mix(room, glow, 0.16)],
      ground: light ? mix(background, "#000000", 0.05) : mix(room, "#000000", 0.45),
      fog: light ? mix(background, "#ffffff", 0.2) : mix(room, glow, 0.1),
      floor: light ? mix(background, "#000000", 0.08) : mix(room, "#000000", 0.4),
      glow,
      warm: mix(secondary, "#ffffff", light ? 0.45 : 0.15),
      cool: mix(primary, "#ffffff", light ? 0.55 : 0.4),
      hemisphere: light ? ["#ffffff", mix(background, "#000000", 0.2)] : [mix(room, "#9fb0ff", 0.5), room],
      shadow: mix(background, "#000000", light ? 0.8 : 0.96),
      ice: mix("#eef7ff", primary, 0.08),
      block: secondary,
      // On a light background a dark speck is dirt: only light ones.
      motes: light
        ? [mix(primary, "#ffffff", 0.3), "#ffffff", mix(primary, "#ffffff", 0.7)]
        : [secondary, mix(primary, "#ffffff", 0.5), "#fff1dc"],
      // How bright things are once they are on.
      haloOn: light ? 0.3 : 0.42,
      tubeGlow: light ? 2.4 : 6.5,
      tubeLight: light ? 5 : 13,
      mirror: light ? 0.32 : 0.62,
      ambient: light ? 1.1 : 0.22,
      moteGlow: light ? 1.1 : 2.6,
      // The fittings of the tubes: dark in a dark room, pale in a pale one.
      caps: light ? mix(palette.background, "#6b6f78", 0.45) : "#1b1d22",
      light,
    };
  }, [palette]);

  const shape = PRODUCT_SHAPE[producto];
  const round = producto === "lata";

  // --- Shots: where the camera stands, for this frame's proportions -------------------
  const { shots, noteAt } = useMemo(() => {
    const { height: tallness, half, front } = shape;
    const centre: Vec = [0, tallness * 0.5, 0];

    // Almost on the floor, to one side: a dark shape with an edge of light.
    const openFov = tall ? 36 : 30;
    const open = frameShot({
      subject: [0, tallness * 0.56, 0],
      at: tall ? [0, -0.04] : [0.08, -0.08],
      azimuth: -0.6,
      height: 0.14,
      distance: tall
        ? distanceForWidth(2 * half, 0.5, openFov, aspect)
        : distanceForHeight(tallness, 0.66, openFov),
      fov: openFov,
      aspect,
      focus: [0, tallness * 0.6, 0],
      aperture: 1.2,
    });

    // Up its front: the label (or the screen) fills the frame.
    const riseFov = 26;
    const face: Vec = [0, tallness * 0.58, front];
    const rise = frameShot({
      subject: face,
      at: [0, 0],
      azimuth: 0.12,
      height: tallness * 0.62,
      distance: tall
        ? distanceForWidth(2 * half, 1.06, riseFov, aspect)
        : distanceForHeight(tallness, 1.4, riseFov),
      fov: riseFov,
      aspect,
      focus: face,
      aperture: 1.5,
    });

    // Round to one side, higher and closer still: its shoulder and its top,
    // the rest falls away. There is air above for the first note.
    const turn = 0.62;
    const point: Vec = round
      ? [Math.sin(turn) * half, tallness * 0.9, Math.cos(turn) * half]
      : [half * 0.55, tallness * 0.9, front];
    const labelFov = 24;
    const label = frameShot({
      subject: point,
      at: tall ? [-0.1, -0.1] : [-0.2, -0.16],
      azimuth: turn,
      // High enough to look into the lid.
      height: tallness * 1.42,
      distance: tall
        ? distanceForWidth(2 * half, 0.84, labelFov, aspect)
        : distanceForHeight(tallness, 1.25, labelFov),
      fov: labelFov,
      aspect,
      focus: point,
      aperture: 1.8,
    });
    // The first note hangs off the far side of the top edge, over the dark of the room.
    const edge: Vec = round
      ? [Math.sin(turn + 2.5) * half * 0.84, tallness * 0.985, Math.cos(turn + 2.5) * half * 0.84]
      : [half * 0.45, tallness, -front * 0.5];

    // The whole product with room for the title: above it in a reel, beside
    // it in 16:9.
    const wideFov = tall ? 31 : 27;
    const wide = frameShot({
      subject: centre,
      // A touch to the right in a reel: the second note needs the left.
      at: tall ? [0.08, -0.2] : [0.38, -0.08],
      azimuth: tall ? 0.1 : 0.16,
      height: tallness * 0.56,
      distance: distanceForHeight(tallness, tall ? 0.37 : 0.6, wideFov),
      fov: wideFov,
      aspect,
      focus: [0, tallness * 0.55, front],
      aperture: 0.9,
    });

    // The second note hangs off the product's side: the free one.
    const side = tall ? -1 : 1;
    const noteAt: Vec[] = [
      edge,
      [side * half * (round ? 0.96 : 1), tallness * (tall ? 0.3 : 0.74), round ? half * 0.26 : front],
    ];

    return { shots: { open, rise, label, wide, close: closeOf(wide) }, noteAt };
  }, [shape, round, aspect, tall]);

  // --- The set: tubes, ice ---------------------------------------------------------------
  const set = useMemo(() => {
    const { height: tallness, half, front } = shape;
    const reach = Math.max(half, front);
    // In a reel the title is above: the tubes stay under it.
    const tubes: { position: Vec; height: number; color: "warm" | "cool" }[] = tall
      ? [
          // Shorter than the product: seen from above they hide behind it.
          { position: [-(reach + 0.24), 0, -0.8], height: tallness * 0.94, color: "warm" },
          { position: [reach + 0.28, 0, -1.05], height: tallness * 0.72, color: "cool" },
        ]
      : [
          // Clear of the product from every side the camera looks from.
          { position: [-(reach + 0.72), 0, -0.55], height: tallness * 1.45, color: "warm" },
          { position: [reach + 0.42, 0, -1.15], height: tallness * 1.08, color: "cool" },
        ];
    return { tubes, cubes: layoutCubes(reach, tall ? 0.7 : 1) };
  }, [shape, tall]);

  // The key is two lights (the soft box and the one that casts the shadows):
  // the timeline brings them up as one.
  const key = useMemo(() => {
    let level = KEY_ON;
    return {
      get intensity() {
        return level;
      },
      set intensity(next: number) {
        level = next;
        if (keyLight.current) keyLight.current.intensity = next;
        if (sun.current) sun.current.intensity = (SUN_ON * next) / KEY_ON;
      },
    };
  }, []);

  // --- Textures ----------------------------------------------------------------------
  const spot = useCanvasTexture(256, 256, paintSpot, [], "data");
  const polish = useMemo(() => glaze(tint.light ? 0.3 : 0.5, 9), [tint.light]);
  useEffect(() => () => disposeMaps(polish), [polish]);

  // --- What moves by itself ------------------------------------------------------------
  const motes = useMemo(() => {
    const random = createRandom(19);
    return Array.from({ length: MOTES }, (_, index) => ({
      x: (random() - 0.5) * 5.6,
      y: 0.12 + random() * 2.5,
      z: -1.5 - random() * 2.8,
      size: 0.009 + random() * 0.017,
      phase: random() * Math.PI * 2,
      tint: index % 3,
      glow: 0.6 + random() * 0.8,
    }));
  }, []);
  const moteColors = useMemo(() => tint.motes.map((color) => new Color(color)), [tint]);
  const placeMote = useMemo<Place>(
    () => (index, time, object, color) => {
      const mote = motes[index];
      object.position.set(
        mote.x + Math.sin(time * 0.23 + mote.phase) * 0.14,
        mote.y + Math.sin(time * 0.31 + mote.phase * 1.7) * 0.1,
        mote.z,
      );
      // They breathe a little: never all bright at once.
      const pulse = 0.8 + 0.2 * Math.sin(time * 0.9 + mote.phase * 3.1);
      object.scale.setScalar(mote.size * pulse);
      color.copy(moteColors[mote.tint]).multiplyScalar(tint.moteGlow * mote.glow);
    },
    [motes, moteColors, tint.moteGlow],
  );

  // Hand the animatable objects to whoever builds the timeline.
  const studioOn = look.lighting.environmentIntensity;
  useLayoutEffect(() => {
    if (!camera.current || !product.current) return;
    const cubes: ProductoCube[] = [];
    for (let index = 0; index < set.cubes.length; index++) {
      const group = cubeGroups.current[index];
      if (!group) return;
      cubes.push({ group, shadow: cubeShadows.current[index] ?? null, shadowOn: CUBE_SHADOW });
    }
    key.intensity = KEY_ON;
    refs.current = {
      camera: camera.current,
      shots,
      product: product.current,
      lights: scene.environmentRotation,
      studio: scene,
      studioOn,
      key,
      keyOn: KEY_ON,
      tubes: tubes.current.filter((tube): tube is Dimmer => Boolean(tube)),
      halo: halo.current,
      screen: screen.current,
      cubes,
      clock,
      bloom: fx.bloom.current,
      dof: fx.dof.current,
      grain: fx.grain.current,
    };
    onReady?.();
    return () => {
      refs.current = null;
      scene.environmentRotation.set(0, 0, 0);
      scene.environmentIntensity = studioOn;
    };
    // `quality`, `look`, `palette` and the product change which objects exist.
  }, [refs, onReady, fx, scene, shots, set, key, clock, studioOn, quality, look, palette, producto]);

  const post = useMemo(() => postFor(look.post, palette), [look.post, palette]);
  const detail = quality === "max" || quality === "high" ? 1 : 0.5;
  const focus = shots.close.focus ?? shots.close.target;
  const aim: Vec = [0, shape.height * 0.55, 0];

  return (
    <>
      <color attach="background" args={[tint.room]} />
      <fog attach="fog" args={[tint.fog, 7, 20]} />
      <SkyDome colors={tint.sky} ground={tint.ground} horizon={0.35} radius={40} />

      <ShotCamera
        handle={camera}
        rest={shots.close}
        fx={fx}
        bokehScale={look.post.dof.bokehScale}
        near={0.05}
        far={90}
      />

      <StudioLights lighting={look.lighting} palette={palette} resolveAsset={resolveAsset} />
      <hemisphereLight args={[tint.hemisphere[0], tint.hemisphere[1], tint.ambient]} />
      {/* The key: a soft box on the label, and a light on its axis for the shadows. */}
      <AreaLight
        position={[-1.7, 2.1, 2.3]}
        target={aim}
        color="#fff4e8"
        intensity={KEY_ON}
        width={1.6}
        height={1.6}
        lightRef={keyLight}
      />
      <SunLight
        position={[-2.6, 5.4, 3.4]}
        target={[0, 0.3, 0]}
        color="#fff4e8"
        intensity={SUN_ON}
        shadowArea={1.9}
        shadowRadius={7}
        lightRef={sun}
      />

      {/* The rims, in shot: a warm tube and a cool one behind the product. */}
      {set.tubes.map((tube, index) => (
        <LightTube
          key={`${index}-${tall}`}
          position={tube.position}
          height={tube.height}
          color={tube.color === "warm" ? tint.warm : tint.cool}
          glow={tint.tubeGlow}
          intensity={tint.tubeLight}
          facing={aim}
          metal={tint.caps}
          dimmer={(dimmer) => {
            tubes.current[index] = dimmer;
          }}
        />
      ))}

      {/* A pool of light on the back of the room: what the product stands out against. */}
      <mesh position={[0, shape.height * 0.42, -3.1]} scale={tall ? [4.4, 3.6, 1] : [6.6, 3.4, 1]}>
        <planeGeometry />
        <GlowMaterial
          color={tint.glow}
          glow={tint.haloOn}
          additive
          alphaMap={spot}
          fog={false}
          dimmer={(dimmer) => {
            halo.current = dimmer;
          }}
        />
      </mesh>

      {/* The floor: a mirror under a coat of polish that is never quite even. */}
      <MirrorFloor size={FLOOR_SIZE} strength={tint.mirror} resolution={0.7}>
        <mesh rotation-x={QUARTER} receiveShadow>
          <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
          <meshStandardMaterial
            color={tint.floor}
            roughnessMap={polish.roughnessMap}
            alphaMap={polish.alphaMap}
            transparent
            depthWrite={false}
            roughness={1}
            metalness={0}
            envMapIntensity={0.8}
          />
        </mesh>
      </MirrorFloor>
      <ContactShadow
        size={[shape.half * 3.3, Math.max(shape.front * 3.3, shape.half * 1.5)]}
        opacity={tint.light ? 0.5 : 0.8}
        color={tint.shadow}
      />

      {set.cubes.map((cube, index) => (
        <IceCube
          key={index}
          spot={cube}
          solid={!round}
          color={round ? tint.ice : tint.block}
          core="#ffffff"
          shadow={tint.shadow}
          shadowOn={CUBE_SHADOW}
          groupRef={(group) => {
            cubeGroups.current[index] = group;
          }}
          shadowRef={(material) => {
            cubeShadows.current[index] = material;
          }}
        />
      ))}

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
          <Lata brand={brand} detail={detail} wet />
        )}
        <Anchor name="nota-0" container={anchors} position={noteAt[0]} />
        <Anchor name="nota-1" container={anchors} position={noteAt[1]} />
      </group>

      {/* Lights adrift in the air: out of focus they become the bokeh. */}
      <Field count={MOTES} clock={clock} place={placeMote} colored>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      <PostFX post={post} quality={quality} focusTarget={[focus[0], focus[1], focus[2]]} fx={fx} />
    </>
  );
});
