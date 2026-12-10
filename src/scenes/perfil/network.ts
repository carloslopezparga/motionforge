import { createRandom } from "../../lib/prng";

/**
 * The neural network of the profile's hero, as data: where every node sits,
 * which edges exist and when each forward pass lights what. The scene draws
 * from it and the timeline reads the same schedule for the labels, so the
 * light and the words can never drift apart.
 *
 * Every activation is a function of the loop's clock taken modulo the loop
 * length: second `LOOP` is second 0.
 */

export const NETWORK_LOOP = 9;

export const INPUTS = [
  "Mathematics",
  "Statistics",
  "Engineering",
  "Code",
] as const;
export const OUTPUTS = ["AI", "Automation", "Data"] as const;

/** Which inputs feed each output in its forward pass. */
const ROUTES: readonly (readonly number[])[] = [
  [0, 3],
  [2, 3],
  [1, 0],
];

const LAYER_X = [-1.6, -0.54, 0.54, 1.6];
const LAYER_SIZE = [4, 6, 6, 3];
const LAYER_GAP = [0.5, 0.36, 0.36, 0.6];
/** Height of the middle of the network above the floor. */
export const NETWORK_Y = 1.32;
/** The base plate the rails stand on. */
export const BASE = { width: 4.1, depth: 0.9, height: 0.07 };

/** Seconds from one layer to the next. */
export const HOP = 0.45;
/** First pass starts here; the next ones every LOOP / 3. */
const FIRST = 0.1;

export type Node = {
  layer: number;
  index: number;
  x: number;
  y: number;
  z: number;
};
export type Edge = { from: number; to: number; layer: number };
export type Pulse = { edge: number; start: number; warm: boolean };

export const NODES: Node[] = LAYER_SIZE.flatMap((size, layer) =>
  Array.from({ length: size }, (_, index) => ({
    layer,
    index,
    x: LAYER_X[layer],
    y: NETWORK_Y + ((size - 1) / 2 - index) * LAYER_GAP[layer],
    // A gentle arc in depth: the middle of each column leans towards the lens.
    z:
      0.08 *
      Math.cos(((index - (size - 1) / 2) / Math.max(1, size - 1)) * Math.PI),
  })),
);

const nodeIndex = (layer: number, index: number) =>
  LAYER_SIZE.slice(0, layer).reduce((sum, size) => sum + size, 0) + index;

export const EDGES: Edge[] = [];
for (let layer = 0; layer < 3; layer++) {
  for (let a = 0; a < LAYER_SIZE[layer]; a++) {
    for (let b = 0; b < LAYER_SIZE[layer + 1]; b++) {
      EDGES.push({
        from: nodeIndex(layer, a),
        to: nodeIndex(layer + 1, b),
        layer,
      });
    }
  }
}
const edgeOf = (from: number, to: number) =>
  EDGES.findIndex((e) => e.from === from && e.to === to);

export type Pass = { start: number; active: number[][] };

/** The three forward passes: which nodes of each layer take part. */
export const PASSES: Pass[] = ROUTES.map((inputs, k) => {
  const random = createRandom(101 + k * 17);
  const pick = (size: number, count: number) => {
    const all = Array.from({ length: size }, (_, i) => i);
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [all[i], all[j]] = [all[j], all[i]];
    }
    return all.slice(0, count).sort((a, b) => a - b);
  };
  return {
    start: FIRST + (k * NETWORK_LOOP) / 3,
    active: [[...inputs], pick(6, 3), pick(6, 3), [k]],
  };
});

/** Every pulse of the loop: one per active edge per pass. */
export const PULSES: Pulse[] = [];
/** For each node, the moments it lights up. */
export const ARRIVALS: number[][] = NODES.map(() => []);

PASSES.forEach((pass, k) => {
  const random = createRandom(301 + k);
  pass.active[0].forEach((a) => ARRIVALS[nodeIndex(0, a)].push(pass.start));
  for (let layer = 0; layer < 3; layer++) {
    for (const a of pass.active[layer]) {
      for (const b of pass.active[layer + 1]) {
        const edge = edgeOf(nodeIndex(layer, a), nodeIndex(layer + 1, b));
        PULSES.push({
          edge,
          start: pass.start + layer * HOP + random() * 0.05,
          warm: layer === 2,
        });
      }
    }
    for (const b of pass.active[layer + 1]) {
      ARRIVALS[nodeIndex(layer + 1, b)].push(pass.start + (layer + 1) * HOP);
    }
  }
});

/** Time since `at`, wrapped into the loop: always in [0, LOOP). */
export const since = (time: number, at: number) => {
  const d = (time - at) % NETWORK_LOOP;
  return d < 0 ? d + NETWORK_LOOP : d;
};

/** A node's light after it is reached: a fast rise and a soft decay. */
export const flash = (dt: number, hold: number) => {
  if (dt < 0.06) return dt / 0.06;
  return Math.exp(-(dt - 0.06) / hold);
};

/** When each output lights up, for the labels. */
export const OUTPUT_AT = PASSES.map((pass) => pass.start + 3 * HOP);
/** Which inputs each pass starts from, and when. */
export const INPUT_AT = PASSES.map((pass) => ({
  at: pass.start,
  inputs: pass.active[0],
}));

/** Bounds of the sculpture around its middle: [half width, half height]. */
export const NETWORK_BOUNDS: [number, number] = [2.05, 1.35];
