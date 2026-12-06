import { createRandom } from "../../lib/prng";
import { TILE } from "./city";

/**
 * Window textures of the "datos" city, painted by code. One tile is
 * TILE.columns bays wide and TILE.rows storeys tall; the geometry repeats it
 * (see buildBlocks in ./city.ts).
 */

type Ctx = CanvasRenderingContext2D;

export type WindowColors = {
  /** The wall between the windows. */
  wall: string;
  /** A window with the light off. */
  dark: string;
  /** Windows with the light on: one is picked for each. Empty = none are lit. */
  lit: readonly string[];
};

/**
 * A facade: `share` of its windows lit (0–1), the rest dark. Seeded, so the
 * same seed always lights the same windows.
 */
export const paintWindows = (
  ctx: Ctx,
  width: number,
  height: number,
  colors: WindowColors,
  share: number,
  seed: number,
) => {
  const random = createRandom(seed);
  const bay = width / TILE.columns;
  const storey = height / TILE.rows;

  ctx.fillStyle = colors.wall;
  ctx.fillRect(0, 0, width, height);

  for (let row = 0; row < TILE.rows; row++) {
    for (let column = 0; column < TILE.columns; column++) {
      const on = random() < share && colors.lit.length > 0;
      const pick = Math.floor(random() * colors.lit.length);
      ctx.fillStyle = on ? colors.lit[pick] : colors.dark;
      // The pane leaves a pier at each side and a spandrel above and below.
      ctx.fillRect(
        Math.round(column * bay + bay * 0.2),
        Math.round(row * storey + storey * 0.22),
        Math.round(bay * 0.6),
        Math.round(storey * 0.58),
      );
    }
  }
};
