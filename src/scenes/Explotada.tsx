"use client";

import { useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  RepeatWrapping,
  type Group,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";
import type { Capa } from "../formats/explotada";
import { mix, postFor } from "../formats/palette";
import type { Lang } from "../i18n/lang";
import { createRandom } from "../lib/prng";
import type { ExplotadaLayer, ExplotadaThree } from "../timelines/explotada";
import type { Shot, ShotCameraHandle } from "../timelines/shared";
import type { Fonts } from "./explotada/artwork";
import {
  BOARD_THICKNESS,
  DEVICE,
  Layer,
  THICKNESS,
  noteCorner,
  type LayerColors,
} from "./explotada/layers";
import { Anchor } from "./parts/Anchor";
import { ContactShadow } from "./parts/ContactShadow";
import { Field, createClock, type Place } from "./parts/Field";
import { MirrorFloor } from "./parts/MirrorFloor";
import { PostFX, usePostFXRefs } from "./parts/PostFX";
import { ShotCamera } from "./parts/ShotCamera";
import { SkyDome } from "./parts/SkyDome";
import { StudioLights } from "./parts/StudioLights";
import { canvasFont, useCanvasFonts, useCanvasTexture } from "./parts/canvasTexture";
import { distanceForHeight, distanceForWidth, frameShot } from "./parts/framing";
import { AreaLight, SunLight } from "./parts/lights";
import { disposeMaps, glaze } from "./parts/textures";
import { defaultResolveAsset, type SceneProps } from "./types";

/**
 * Explotada — the scene of the "explotada" format.
 *
 * A device on a seamless table: it lies with its screen on, its layers lift
 * apart into a stack (each one a real part: glass, display, board, battery,
 * shell), and it ends standing for the title. Everything is procedural; the
 * display, the circuit and the battery's label are painted by
 * src/scenes/explotada/artwork.ts.
 *
 * DECLARATIVE: it draws the resting pose (the device closed and standing).
 * Movement comes from `buildExplotada(tl, refs)` in
 * src/timelines/explotada.ts. No useFrame() here.
 */

export type ExplotadaParams = {
  /** The layers, top first. */
  capas: Capa[];
  /** Brand on the display and on the battery. */
  marca: string;
  /** Language of what is written on them. */
  idioma: Lang;
};

export type ExplotadaProps = SceneProps<ExplotadaThree, ExplotadaParams>;

type Vec = [number, number, number];

const QUARTER = -Math.PI / 2;
const FLOOR_SIZE = 26;
const KEY_ON = 3;
const SUN_ON = 1.05;
const SCREEN_ON = 1.3;
const MOTES = 36;
/** How far the standing device is turned away from the camera. */
const STANDING_TURN = -0.46;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** The same shot a step closer: the slow push the video ends on. */
const closeOf = (shot: Shot): Shot => ({
  ...shot,
  position: [
    shot.position[0] + (shot.target[0] - shot.position[0]) * 0.06,
    shot.position[1] - 0.015,
    shot.position[2] + (shot.target[2] - shot.position[2]) * 0.06,
  ],
  fov: shot.fov - 0.5,
});

export const Explotada = memo(function Explotada({
  palette,
  look,
  refs,
  onReady,
  quality = "high",
  resolveAsset = defaultResolveAsset,
  anchors,
  params,
}: ExplotadaProps) {
  const { capas, marca, idioma } = params;

  const scene = useThree((state) => state.scene);
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);
  const tall = aspect < 1;

  const camera = useRef<ShotCameraHandle | null>(null);
  const device = useRef<Group>(null);
  const hinge = useRef<Group>(null);
  const layerGroups = useRef<(Group | null)[]>([]);
  const screen = useRef<MeshStandardMaterial>(null);
  const guides = useRef<Group>(null);
  const shadowFlat = useRef<MeshBasicMaterial>(null);
  const shadowStand = useRef<MeshBasicMaterial>(null);
  const fx = usePostFXRefs();

  const clock = useMemo(() => createClock(8), []);

  // The artwork is drawn on a canvas, which does not wait for web fonts by
  // itself: suspend until they are ready.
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
    `700 40px ${fonts.sans}`,
    `500 40px ${fonts.mono}`,
  ]);

  // --- Colours: everything comes from the video's three ---------------------------
  const tint = useMemo(() => {
    const { background, primary, secondary, light } = palette;
    const room = light ? background : mix(background, "#000000", 0.35);
    const colors: LayerColors = {
      body: primary,
      metal: "#d5d8dd",
      shade: mix(background, "#000000", light ? 0.6 : 0.2),
      part: secondary,
      chip: mix(secondary, "#0c0d10", 0.72),
    };
    return {
      room,
      colors,
      sky: light
        ? [mix(background, "#000000", 0.12), background, mix(background, "#ffffff", 0.35)]
        : [mix(room, "#000000", 0.6), room, mix(room, primary, 0.14)],
      ground: light ? mix(background, "#000000", 0.05) : mix(room, "#000000", 0.4),
      fog: light ? mix(background, "#ffffff", 0.2) : mix(room, primary, 0.06),
      floor: light ? mix(background, "#000000", 0.07) : mix(room, "#000000", 0.35),
      hemisphere: light
        ? ["#ffffff", mix(background, "#000000", 0.25)]
        : [mix(room, "#b8c4ff", 0.55), room],
      shadow: mix(background, "#000000", light ? 0.82 : 0.96),
      // On a light background a dark speck is dirt: only light ones.
      motes: light
        ? ["#ffffff", mix(primary, "#ffffff", 0.6), "#ffffff"]
        : [mix(primary, "#ffffff", 0.5), "#fff1dc", mix(secondary, "#ffffff", 0.6)],
      moteGlow: light ? 1.05 : 1.5,
      // In a dark room every speck shows: smaller ones.
      moteSize: light ? 1 : 0.6,
      guides: light ? 0.5 : 0.3,
      mirror: light ? 0.3 : 0.55,
      ambient: light ? 0.85 : 0.3,
      light,
    };
  }, [palette]);

  // --- The stack: where each layer sits closed, how far it lifts ------------------
  const stack = useMemo(() => {
    const count = capas.length;
    const rest = new Array<number>(count).fill(0);
    let level = 0;
    for (let index = count - 1; index >= 0; index--) {
      const tipo = capas[index].tipo;
      const below = index + 1 < count ? capas[index + 1].tipo : null;
      if (tipo === "bateria" && below === "placa") {
        // The battery sits on the bare half of the board, beside its parts.
        rest[index] = rest[index + 1] + BOARD_THICKNESS;
        level = Math.max(level, rest[index] + THICKNESS.bateria);
      } else {
        rest[index] = level;
        level += THICKNESS[tipo];
      }
    }
    const thickness = level;
    // A reel has the height for a taller stack.
    const gap = tall
      ? clamp(1.75 / Math.max(1, count - 1), 0.26, 0.5)
      : clamp(1.15 / Math.max(1, count - 1), 0.2, 0.34);
    const lift = rest.map((_, index) => (count - 1 - index) * gap);
    const shell = capas.findIndex((capa) => capa.tipo === "tapa");
    const shellHeight = shell >= 0 ? thickness - rest[shell] : thickness;
    // Where each note points while the stack is open, in the world.
    const corners = capas.map((capa, index): Vec => {
      const [x, y, z] = noteCorner(capa.tipo, shellHeight);
      return [x, rest[index] + lift[index] + y, z];
    });
    return { count, rest, lift, thickness, gap, shellHeight, corners, height: (count - 1) * gap + thickness };
  }, [capas, tall]);

  const poses = useMemo(
    () => ({
      flat: { z: DEVICE.length / 2, tilt: 0, turn: 0 },
      standing: { z: -stack.thickness / 2, tilt: Math.PI / 2, turn: STANDING_TURN },
    }),
    [stack.thickness],
  );

  // --- The shots, worked out for the frame's shape --------------------------------
  const shots = useMemo(() => {
    const { width, length } = DEVICE;
    const fov = tall ? 30 : 26;

    /** A shot from `azimuth` round the subject, `elevation` degrees up, `radius` away. */
    const orbit = (
      subject: Vec,
      at: [number, number],
      azimuth: number,
      elevation: number,
      radius: number,
      lens: number,
      focus: Vec,
      aperture: number,
    ) =>
      frameShot({
        subject,
        at,
        azimuth,
        height: subject[1] + radius * Math.sin(rad(elevation)),
        distance: radius * Math.cos(rad(elevation)),
        fov: lens,
        aspect,
        focus,
        aperture,
      });
    /** How wide and how tall the lying device (or its open stack) is from a side. */
    const seen = (azimuth: number, elevation: number, tallness: number) => ({
      wide: width * Math.cos(azimuth) + length * Math.abs(Math.sin(azimuth)),
      high:
        tallness * Math.cos(rad(elevation)) +
        (length * Math.cos(azimuth) + width * Math.abs(Math.sin(azimuth))) * Math.sin(rad(elevation)),
    });
    const radiusFor = (
      azimuth: number,
      elevation: number,
      tallness: number,
      across: number,
      up: number,
      lens: number,
    ) => {
      const { wide, high } = seen(azimuth, elevation, tallness);
      return Math.max(distanceForWidth(wide, across, lens, aspect), distanceForHeight(high, up, lens));
    };

    // Close on the device as it lies there, its screen on. From high enough
    // that its glass mirrors the dark above it and not the bright wall behind:
    // seen from lower, the screen greys out.
    const heroAt = -0.62;
    const heroUp = 34;
    const hero = orbit(
      [0, stack.thickness, 0.1],
      tall ? [0, -0.1] : [0.06, -0.1],
      heroAt,
      heroUp,
      radiusFor(heroAt, heroUp, stack.thickness, tall ? 0.96 : 0.62, 0.9, fov),
      fov,
      [0.05, stack.thickness, 0.2],
      0.75,
    );

    // The whole stack, with room on the right for its notes.
    const middle: Vec = [0, stack.height / 2, 0];
    const column: [number, number] = tall ? [-0.38, 0.1] : [-0.2, -0.02];
    const openAt = -0.52;
    const open = orbit(
      middle,
      column,
      openAt,
      19,
      radiusFor(openAt, 19, stack.height, tall ? 0.56 : 0.3, tall ? 0.62 : 0.7, fov),
      fov,
      [0.1, stack.height * 0.6, 0.4],
      0.7,
    );
    const summaryAt = -0.34;
    const summaryRadius = radiusFor(summaryAt, 25, stack.height, tall ? 0.52 : 0.27, tall ? 0.62 : 0.7, fov);
    const summary = orbit(middle, column, summaryAt, 25, summaryRadius, fov, [0.1, stack.height * 0.5, 0.45], 0.45);

    // Down the stack from close by: each layer's corner where its note hangs.
    const layers = stack.corners.map((corner, index) => {
      const along = stack.count > 1 ? index / (stack.count - 1) : 0;
      return orbit(
        corner,
        tall ? [0.14, 0.02] : [0.02, -0.04],
        -0.5 + along * 0.14,
        // A little lower as it goes down, never so low that a layer turns into a line.
        21 - along * 5,
        summaryRadius * (tall ? 0.6 : 0.5),
        fov,
        [corner[0] - 0.12, corner[1], corner[2] - 0.16],
        1.5,
      );
    });

    // Standing, with room for the title: above it in a reel, beside it in 16:9.
    const wideFov = tall ? 30 : 26;
    const centre: Vec = [0, length / 2, 0];
    const wide = frameShot({
      subject: centre,
      // In a reel it stands between the title and the caption of the app.
      at: tall ? [0.08, -0.18] : [0.4, -0.04],
      azimuth: tall ? -0.06 : 0,
      height: length * 0.44,
      distance: distanceForHeight(length, tall ? 0.355 : 0.68, wideFov),
      fov: wideFov,
      aspect,
      focus: [0, length * 0.55, 0.03],
      aperture: 0.85,
    });

    return { hero, stack: open, layers, summary, wide, close: closeOf(wide) };
  }, [stack, aspect, tall]);

  // --- Textures ----------------------------------------------------------------------
  // Dashes along a line: bands of the picture, repeated up its height.
  const dashes = useCanvasTexture(
    4,
    16,
    (ctx, w, h) => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h * 0.55);
    },
    [],
    "data",
  );
  useLayoutEffect(() => {
    dashes.wrapT = RepeatWrapping;
    dashes.repeat.set(1, Math.max(4, Math.round(stack.height / 0.05)));
    dashes.needsUpdate = true;
  }, [dashes, stack.height]);
  const polish = useMemo(() => glaze(tint.light ? 0.3 : 0.5, 23), [tint.light]);
  useEffect(() => () => disposeMaps(polish), [polish]);

  // --- What moves by itself ------------------------------------------------------------
  const motes = useMemo(() => {
    const random = createRandom(41);
    return Array.from({ length: MOTES }, (_, index) => ({
      x: (random() - 0.5) * 6,
      y: 0.15 + random() * 2.6,
      z: -1.2 - random() * 3,
      size: 0.008 + random() * 0.014,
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
        mote.x + Math.sin(time * 0.21 + mote.phase) * 0.12,
        mote.y + Math.sin(time * 0.29 + mote.phase * 1.7) * 0.09,
        mote.z,
      );
      const pulse = 0.8 + 0.2 * Math.sin(time * 0.9 + mote.phase * 3.1);
      object.scale.setScalar(mote.size * pulse * tint.moteSize);
      color.copy(moteColors[mote.tint]).multiplyScalar(tint.moteGlow * mote.glow);
    },
    [motes, moteColors, tint.moteGlow, tint.moteSize],
  );

  const shadowOn = tint.light ? 0.42 : 0.75;

  // Hand the animatable objects to whoever builds the timeline.
  useLayoutEffect(() => {
    if (!camera.current || !device.current || !hinge.current) return;
    const layers: ExplotadaLayer[] = [];
    for (let index = 0; index < stack.count; index++) {
      const group = layerGroups.current[index];
      if (!group) return;
      layers.push({ group, rest: stack.rest[index], lift: stack.lift[index] });
    }
    refs.current = {
      camera: camera.current,
      shots,
      device: device.current,
      hinge: hinge.current,
      poses,
      layers,
      guides: guides.current,
      screen: screen.current,
      screenOn: SCREEN_ON,
      shadowFlat: shadowFlat.current,
      shadowStand: shadowStand.current,
      shadowOn,
      lights: scene.environmentRotation,
      clock,
      bloom: fx.bloom.current,
      dof: fx.dof.current,
      grain: fx.grain.current,
    };
    onReady?.();
    return () => {
      refs.current = null;
      scene.environmentRotation.set(0, 0, 0);
    };
    // `quality`, `look`, `palette` and the layers change which objects exist.
  }, [refs, onReady, fx, scene, shots, stack, poses, clock, shadowOn, quality, look, palette]);

  const post = useMemo(() => postFor(look.post, palette), [look.post, palette]);
  const detail = quality === "max" || quality === "high" ? 1 : 0.5;
  const focus = shots.close.focus ?? shots.close.target;
  const aim: Vec = [0, stack.height * 0.5, 0];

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
      {/* The key: a big soft box on the left, on every layer at once. */}
      <AreaLight position={[-2.6, 2.4, 2.4]} target={aim} color="#fff6ec" intensity={KEY_ON} width={2.2} height={2.2} />
      {/* The shadows come from the other side and low: light gets in between
          the layers, and what they cast falls behind, away from the notes. */}
      <SunLight
        position={[2.5, 4.6, 3.1]}
        target={[0, 0.4, 0]}
        color="#fff4e8"
        intensity={SUN_ON}
        shadowArea={2.4}
        shadowRadius={11}
      />

      {/* The table: a satin surface that only just mirrors what is on it. */}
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

      <group ref={device} rotation-y={poses.standing.turn}>
        <ContactShadow
          size={[DEVICE.width * 1.9, DEVICE.length * 1.45]}
          opacity={0}
          color={tint.shadow}
          materialRef={shadowFlat}
        />
        <ContactShadow
          position={[0, 0.004, -0.03]}
          size={[DEVICE.width * 1.7, 0.62]}
          opacity={shadowOn}
          color={tint.shadow}
          materialRef={shadowStand}
        />
        <group ref={hinge} position={[0, 0.002, poses.standing.z]} rotation-x={poses.standing.tilt}>
          {/* The hinge is the device's bottom edge: it pivots on the table. */}
          <group position-z={-DEVICE.length / 2}>
            {/* The lines an exploded drawing joins its parts with: one up each
                corner of the device's box, clear of its rounded corners. */}
            <group ref={guides}>
              {[-1, 1].flatMap((sx) =>
                [-1, 1].map((sz) => (
                  <mesh
                    key={`${sx}${sz}`}
                    position={[(sx * DEVICE.width) / 2, stack.height / 2, (sz * DEVICE.length) / 2]}
                  >
                    <cylinderGeometry args={[0.0022, 0.0022, stack.height, 6, 1, true]} />
                    <meshBasicMaterial
                      color={palette.text}
                      alphaMap={dashes}
                      alphaTest={0.5}
                      transparent
                      opacity={tint.guides}
                      toneMapped={false}
                    />
                  </mesh>
                )),
              )}
            </group>
            {capas.map((capa, index) => (
              <group
                key={`${index}-${capa.tipo}`}
                ref={(group) => {
                  layerGroups.current[index] = group;
                }}
                position-y={stack.rest[index]}
              >
                <Layer
                  tipo={capa.tipo}
                  palette={palette}
                  colors={tint.colors}
                  fonts={fonts}
                  brand={marca.trim()}
                  lang={idioma}
                  screenOn={SCREEN_ON}
                  screen={screen}
                  detail={detail}
                  shellHeight={stack.shellHeight}
                />
                <Anchor
                  name={`capa-${index}`}
                  container={anchors}
                  position={noteCorner(capa.tipo, stack.shellHeight)}
                />
              </group>
            ))}
          </group>
        </group>
      </group>

      {/* Dust in the light: out of focus it becomes the bokeh. */}
      <Field count={MOTES} clock={clock} place={placeMote} colored>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      <PostFX post={post} quality={quality} focusTarget={[focus[0], focus[1], focus[2]]} fx={fx} />
    </>
  );
});
