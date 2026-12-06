import { createRandom } from "../../lib/prng";
import { TILE } from "./city";

/**
 * Facades of the "datos" city, painted by code. One tile is TILE.columns bays
 * wide and TILE.rows storeys tall; the geometry repeats it (see buildBlocks in
 * ./city.ts).
 *
 * Every facade is painted twice from the same plan: once as it looks with the
 * lights off (its colour map) and once as the light its windows give (its
 * emissive map). The two always agree on which windows are lit.
 */

type Ctx = CanvasRenderingContext2D;

export type Pane = {
  on: boolean;
  /** Which of the light colours it has. */
  tint: number;
  /** How bright it is, 0.45–1: a lamp in a corner, a room fully lit. */
  level: number;
  /** A blind or a curtain covers this much of it from the top (0–0.6). */
  blind: number;
};

/**
 * Which windows of the tile are lit. `share` is the fraction that are (0–1),
 * `accent` the fraction of those that glow in the last colour of the list (a
 * television, a sign) instead of lamp light.
 */
export const planWindows = (share: number, seed: number, tints: number, accent = 0.12): Pane[] => {
  const random = createRandom(seed);
  return Array.from({ length: TILE.columns * TILE.rows }, () => {
    const on = random() < share;
    const special = random() < accent;
    return {
      on,
      tint: special ? tints - 1 : Math.floor(random() * Math.max(1, tints - 1)),
      level: 0.45 + random() * 0.55,
      blind: random() < 0.45 ? random() * 0.6 : 0,
    };
  });
};

export type FacadeColors = {
  wall: string;
  /** A window with the light off. */
  dark: string;
  /** Lamp colours, and last the accent (a television). */
  lit: readonly string[];
};

type Shape = {
  /** Margins of a pane inside its bay and storey, as fractions. */
  side: number;
  top: number;
  bottom: number;
};

/** A masonry block: windows are holes in a wall. */
const BLOCK: Shape = { side: 0.2, top: 0.2, bottom: 0.24 };
/** A curtain wall: glass from mullion to mullion, a band at every floor. */
const GLASS: Shape = { side: 0.07, top: 0.04, bottom: 0.2 };

const paint = (
  ctx: Ctx,
  width: number,
  height: number,
  plan: readonly Pane[],
  shape: Shape,
  wall: string,
  paneOf: (pane: Pane) => { color: string; alpha: number; blind: string | null },
) => {
  const bay = width / TILE.columns;
  const storey = height / TILE.rows;

  ctx.globalAlpha = 1;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, width, height);

  for (let row = 0; row < TILE.rows; row++) {
    for (let column = 0; column < TILE.columns; column++) {
      const pane = plan[row * TILE.columns + column];
      const { color, alpha, blind } = paneOf(pane);
      const x = Math.round(column * bay + bay * shape.side);
      const y = Math.round(row * storey + storey * shape.top);
      const w = Math.round(bay * (1 - 2 * shape.side));
      const h = Math.round(storey * (1 - shape.top - shape.bottom));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      if (blind && pane.blind > 0) {
        ctx.globalAlpha = 1;
        ctx.fillStyle = blind;
        ctx.fillRect(x, y, w, Math.round(h * pane.blind));
      }
    }
  }
  ctx.globalAlpha = 1;
};

/** The colour map of a facade: wall, dark glass and the lit windows. */
export const paintFacade = (
  ctx: Ctx,
  width: number,
  height: number,
  colors: FacadeColors,
  plan: readonly Pane[],
  glass = false,
) => {
  paint(ctx, width, height, plan, glass ? GLASS : BLOCK, colors.wall, (pane) => ({
    color: pane.on ? colors.lit[pane.tint] : colors.dark,
    alpha: pane.on ? 0.35 + pane.level * 0.4 : 1,
    blind: pane.on ? colors.wall : null,
  }));
};

/** The emissive map of the same facade: black, except the light of its windows. */
export const paintFacadeGlow = (
  ctx: Ctx,
  width: number,
  height: number,
  colors: FacadeColors,
  plan: readonly Pane[],
  glass = false,
) => {
  paint(ctx, width, height, plan, glass ? GLASS : BLOCK, "#000000", (pane) => ({
    color: pane.on ? colors.lit[pane.tint] : "#000000",
    alpha: pane.on ? pane.level : 1,
    blind: pane.on ? "#000000" : null,
  }));
};

/** Paving: square slabs with a dark joint and a little wear on each. */
export const paintPaving = (
  ctx: Ctx,
  width: number,
  height: number,
  color: string,
  joint: string,
  slabs = 8,
  seed = 3,
) => {
  const random = createRandom(seed);
  ctx.fillStyle = joint;
  ctx.fillRect(0, 0, width, height);
  const cell = width / slabs;
  const gap = Math.max(1, Math.round(cell * 0.03));
  for (let row = 0; row < slabs; row++) {
    for (let column = 0; column < slabs; column++) {
      ctx.globalAlpha = 0.78 + random() * 0.22;
      ctx.fillStyle = color;
      ctx.fillRect(column * cell + gap, row * cell + gap, cell - 2 * gap, cell - 2 * gap);
    }
  }
  ctx.globalAlpha = 1;
};
