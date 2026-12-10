"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Vector3,
  type Group,
  type MeshBasicMaterial,
} from "three";
import { createRandom } from "../../../lib/prng";
import { Anchor } from "../../parts/Anchor";
import { useCanvasTexture } from "../../parts/canvasTexture";
import { Field, type Place } from "../../parts/Field";
import { bezier, easeInOut, smooth, wrap } from "../helpers";
import type { CardSubject, SubjectProps } from "../subject";

/**
 * Job Hunt Copilot — three job boards, one scanner, a few drafts.
 *
 * Postings leave a rack of three boards (Greenhouse, Lever, Ashby), fly through a
 * scanning ring that scores them, and part ways: one in four turns mint and
 * lands on the drafts pile, the rest drop to the floor and go dark. A paper
 * plane waits on the right for the drafts (the Telegram bot).
 */

const LOOP = 6;
const CARDS = 12;
const FLIGHT = 2.7;
/** The boards sit on a rack: one shelf each, top to bottom. */
const RACK_X = -1.62;
const SHELVES = [1.2, 0.8, 0.4];
const RING = new Vector3(-0.22, 0.86, 0);
const DRAFTS = new Vector3(0.95, 0, 0);
const PLANE = new Vector3(1.78, 0.9, 0);
const CARD = { w: 0.4, h: 0.28 };
const PLATE = 0.012;

const accepted = (index: number) => index % 4 === 1;

/** A posting: a header bar and a few lines of text, on a dark glass card. */
const paintCard = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) => {
  context.clearRect(0, 0, width, height);
  const r = 18;
  context.fillStyle = "rgba(255,255,255,0.10)";
  context.strokeStyle = "rgba(255,255,255,0.9)";
  context.lineWidth = 5;
  context.beginPath();
  context.roundRect(4, 4, width - 8, height - 8, r);
  context.fill();
  context.stroke();
  context.fillStyle = "rgba(255,255,255,0.95)";
  context.fillRect(24, 26, width * 0.42, 16);
  context.fillStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 4; i++)
    context.fillRect(24, 64 + i * 26, (width - 48) * (i === 3 ? 0.55 : 0.9), 9);
};

/** Paper plane: four triangles, folded. */
const planeGeometry = () => {
  const g = new BufferGeometry();
  const nose = [0.34, 0, 0];
  const tailL = [-0.22, 0.02, -0.2];
  const tailR = [-0.22, 0.02, 0.2];
  const keel = [-0.18, -0.1, 0];
  const spine = [-0.2, 0.03, 0];
  const v = [
    ...nose,
    ...tailL,
    ...spine,
    ...nose,
    ...spine,
    ...tailR,
    ...nose,
    ...keel,
    ...spine,
  ];
  g.setAttribute("position", new Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
};

const JobHunt = memo(function JobHunt({
  palette,
  set,
  clock,
  anchors,
}: SubjectProps) {
  const violet = useMemo(
    () => new Color(palette.primary).multiplyScalar(set.emissive),
    [palette.primary, set],
  );
  const mint = useMemo(
    () => new Color(palette.secondary).multiplyScalar(set.emissive),
    [palette.secondary, set],
  );
  const grey = useMemo(() => new Color("#8b98a8"), []);
  const face = useCanvasTexture(256, 180, paintCard, [], "color");
  const plane = useMemo(planeGeometry, []);
  useLayoutEffect(() => () => plane.dispose(), [plane]);
  const planeGroup = useRef<Group>(null);
  const scanLine = useRef<Group>(null);
  const scanMaterial = useRef<MeshBasicMaterial>(null);

  const piles = useMemo(() => {
    const random = createRandom(5);
    return SHELVES.map((y) =>
      Array.from({ length: 4 }, (_, k) => ({
        x: RACK_X + (random() - 0.5) * 0.03,
        y: y + 0.012 + PLATE / 2 + k * (PLATE + 0.004),
        z: (random() - 0.5) * 0.03,
        turn: (random() - 0.5) * 0.18,
      })),
    );
  }, []);
  const pileTop = 0.012 + PLATE / 2 + 4 * (PLATE + 0.004);
  const draftTop = PLATE / 2 + 5 * (PLATE + 0.004);

  // Every posting's flight, from the time it leaves its pile.
  const from = useMemo(() => new Vector3(), []);
  const ctrl = useMemo(() => new Vector3(), []);
  const to = useMemo(() => new Vector3(), []);
  const placeCard = useMemo<Place>(
    () => (index, time, object, color) => {
      const local = wrap(time, (index * LOOP) / CARDS, LOOP);
      if (local > FLIGHT) {
        object.scale.setScalar(0);
        return;
      }
      const pile = index % 3;
      const u = local / FLIGHT;
      const keep = accepted(index);
      object.scale.set(1, 1, 1);
      if (u < 0.5) {
        // Up from the pile, through the ring.
        const s = easeInOut(u / 0.5);
        from.set(RACK_X, SHELVES[pile] + pileTop, 0);
        ctrl.set(RACK_X + 0.75, SHELVES[pile] + 0.2, 0);
        bezier(object.position, from, ctrl, RING, s);
        object.rotation.set((-Math.PI / 2) * (1 - smooth(s * 1.6)), 0, 0);
        const bright = s > 0.92 ? 1 + (2.2 * (s - 0.92)) / 0.08 : 1;
        color.copy(violet).multiplyScalar(0.8 * bright);
      } else if (keep) {
        const s = easeInOut((u - 0.5) / 0.5);
        ctrl.set((RING.x + DRAFTS.x) / 2, RING.y + 0.25, 0);
        to.set(DRAFTS.x, draftTop + PLATE, 0);
        bezier(object.position, RING, ctrl, to, s);
        object.rotation.set((-Math.PI / 2) * smooth((s - 0.4) / 0.6), 0, 0);
        color
          .copy(mint)
          .multiplyScalar(1.9 * (1 - smooth((s - 0.9) / 0.1) * 0.6));
      } else {
        const s = (u - 0.5) / 0.5;
        const side = (index % 3) - 1;
        ctrl.set(RING.x + 0.45, RING.y + 0.1, side * 0.15);
        to.set(RING.x + 0.75 + side * 0.12, PLATE / 2, side * 0.42);
        bezier(object.position, RING, ctrl, to, Math.min(1, s * 1.25));
        object.rotation.set(
          (-Math.PI / 2) * smooth(s * 1.4),
          0,
          side * 0.5 * s,
        );
        const dark = 1 - smooth((s - 0.55) / 0.45);
        object.scale.setScalar(Math.max(0.0001, dark));
        color.copy(grey).multiplyScalar(0.55 * dark);
      }
    },
    [violet, mint, grey, from, ctrl, to, pileTop, draftTop],
  );

  // Signal from the drafts to the plane: three dots running a dashed path.
  const a = useMemo(() => new Vector3(DRAFTS.x + 0.2, 0.08, 0), []);
  const c = useMemo(
    () => new Vector3((DRAFTS.x + PLANE.x) / 2 + 0.1, PLANE.y + 0.15, 0),
    [],
  );
  const placeSignal = useMemo<Place>(
    () => (index, time, object, color) => {
      const local = wrap(
        time,
        1.6 + (index % 3) * 0.12 + Math.floor(index / 3) * (LOOP / 2),
        LOOP,
      );
      const travel = 0.9;
      if (local > travel) {
        object.scale.setScalar(0);
        return;
      }
      bezier(object.position, a, c, PLANE, easeInOut(local / travel));
      object.scale.setScalar(0.022);
      color.copy(mint).multiplyScalar(3.2);
    },
    [a, c, mint],
  );

  useLayoutEffect(
    () =>
      clock.subscribe((time) => {
        const phase = (time / LOOP) * Math.PI * 2;
        if (planeGroup.current) {
          planeGroup.current.position.y = PLANE.y + 0.04 * Math.sin(phase * 2);
          planeGroup.current.rotation.z =
            0.12 + 0.05 * Math.sin(phase * 2 + 0.8);
        }
        // The scanner's light sheet sweeps up and down twice a loop.
        if (scanLine.current)
          scanLine.current.position.y = 0.33 * Math.sin(phase * 2);
        if (scanMaterial.current) {
          scanMaterial.current.color
            .copy(violet)
            .multiplyScalar(2.2 + 0.8 * Math.cos(phase * 4));
        }
      }),
    [clock, violet],
  );

  return (
    <group>
      {/* The three boards */}
      {piles.map((pile, p) => (
        <group key={p}>
          {pile.map((sheet, k) => (
            <mesh
              key={k}
              position={[sheet.x, sheet.y, sheet.z]}
              rotation-y={sheet.turn}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[CARD.w, PLATE, CARD.h]} />
              <meshStandardMaterial
                color={k === pile.length - 1 ? "#2a2f45" : "#1a1f2c"}
                metalness={0.3}
                roughness={0.35}
              />
            </mesh>
          ))}
          <mesh
            position={[RACK_X, SHELVES[p] + pileTop + 0.002, 0]}
            rotation-x={-Math.PI / 2}
          >
            <planeGeometry args={[CARD.w * 0.96, CARD.h * 0.96]} />
            <meshBasicMaterial
              map={face}
              transparent
              toneMapped={false}
              color={violet.clone().multiplyScalar(0.55)}
            />
          </mesh>
          {/* The shelf */}
          <mesh position={[RACK_X, SHELVES[p], 0]} castShadow receiveShadow>
            <boxGeometry args={[CARD.w + 0.12, 0.024, CARD.h + 0.1]} />
            <meshStandardMaterial
              color="#262d38"
              metalness={0.95}
              roughness={0.3}
            />
          </mesh>
          <mesh position={[RACK_X, SHELVES[p] - 0.004, CARD.h / 2 + 0.051]}>
            <boxGeometry args={[CARD.w + 0.1, 0.004, 0.004]} />
            <meshBasicMaterial
              color={violet.clone().multiplyScalar(1.4)}
              toneMapped={false}
            />
          </mesh>
          <Anchor
            name={`pile-${p}`}
            container={anchors}
            position={[RACK_X - CARD.w / 2 - 0.08, SHELVES[p] + 0.04, 0]}
          />
        </group>
      ))}

      {[-1, 1].map((side) => (
        <mesh
          key={side}
          position={[
            RACK_X + side * (CARD.w / 2 + 0.05),
            0.72,
            -CARD.h / 2 - 0.04,
          ]}
          castShadow
        >
          <cylinderGeometry args={[0.014, 0.014, 1.44, 12]} />
          <meshStandardMaterial color="#5c6676" metalness={1} roughness={0.3} />
        </mesh>
      ))}

      {/* The scanner: a steel ring on a post, with a light sheet inside */}
      <group position={[RING.x, RING.y, 0]} rotation-y={Math.PI / 2 - 0.85}>
        <mesh castShadow>
          <torusGeometry args={[0.44, 0.03, 20, 80]} />
          <meshStandardMaterial
            color="#2b3240"
            metalness={1}
            roughness={0.25}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[0.405, 0.007, 10, 80]} />
          <meshBasicMaterial
            color={violet.clone().multiplyScalar(2.6)}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <circleGeometry args={[0.4, 48]} />
          <meshBasicMaterial
            color={violet.clone().multiplyScalar(0.25)}
            transparent
            opacity={0.35}
            side={DoubleSide}
            toneMapped={false}
            depthWrite={false}
          />
        </mesh>
        <group ref={scanLine}>
          <mesh>
            <boxGeometry args={[0.7, 0.006, 0.006]} />
            <meshBasicMaterial
              ref={scanMaterial}
              color={violet}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
      <mesh position={[RING.x, (RING.y - 0.44) / 2, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.035, RING.y - 0.44, 16]} />
        <meshStandardMaterial color="#3b4352" metalness={1} roughness={0.3} />
      </mesh>
      <mesh position={[RING.x, 0.015, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.03, 32]} />
        <meshStandardMaterial
          color="#20262f"
          metalness={0.9}
          roughness={0.35}
        />
      </mesh>
      <Anchor
        name="score"
        container={anchors}
        position={[RING.x + 0.36, RING.y + 0.36, 0]}
      />

      {/* Drafts: the pile the accepted postings land on */}
      {Array.from({ length: 5 }, (_, k) => (
        <mesh
          key={k}
          position={[DRAFTS.x, PLATE / 2 + k * (PLATE + 0.004), 0]}
          rotation-y={(k % 2 ? 1 : -1) * 0.05}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[CARD.w, PLATE, CARD.h]} />
          <meshStandardMaterial
            color="#14302b"
            metalness={0.3}
            roughness={0.35}
            emissive={mint}
            emissiveIntensity={k === 4 ? 0.25 : 0.06}
          />
        </mesh>
      ))}
      <pointLight
        position={[DRAFTS.x, 0.35, 0.2]}
        color={palette.secondary}
        intensity={0.8}
        distance={1.6}
        decay={2}
      />
      <Anchor
        name="drafts"
        container={anchors}
        position={[DRAFTS.x, 0, CARD.h / 2 + 0.05]}
      />

      {/* Telegram */}
      <group
        ref={planeGroup}
        position={[PLANE.x, PLANE.y, 0]}
        rotation-y={-0.5}
      >
        <mesh geometry={plane} castShadow>
          <meshStandardMaterial
            color="#dfe8f0"
            metalness={0.05}
            roughness={0.45}
            side={DoubleSide}
            emissive={mint}
            emissiveIntensity={0.12}
          />
        </mesh>
      </group>
      <Anchor
        name="telegram"
        container={anchors}
        position={[PLANE.x, PLANE.y - 0.22, 0]}
      />

      <Field count={CARDS} clock={clock} place={placeCard} colored>
        <planeGeometry args={[CARD.w, CARD.h]} />
        <meshBasicMaterial
          map={face}
          transparent
          side={DoubleSide}
          toneMapped={false}
          depthWrite={false}
        />
      </Field>
      <Field count={6} clock={clock} place={placeSignal} colored>
        <sphereGeometry args={[1, 10, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </Field>
    </group>
  );
});

export const jobHunt: CardSubject = {
  loop: LOOP,
  colors: { colorPrincipal: "#A08CFF", colorSecundario: "#3FE0B5" },
  camera: {
    fov: 24,
    bounds: [2.35, 0.7],
    target: [-0.05, 0.8, 0],
    angle: [-0.2, -0.12],
    placement: [0.1, -0.04],
    fill: [0.86, 0.8],
  },
  focus: [-0.3, 0.8, 0],
  aim: [0, 0.7, 0],
  tubes: [],
  shadow: [0, 0],
  halo: { color: "principal", glow: 0.12, size: [7.5, 3], offset: [-0.3, 0.3] },
  air: [3.2, 2, 1.8],
  bokeh: 1.5,
  motes: 20,
  labels: [
    { name: "pile-0", text: "greenhouse", side: "left" },
    { name: "pile-1", text: "lever", side: "left" },
    { name: "pile-2", text: "ashby", side: "left" },
    { name: "score", text: "score", side: "right", accent: true },
    { name: "drafts", text: "drafts", side: "below" },
    { name: "telegram", text: "telegram", side: "below" },
  ],
  Subject: JobHunt,
};
