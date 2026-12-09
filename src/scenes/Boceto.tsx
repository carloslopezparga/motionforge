"use client";

import { useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  LatheGeometry,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Plane,
  Quaternion,
  RepeatWrapping,
  Vector2,
  Vector3,
  type DirectionalLight,
  type Group,
  type Mesh,
  type SpotLight,
} from "three";
import type { AcabadoId, ObjetoId } from "../formats/boceto";
import { mix, postFor } from "../formats/palette";
import { createRandom } from "../lib/prng";
import type { BocetoRing, BocetoThree } from "../timelines/boceto";
import type { Shot, ShotCameraHandle } from "../timelines/shared";
import { paintNote, paintPaper, paperColors } from "./boceto/artwork";
import { designOf, radiusAt, type Tone } from "./boceto/designs";
import { CUP, DeskThings, PENCIL, Pencil } from "./boceto/props";
import { buildSketch, drawingOf, layoutOf, type Note } from "./boceto/sketch";
import { ContactShadow } from "./parts/ContactShadow";
import { Anchor } from "./parts/Anchor";
import { Field, createClock, type Place } from "./parts/Field";
import { MirrorFloor } from "./parts/MirrorFloor";
import { PostFX, usePostFXRefs } from "./parts/PostFX";
import { ShotCamera } from "./parts/ShotCamera";
import { SkyDome } from "./parts/SkyDome";
import { StudioLights } from "./parts/StudioLights";
import { Vapour } from "./parts/Vapour";
import { canvasFont, useCanvasFonts, useCanvasTexture } from "./parts/canvasTexture";
import { distanceForHeight, distanceForWidth, frameShot } from "./parts/framing";
import { Practical, SunLight, type Dimmer } from "./parts/lights";
import {
  brushedMetal,
  cloud,
  colorMap,
  disposeMaps,
  glaze,
  greyMap,
  normalMap,
  streaks,
} from "./parts/textures";
import { defaultResolveAsset, type SceneProps } from "./types";

/**
 * Boceto — the scene of the "boceto" format.
 *
 * A sheet of paper on a desk under a lamp. A pencil draws an object on it
 * (from the side, from above, with its measurements); the circles of the
 * drawing lift off the paper, the object grows inside them in bare clay and
 * its colour climbs over it while the studio's lights come on.
 *
 * The drawing and the object are made from the same outlines
 * (src/scenes/boceto/designs.ts), so they can never disagree.
 *
 * DECLARATIVE: it draws the resting pose (the drawing finished, the pencil
 * put down, the object standing on the sheet). Movement comes from
 * `buildBoceto(tl, refs)` in src/timelines/boceto.ts. No useFrame() here.
 */

export type BocetoParams = {
  objeto: ObjetoId;
  acabado: AcabadoId;
  /** Lettering next to the height and under the view from above. May be empty. */
  alto: string;
  ancho: string;
  /** Lettering in the title block. May be empty. */
  plano: string;
};

export type BocetoProps = SceneProps<BocetoThree, BocetoParams>;

type Vec = [number, number, number];

const QUARTER = -Math.PI / 2;
const FLOOR_SIZE = 26;
/** Thickness of the sheet: everything drawn or standing on it starts here. */
const PAPER_TOP = 0.003;
/** The desk lamp: where its head is and what it points at. */
const LAMP: Vec = [-1.7, 2.1, 1.3];
const LAMP_AIM: Vec = [0, 0, 0.1];
const LAMP_ON = 19;
const LAMP_COLOR = "#ffe2bd";
const LAMP_GLOW = 7;
/** Where the lamp stays once the studio's lights are on. */
const LAMP_REST = 0.55;
const RIM_LEFT = 2.1;
const RIM_RIGHT = 2.3;
const SHADE_GLOW = 1.25;
const NOTE_INK = 0.86;
/** How far behind the line the pencil's hand is averaged, as progress of the drawing. */
const HAND_LAG = 0.055;
const HAND_STEPS = 9;
const MOTES = 14;
/** Pixels of lettering per unit of paper. */
const NOTE_DETAIL = 1300;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
const rad = (degrees: number) => (degrees * Math.PI) / 180;
const rgb = (hex: string): [number, number, number] => {
  const color = new Color(hex);
  // As painted: the map is read as sRGB.
  const out = color.convertLinearToSRGB();
  return [out.r * 255, out.g * 255, out.b * 255];
};

/** The same shot a step closer: the slow push the video ends on. */
const closeOf = (shot: Shot): Shot => ({
  ...shot,
  position: [
    shot.position[0] + (shot.target[0] - shot.position[0]) * 0.06,
    shot.position[1] - 0.012,
    shot.position[2] + (shot.target[2] - shot.position[2]) * 0.06,
  ],
  fov: shot.fov - 0.5,
});

const FINISH: Record<
  AcabadoId,
  { roughness: number; metalness: number; clearcoat: number; clearcoatRoughness: number }
> = {
  mate: { roughness: 0.52, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.55 },
  brillo: { roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 },
  metal: { roughness: 0.3, metalness: 1, clearcoat: 0, clearcoatRoughness: 0 },
};

const NOTE_KEYS = ["height", "width", "title"] as const;
type NoteKey = (typeof NOTE_KEYS)[number];

export const Boceto = memo(function Boceto({
  palette,
  look,
  refs,
  onReady,
  quality = "high",
  anchors,
  resolveAsset = defaultResolveAsset,
  params,
}: BocetoProps) {
  const { objeto, acabado, alto, ancho, plano } = params;

  const scene = useThree((state) => state.scene);
  const gl = useThree((state) => state.gl);
  const size = useThree((state) => state.size);
  const aspect = size.width / Math.max(1, size.height);
  const tall = aspect < 1;

  const camera = useRef<ShotCameraHandle | null>(null);
  const pencil = useRef<Group>(null);
  const ringGroups = useRef<(Group | null)[]>([]);
  const cap = useRef<Mesh>(null);
  const footing = useRef<MeshBasicMaterial>(null);
  const wave = useRef<Mesh>(null);
  const spot = useRef<SpotLight>(null);
  const bulb = useRef<MeshBasicMaterial>(null);
  const rimLeft = useRef<DirectionalLight>(null);
  const rimRight = useRef<DirectionalLight>(null);
  const shadeBulb = useRef<Dimmer | null>(null);
  const notes = useRef<Record<NoteKey, MeshBasicMaterial | null>>({ height: null, width: null, title: null });
  const fx = usePostFXRefs();

  const clock = useMemo(() => createClock(8), []);
  const detail = quality === "max" || quality === "high" ? 1 : 0.5;

  // The lettering is drawn on a canvas, which does not wait for web fonts.
  const mono = useMemo(() => canvasFont("--font-mf-mono", "monospace"), []);
  useCanvasFonts([`500 40px ${mono}`]);

  // --- The object and its drawing: one description for both --------------------------
  const design = useMemo(() => designOf(objeto), [objeto]);
  const layout = useMemo(() => layoutOf(design), [design]);
  const drawing = useMemo(() => drawingOf(design, layout), [design, layout]);
  const sketch = useMemo(() => buildSketch(drawing.strokes, 11), [drawing]);
  useEffect(() => () => sketch.geometry.dispose(), [sketch]);

  const solid = useMemo(() => design.parts.filter((part) => !part.open), [design]);
  const lathes = useMemo(
    () => design.parts.map((part) => new LatheGeometry(part.profile, 96)),
    [design],
  );
  useEffect(
    () => () => {
      for (const lathe of lathes) lathe.dispose();
    },
    [lathes],
  );
  const rings = useMemo(
    () =>
      design.rings
        .map((height) => ({ height, radius: radiusAt(design.parts, height) }))
        .filter((ring) => ring.radius > 0.02),
    [design],
  );
  const full = design.height + 0.02;
  const lit = design.parts.some((part) => part.tone === "luz");

  // --- Colours: everything comes from the video's three ---------------------------
  const tint = useMemo(() => {
    const { background, primary, secondary, light } = palette;
    const room = light ? background : mix(background, "#000000", 0.3);
    // The desk is of the room, a step towards a warm grey so the lamp has
    // something to light.
    const desk = light ? mix(background, "#8a7c6c", 0.16) : mix(room, "#8f8172", 0.55);
    return {
      room,
      sky: light
        ? [mix(background, "#000000", 0.1), background, mix(background, "#ffffff", 0.3)]
        : [mix(room, "#000000", 0.6), room, mix(room, primary, 0.1)],
      ground: light ? mix(background, "#000000", 0.05) : mix(room, "#000000", 0.4),
      fog: light ? mix(background, "#ffffff", 0.15) : mix(room, primary, 0.05),
      desk,
      grain: [mix(desk, "#000000", light ? 0.06 : 0.22), mix(desk, "#ffffff", light ? 0.03 : 0.05)] as const,
      hemisphere: light
        ? ["#ffffff", mix(background, "#000000", 0.25)]
        : [mix(room, "#8ea4ff", 0.6), room],
      ambient: light ? 0.75 : 0.42,
      shadow: mix(background, "#000000", light ? 0.8 : 0.96),
      clay: light ? mix(background, "#6f6a63", 0.62) : "#b3ada3",
      metal: "#d5d8dd",
      graphite: "#2c2e34",
      // The circles in the air: pencil on a light room, chalk on a dark one.
      ring: light ? "#3a3d45" : mix("#ffffff", secondary, 0.3),
      ringGlow: light ? 1 : 1.5,
      wave: mix(secondary, "#ffffff", 0.25),
      pencil: secondary,
      rubber: mix(primary, "#ffffff", 0.55),
      cup: mix(primary, "#ffffff", 0.82),
      lampBody: light ? mix(background, "#3a3f48", 0.7) : "#22252b",
      motes: light ? ["#ffffff", "#ffffff"] : ["#ffe2b8", mix(secondary, "#ffffff", 0.6)],
      moteGlow: light ? 1 : 1.3,
      mirror: light ? 0.16 : 0.2,
      stand: light ? 0.34 : 0.55,
      vapour: light ? 0.08 : 0.13,
      light,
    };
  }, [palette]);

  // One material for every circle in the air: the timeline fades them together.
  const ringInk = useMemo(
    () =>
      new MeshBasicMaterial({
        color: new Color(tint.ring).multiplyScalar(tint.ringGlow),
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    [tint.ring, tint.ringGlow],
  );
  useEffect(() => () => ringInk.dispose(), [ringInk]);

  // --- Paper, lettering, surfaces -----------------------------------------------------
  const paperTint = useMemo(() => paperColors(tint.light), [tint.light]);
  const paperWidth = Math.round(2048 * detail);
  const paper = useCanvasTexture(
    paperWidth,
    Math.round((paperWidth * layout.sheet.depth) / layout.sheet.width),
    (ctx, w, h) => paintPaper(ctx, w, h, paperTint, 22),
    [paperTint, layout.sheet.depth, layout.sheet.width],
  );
  const tooth = useMemo(() => {
    const relief = normalMap(cloud(256, 64, 2, 31), 0.5);
    relief.wrapS = RepeatWrapping;
    relief.wrapT = RepeatWrapping;
    relief.repeat.set(5, 8);
    return relief;
  }, []);
  useEffect(() => () => tooth.dispose(), [tooth]);

  const noteSize = (note: Note): [number, number] => [
    Math.max(8, Math.round(note.width * NOTE_DETAIL * detail)),
    Math.max(8, Math.round(note.depth * NOTE_DETAIL * detail)),
  ];
  const heightSize = noteSize(layout.notes.height);
  const widthSize = noteSize(layout.notes.width);
  const titleSize = noteSize(layout.notes.title);
  const heightText = useCanvasTexture(
    heightSize[0],
    heightSize[1],
    (ctx, w, h) => paintNote(ctx, w, h, alto, mono, tint.graphite, layout.notes.height.align),
    [alto, mono, tint.graphite, layout.notes.height.align],
  );
  const widthText = useCanvasTexture(
    widthSize[0],
    widthSize[1],
    (ctx, w, h) => paintNote(ctx, w, h, ancho, mono, tint.graphite, layout.notes.width.align),
    [ancho, mono, tint.graphite, layout.notes.width.align],
  );
  const titleText = useCanvasTexture(
    titleSize[0],
    titleSize[1],
    (ctx, w, h) => paintNote(ctx, w, h, plano.toUpperCase(), mono, tint.graphite, layout.notes.title.align),
    [plano, mono, tint.graphite, layout.notes.title.align],
  );
  const noteMaps = { height: heightText, width: widthText, title: titleText };

  // Graphite never covers the paper evenly: the line breaks up along its length.
  const graphite = useMemo(() => {
    const map = greyMap(cloud(128, 24, 2, 57), 0.45, 1);
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    return map;
  }, []);
  useEffect(() => () => graphite.dispose(), [graphite]);

  const polish = useMemo(() => glaze(tint.light ? 0.18 : 0.28, 29), [tint.light]);
  useEffect(() => () => disposeMaps(polish), [polish]);
  const deskGrain = useMemo(() => {
    const map = colorMap(streaks(512, 21), rgb(tint.grain[0]), rgb(tint.grain[1]));
    map.wrapS = RepeatWrapping;
    map.wrapT = RepeatWrapping;
    map.repeat.set(3, 7);
    return map;
  }, [tint.grain]);
  useEffect(() => () => deskGrain.dispose(), [deskGrain]);
  const brushed = useMemo(() => {
    const maps = brushedMetal(5);
    for (const map of [maps.roughnessMap, maps.normalMap]) {
      map.wrapS = RepeatWrapping;
      map.wrapT = RepeatWrapping;
      map.repeat.set(1, 6);
    }
    return maps;
  }, []);
  useEffect(() => () => disposeMaps(brushed), [brushed]);

  // --- Where things are ---------------------------------------------------------------------
  const sheetLeft = layout.sheet.centre[0] - layout.sheet.width / 2;
  const sheetRight = layout.sheet.centre[0] + layout.sheet.width / 2;
  const stand: Vec = useMemo(() => [layout.plan[0], PAPER_TOP, layout.plan[1]], [layout]);
  const cupAt: Vec = useMemo(() => [sheetRight + 0.5, 0, -0.8], [sheetRight]);
  /** The pencil, put down beside the sheet. */
  const pencilDown = useMemo(
    () => ({ x: sheetRight + 0.11, y: PENCIL.radius * 0.9, z: -0.12, tilt: Math.PI / 2, lean: -0.3 }),
    [sheetRight],
  );

  // --- The cuts: clay below one height, the finished coat below another -------------------
  const planes = useMemo(() => {
    const clayTop = new Plane(new Vector3(0, -1, 0), full + PAPER_TOP);
    const coatTop = new Plane(new Vector3(0, -1, 0), full + PAPER_TOP);
    const clayFloor = new Plane(new Vector3(0, 1, 0), -(full + PAPER_TOP));
    return { clayTop, coatTop, clayFloor, clay: [clayTop, clayFloor], coat: [coatTop] };
  }, [full]);

  // A lampshade: one material for all of it, lit from where its bulb is.
  const shadeGlow = useMemo(() => {
    const size = 64;
    const data = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      const along = y / (size - 1);
      data.fill(0.3 + 0.7 * Math.exp(-(((along - 0.46) / 0.13) ** 2)), y * size, (y + 1) * size);
    }
    return greyMap({ size, data });
  }, []);
  useEffect(() => () => shadeGlow.dispose(), [shadeGlow]);
  const shade = useMemo(
    () =>
      new MeshStandardMaterial({
        color: mix(palette.primary, "#ffffff", 0.15),
        emissive: mix(palette.primary, "#ffd7a3", 0.6),
        emissiveMap: shadeGlow,
        emissiveIntensity: SHADE_GLOW,
        roughness: 0.7,
        side: DoubleSide,
        clippingPlanes: planes.coat,
        clipShadows: true,
      }),
    [palette.primary, shadeGlow, planes],
  );
  useEffect(() => () => shade.dispose(), [shade]);

  // Where the note about its size points: its top edge.
  const topRadius = useMemo(() => radiusAt(design.parts, design.height - 0.02), [design]);

  // Clipping by a material's own planes is off by default in three.js.
  useLayoutEffect(() => {
    const before = gl.localClippingEnabled;
    gl.localClippingEnabled = true;
    return () => {
      gl.localClippingEnabled = before;
    };
  }, [gl]);

  // --- Handles: one number each, and what follows from it ---------------------------------
  const noteStarts = useMemo(() => {
    const { marks } = drawing;
    const at = (index: number) => sketch.starts[Math.min(index, sketch.starts.length - 1)] ?? 1;
    const box = at(marks.title);
    return { height: at(marks.height + 2), width: at(marks.width + 2), title: box + (1 - box) * 0.55 };
  }, [drawing, sketch]);

  const handles = useMemo(() => {
    const state = { progress: 1, away: 1, clay: full, coat: full, lamp: LAMP_REST, rims: 1, glow: 1 };
    const warm = new Color(LAMP_COLOR);

    const draw = () => {
      const drawn = sketch.at(state.progress);
      sketch.geometry.setDrawRange(0, drawn.count);
      for (const key of NOTE_KEYS) {
        const material = notes.current[key];
        if (material) material.opacity = NOTE_INK * clamp((state.progress - noteStarts[key]) / 0.03, 0, 1);
      }
      const group = pencil.current;
      if (!group) return;
      // The line is quicker than any hand: the pencil glides over where the
      // last strokes went instead of jumping to each one.
      const hand = { x: 0, z: 0, lift: 0 };
      for (let step = 0; step < HAND_STEPS; step++) {
        const past = sketch.at(state.progress - (step / (HAND_STEPS - 1)) * HAND_LAG);
        hand.x += past.x / HAND_STEPS;
        hand.z += past.z / HAND_STEPS;
        hand.lift += past.lift / HAND_STEPS;
      }
      // A hand is never still: the pencil rocks a little as the line goes.
      const rock = Math.sin(state.progress * 64) * 0.03;
      const away = state.away;
      group.position.set(
        lerp(hand.x, pencilDown.x, away),
        lerp(PAPER_TOP + hand.lift * 0.05, pencilDown.y, away) + Math.sin(Math.PI * away) * 0.16,
        lerp(hand.z, pencilDown.z, away),
      );
      group.rotation.set(lerp(0.5 + rock * 0.4, pencilDown.tilt, away), 0, lerp(-0.6 + rock, pencilDown.lean, away));
    };
    const cut = () => {
      planes.clayTop.constant = state.clay + PAPER_TOP;
      planes.coatTop.constant = state.coat + PAPER_TOP;
      planes.clayFloor.constant = -(state.coat + PAPER_TOP);
      // Nothing stands on the sheet yet: no shadow under it either.
      if (footing.current) footing.current.opacity = tint.stand * clamp(state.clay / 0.2, 0, 1);
      // The clay is solid: close it where it is cut.
      const lid = cap.current;
      if (lid) {
        const reach = radiusAt(solid, state.clay);
        lid.visible = state.clay > 0.004 && state.clay < design.height - 0.002 && reach > 0.012 && state.clay > state.coat;
        lid.position.y = state.clay;
        lid.scale.setScalar(Math.max(0.001, reach));
      }
      // The edge of the coat as it climbs.
      const edge = wave.current;
      if (edge) {
        const reach = radiusAt(design.parts, state.coat);
        edge.visible = state.coat > 0.006 && state.coat < design.height - 0.004 && reach > 0.012;
        edge.position.y = state.coat;
        edge.scale.setScalar(Math.max(0.001, reach + 0.004));
      }
    };
    const light = () => {
      if (spot.current) spot.current.intensity = LAMP_ON * state.lamp;
      bulb.current?.color.copy(warm).multiplyScalar(0.06 + LAMP_GLOW * state.lamp);
      if (rimLeft.current) rimLeft.current.intensity = RIM_LEFT * state.rims;
      if (rimRight.current) rimRight.current.intensity = RIM_RIGHT * state.rims;
      shade.emissiveIntensity = SHADE_GLOW * state.glow;
      if (shadeBulb.current) shadeBulb.current.level = state.glow;
    };

    return {
      apply: () => {
        draw();
        cut();
        light();
      },
      sketch: {
        get progress() {
          return state.progress;
        },
        set progress(next: number) {
          state.progress = next;
          draw();
        },
        get away() {
          return state.away;
        },
        set away(next: number) {
          state.away = next;
          draw();
        },
      },
      clay: {
        get constant() {
          return state.clay;
        },
        set constant(next: number) {
          state.clay = next;
          cut();
        },
      },
      coat: {
        get constant() {
          return state.coat;
        },
        set constant(next: number) {
          state.coat = next;
          cut();
        },
      },
      lamp: {
        get intensity() {
          return state.lamp;
        },
        set intensity(next: number) {
          state.lamp = next;
          light();
        },
      },
      rims: {
        get intensity() {
          return state.rims;
        },
        set intensity(next: number) {
          state.rims = next;
          light();
        },
      },
      glow: {
        get level() {
          return state.glow;
        },
        set level(next: number) {
          state.glow = next;
          light();
        },
      },
    };
  }, [sketch, noteStarts, pencilDown, planes, solid, design, full, tint.stand, shade]);

  // --- The shots: worked out from the sheet, the object and the frame ---------------------
  const shots = useMemo(() => {
    const fov = tall ? 30 : 26;
    const { sheet, axis, base } = layout;
    const high = design.height;
    const middle: Vec = [stand[0], high / 2, stand[2]];

    /** A shot from `azimuth` round the subject, `elevation` degrees up, `radius` away. */
    const orbit = (
      subject: Vec,
      at: [number, number],
      azimuth: number,
      elevation: number,
      radius: number,
      focus: Vec,
      aperture: number,
    ) =>
      frameShot({
        subject,
        at,
        azimuth,
        height: subject[1] + radius * Math.sin(rad(elevation)),
        distance: radius * Math.cos(rad(elevation)),
        fov,
        aspect,
        focus,
        aperture,
      });

    // The whole sheet from above, inside the reel's safe area.
    const overUp = 64;
    const over = orbit(
      [sheet.centre[0], 0, sheet.centre[1]],
      tall ? [0, 0.08] : [0, 0],
      -0.07,
      overUp,
      Math.max(
        distanceForWidth(sheet.width, tall ? 0.78 : 0.4, fov, aspect),
        distanceForHeight(sheet.depth * Math.sin(rad(overUp)), tall ? 0.6 : 0.74, fov),
      ),
      [axis, 0, base - high * 0.4],
      0.2,
    );

    // Closer, over the side view as the pencil draws it.
    const drawUp = 52;
    const draw = orbit(
      [axis + design.radius * 0.5 + 0.12, 0, base - high * 0.5],
      tall ? [0, 0.07] : [0, 0.02],
      -0.2,
      drawUp,
      Math.max(
        distanceForHeight((high + 0.3) * Math.sin(rad(drawUp)), tall ? 0.5 : 0.74, fov),
        distanceForWidth(design.radius * 2 + 0.85, tall ? 0.9 : 0.4, fov, aspect),
      ),
      [axis, 0, base - high * 0.45],
      0.5,
    );

    // Down the sheet with the pencil: the view from above and its measurements.
    const planUp = 44;
    const planTop = base - high * (tall ? 0.7 : 0.95);
    const planReach = stand[2] + design.radius + 0.3 - planTop;
    const plan = orbit(
      [axis + 0.12, 0, (stand[2] + design.radius + 0.3 + planTop) / 2],
      tall ? [0, 0.07] : [0, 0.02],
      0.12,
      planUp,
      Math.max(
        distanceForHeight(planReach * Math.sin(rad(planUp)), tall ? 0.56 : 0.8, fov),
        distanceForWidth(design.radius * 2 + 0.9, tall ? 0.9 : 0.4, fov, aspect),
      ),
      [stand[0], 0, stand[2] - design.radius],
      0.5,
    );

    // Down to the desk, where the object rises out of its plan.
    const rise = orbit(
      middle,
      tall ? [0, -0.1] : [0.04, -0.05],
      0.34,
      17,
      distanceForHeight(high, tall ? 0.38 : 0.58, fov),
      [stand[0], high * 0.4, stand[2]],
      0.8,
    );

    // Round it, low, while the colour climbs.
    const turn = orbit(
      middle,
      tall ? [0, -0.08] : [-0.05, -0.04],
      -0.3,
      9,
      distanceForHeight(high, tall ? 0.46 : 0.72, fov),
      [stand[0], high * 0.55, stand[2]],
      1,
    );

    // With room for the title: above it in a reel, beside it in 16:9.
    const wide = frameShot({
      subject: middle,
      // In a reel it stands between the title and the caption of the app.
      at: tall ? [0.08, -0.17] : [0.42, -0.04],
      azimuth: tall ? -0.14 : 0.12,
      height: high * 0.6,
      distance: distanceForHeight(high, tall ? 0.35 : 0.66, fov),
      fov,
      aspect,
      focus: [stand[0], high * 0.55, stand[2] + design.radius * 0.6],
      aperture: 0.85,
    });

    return { sheet: over, draw, plan, rise, turn, wide, close: closeOf(wide) };
  }, [layout, design, stand, aspect, tall]);

  // --- What moves by itself ------------------------------------------------------------
  const motes = useMemo(() => {
    const random = createRandom(67);
    return Array.from({ length: MOTES }, (_, index) => ({
      x: -1.6 + random() * 3.4,
      y: 0.2 + random() * 1.6,
      z: -2.4 + random() * 2.6,
      size: 0.002 + random() * 0.003,
      phase: random() * Math.PI * 2,
      tint: index % 2,
      glow: 0.4 + random() * 0.6,
    }));
  }, []);
  const moteColors = useMemo(() => tint.motes.map((color) => new Color(color)), [tint]);
  const placeMote = useMemo<Place>(
    () => (index, time, object, color) => {
      const mote = motes[index];
      object.position.set(
        mote.x + Math.sin(time * 0.2 + mote.phase) * 0.1,
        mote.y + Math.sin(time * 0.27 + mote.phase * 1.7) * 0.08,
        mote.z,
      );
      object.scale.setScalar(mote.size * (0.8 + 0.2 * Math.sin(time * 0.9 + mote.phase * 3.1)));
      color.copy(moteColors[mote.tint]).multiplyScalar(tint.moteGlow * mote.glow);
    },
    [motes, moteColors, tint.moteGlow],
  );

  // The lamp's head looks where its light goes; its arm runs off behind it.
  const lampPose = useMemo(() => {
    const aim = new Vector3(LAMP_AIM[0] - LAMP[0], LAMP_AIM[1] - LAMP[1], LAMP_AIM[2] - LAMP[2]).normalize();
    const head = new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), aim);
    const from = new Vector3(LAMP[0], LAMP[1], LAMP[2]).addScaledVector(aim, -0.1);
    const foot = new Vector3(-3.9, 0.5, 0.2);
    const along = foot.clone().sub(from);
    const length = along.length();
    const arm = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.normalize());
    const centre = from.clone().add(foot).multiplyScalar(0.5);
    return { head, arm, length, centre: [centre.x, centre.y, centre.z] as Vec };
  }, []);
  const lampShade = useMemo(
    () =>
      new LatheGeometry(
        [
          new Vector2(0.001, 0.13),
          new Vector2(0.05, 0.125),
          new Vector2(0.075, 0.08),
          new Vector2(0.11, 0),
          new Vector2(0.175, -0.13),
          new Vector2(0.19, -0.19),
        ],
        48,
      ),
    [],
  );
  useEffect(() => () => lampShade.dispose(), [lampShade]);

  // Hand the animatable objects to whoever builds the timeline.
  useLayoutEffect(() => {
    if (!camera.current) return;
    const lifted: BocetoRing[] = [];
    for (let index = 0; index < rings.length; index++) {
      const group = ringGroups.current[index];
      if (!group) return;
      lifted.push({ group, height: rings[index].height });
    }
    // The spot's target is not in the scene graph: place it by hand.
    if (spot.current) {
      spot.current.target.position.set(LAMP_AIM[0], LAMP_AIM[1], LAMP_AIM[2]);
      spot.current.target.updateMatrixWorld();
    }
    handles.apply();
    refs.current = {
      camera: camera.current,
      shots,
      sketch: handles.sketch,
      rings: lifted,
      ringInk,
      ringInkOn: 0.9,
      clay: handles.clay,
      coat: handles.coat,
      full,
      lamp: handles.lamp,
      lampOn: 1,
      rims: handles.rims,
      rimsOn: 1,
      studio: scene,
      studioOn: look.lighting.environmentIntensity,
      glow: lit ? handles.glow : null,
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
      scene.environmentIntensity = look.lighting.environmentIntensity;
    };
    // `quality`, `look`, `palette` and the object change which objects exist.
  }, [refs, onReady, fx, scene, shots, handles, rings, ringInk, full, lit, clock, quality, look, palette]);

  const post = useMemo(() => postFor(look.post, palette), [look.post, palette]);
  const focus = shots.close.focus ?? shots.close.target;
  const finish = FINISH[acabado];

  const coatOf = (tone: Tone) => {
    const shared = { side: DoubleSide, clippingPlanes: planes.coat, clipShadows: true } as const;
    if (tone === "luz") return <primitive object={shade} attach="material" />;
    if (tone === "metal" || acabado === "metal") {
      return (
        <meshStandardMaterial
          color={tone === "metal" ? tint.metal : tone === "principal" ? palette.primary : palette.secondary}
          metalness={1}
          roughness={tone === "metal" ? 0.26 : finish.roughness}
          {...brushed}
          normalScale={new Vector2(0.25, 0.25)}
          {...shared}
        />
      );
    }
    return (
      <meshPhysicalMaterial
        color={tone === "principal" ? palette.primary : palette.secondary}
        roughness={tone === "principal" ? finish.roughness : finish.roughness * 0.8}
        clearcoat={finish.clearcoat}
        clearcoatRoughness={finish.clearcoatRoughness}
        {...shared}
      />
    );
  };

  return (
    <>
      <color attach="background" args={[tint.room]} />
      <fog attach="fog" args={[tint.fog, 8, 22]} />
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
      {/* The room: a cool, even nothing that keeps the shadows from going black. */}
      <hemisphereLight args={[tint.hemisphere[0], tint.hemisphere[1], tint.ambient]} />

      {/* The desk lamp: the one warm light, and the only one that casts shadows. */}
      <spotLight
        ref={spot}
        position={LAMP}
        color={LAMP_COLOR}
        intensity={LAMP_ON * LAMP_REST}
        angle={0.66}
        penumbra={1}
        decay={2}
        distance={12}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-radius={10}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
        shadow-camera-near={0.4}
        shadow-camera-far={10}
      />
      <group position={LAMP} quaternion={lampPose.head}>
        <mesh geometry={lampShade}>
          <meshStandardMaterial color={tint.lampBody} roughness={0.42} metalness={0.7} side={DoubleSide} />
        </mesh>
        <mesh position-y={-0.05} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.105, 32]} />
          <meshBasicMaterial ref={bulb} toneMapped={false} />
        </mesh>
      </group>
      <mesh position={lampPose.centre} quaternion={lampPose.arm}>
        <cylinderGeometry args={[0.018, 0.018, lampPose.length, 10]} />
        <meshStandardMaterial color={tint.lampBody} roughness={0.42} metalness={0.7} />
      </mesh>

      {/* The studio, from behind: off until the object has its colour. */}
      <SunLight
        lightRef={rimLeft}
        position={[stand[0] - 2.6, 1.5, stand[2] - 2.4]}
        target={[stand[0], design.height * 0.55, stand[2]]}
        color={mix(palette.secondary, "#ffffff", 0.55)}
        intensity={RIM_LEFT}
      />
      <SunLight
        lightRef={rimRight}
        position={[stand[0] + 2.7, 1.3, stand[2] - 2.1]}
        target={[stand[0], design.height * 0.55, stand[2]]}
        color={mix(palette.primary, "#ffffff", 0.6)}
        intensity={RIM_RIGHT}
      />

      {/* The desk: satin, so the lamp and the object show in it only just. */}
      <MirrorFloor size={FLOOR_SIZE} strength={tint.mirror} resolution={0.7}>
        <mesh rotation-x={QUARTER} receiveShadow>
          <planeGeometry args={[FLOOR_SIZE, FLOOR_SIZE]} />
          <meshStandardMaterial
            map={deskGrain}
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

      {/* A sheet under the sheet, and the dark where they rest on the desk. */}
      <ContactShadow
        position={[layout.sheet.centre[0], 0.0008, layout.sheet.centre[1]]}
        size={[layout.sheet.width * 1.16, layout.sheet.depth * 1.1]}
        opacity={tint.light ? 0.3 : 0.6}
        color={tint.shadow}
      />
      <mesh
        position={[layout.sheet.centre[0] + 0.07, 0.0014, layout.sheet.centre[1] + 0.05]}
        rotation={[QUARTER, 0, 0.045]}
        receiveShadow
      >
        <planeGeometry args={[layout.sheet.width, layout.sheet.depth]} />
        <meshStandardMaterial color={mix(paperTint.paper, "#8f8672", 0.22)} roughness={0.95} />
      </mesh>
      <mesh
        position={[layout.sheet.centre[0], PAPER_TOP, layout.sheet.centre[1]]}
        rotation-x={QUARTER}
        receiveShadow
      >
        <planeGeometry args={[layout.sheet.width, layout.sheet.depth]} />
        <meshStandardMaterial
          map={paper}
          roughness={0.94}
          normalMap={tooth}
          normalScale={new Vector2(0.16, 0.16)}
        />
      </mesh>

      {/* The drawing: every line of it, shown as far as the pencil has got. */}
      <mesh geometry={sketch.geometry} position-y={PAPER_TOP} renderOrder={2}>
        <meshStandardMaterial
          color={tint.graphite}
          vertexColors
          transparent
          depthWrite={false}
          alphaMap={graphite}
          roughness={0.5}
          metalness={0.25}
          polygonOffset
          polygonOffsetFactor={-2}
        />
      </mesh>
      {NOTE_KEYS.map((key) => {
        const note = layout.notes[key];
        return (
          <mesh
            key={key}
            position={[note.centre[0], PAPER_TOP + 0.0012, note.centre[1]]}
            rotation-x={QUARTER}
            renderOrder={2}
          >
            <planeGeometry args={[note.width, note.depth]} />
            <meshBasicMaterial
              ref={(material) => {
                notes.current[key] = material;
              }}
              map={noteMaps[key]}
              transparent
              opacity={NOTE_INK}
              depthWrite={false}
            />
          </mesh>
        );
      })}

      <Pencil
        groupRef={pencil}
        position={[pencilDown.x, pencilDown.y, pencilDown.z]}
        rotation={[pencilDown.tilt, 0, pencilDown.lean]}
        color={tint.pencil}
        rubber={tint.rubber}
      />
      <DeskThings sleeve={palette.primary} rubber="#f1ece2" cup={tint.cup} left={sheetLeft} cupAt={cupAt} />
      <Vapour
        clock={clock}
        position={[cupAt[0], CUP.height * 0.82, cupAt[2]]}
        count={46}
        height={0.9}
        size={0.11}
        spread={0.07}
        opacity={tint.vapour}
        color="#fff4e4"
      />

      {/* The object, standing on its own view from above. */}
      <group position={stand}>
        {/* Where the note about its size points once the object stands. */}
        <Anchor name="medidas" container={anchors} position={[topRadius * 0.7, design.height, topRadius * 0.7]} />
        <ContactShadow
          size={[design.radius * 3.4, design.radius * 3.4]}
          opacity={tint.stand}
          color={tint.shadow}
          position={[0, 0.0016, 0]}
          materialRef={footing}
        />
        {design.parts.map((part, index) => (
          <group key={`${objeto}-${index}`}>
            <mesh geometry={lathes[index]} castShadow receiveShadow>
              <meshStandardMaterial
                color={tint.clay}
                roughness={0.92}
                side={DoubleSide}
                clippingPlanes={planes.clay}
                clipShadows
              />
            </mesh>
            <mesh geometry={lathes[index]} castShadow receiveShadow>
              {coatOf(part.tone)}
            </mesh>
          </group>
        ))}
        <mesh ref={cap} rotation-x={QUARTER} visible={false}>
          <circleGeometry args={[1, 64]} />
          <meshStandardMaterial color={tint.clay} roughness={0.92} />
        </mesh>
        <mesh ref={wave} rotation-x={Math.PI / 2} visible={false}>
          <torusGeometry args={[1, 0.022, 8, 96]} />
          <meshBasicMaterial color={new Color(tint.wave).multiplyScalar(3)} toneMapped={false} />
        </mesh>
        {lit ? (
          <Practical
            position={[0, design.height * 0.72, 0]}
            color="#ffd7a3"
            intensity={0.9}
            distance={3}
            bulb={0}
            dimmer={shadeBulb}
          />
        ) : null}

        {/* The circles of the drawing, in the air. */}
        {rings.map((ring, index) => (
          <group
            key={`${objeto}-${index}`}
            ref={(group) => {
              ringGroups.current[index] = group;
            }}
            position-y={ring.height}
          >
            <mesh rotation-x={Math.PI / 2}>
              <torusGeometry args={[ring.radius + 0.004, 0.0034, 6, 96]} />
              <primitive object={ringInk} attach="material" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Dust in the lamp's light. */}
      <Field count={MOTES} clock={clock} place={placeMote} colored>
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>

      <PostFX post={post} quality={quality} focusTarget={[focus[0], focus[1], focus[2]]} fx={fx} />
    </>
  );
});
