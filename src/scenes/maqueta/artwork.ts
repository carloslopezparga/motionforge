import type { LocalId } from "../../formats/maqueta";
import { createRandom } from "../../lib/prng";
import type { Pane } from "../datos/artwork";
import { TILE } from "../datos/city";
import { FRONT_TILES } from "./town";

/**
 * What is painted on the "maqueta" neighbourhood, by code: its house fronts,
 * the neon of the sign, the shop's window and awning, and the shopfronts of
 * the street.
 */

type Ctx = CanvasRenderingContext2D;

/**
 * Which windows of the atlas are lit, in patches: one stretch of a street is
 * asleep and the next is not, so no two houses are equally awake.
 */
export const planHomes = (share: number, seed: number, tints: number, accent = 0.06): Pane[] => {
  const random = createRandom(seed);
  const patch = 4;
  const across = TILE.columns / patch;
  const awake = Array.from({ length: across * (TILE.rows / patch) }, () => 0.2 + random() * 1.8);
  return Array.from({ length: TILE.columns * TILE.rows }, (_, index) => {
    const column = index % TILE.columns;
    const row = Math.floor(index / TILE.columns);
    const local = awake[Math.floor(row / patch) * across + Math.floor(column / patch)];
    const on = random() < share * local;
    const special = random() < accent;
    return {
      on,
      tint: special ? tints - 1 : Math.floor(random() * Math.max(1, tints - 1)),
      level: 0.4 + random() * 0.6,
      blind: random() < 0.5 ? 0.15 + random() * 0.45 : 0,
    };
  });
};

export type HomeColors = {
  wall: string;
  /** Window frames, sills and the course that marks each floor. */
  trim: string;
  /** Glass with no light behind. */
  dark: string;
  lit: readonly string[];
  /** Ironwork of the balconies. */
  rail: string;
};

/**
 * House fronts for the atlas the "datos" geometry repeats (TILE.columns bays
 * by TILE.rows storeys, one window each): a tall window with its frame, sill
 * and glazing bars, curtains or a blind in some, a balcony in a few, and a
 * string course at every floor. `glow` paints the same plan as the light the
 * windows give (the emissive map), so both always agree.
 */
export const paintHomes = (
  ctx: Ctx,
  width: number,
  height: number,
  colors: HomeColors,
  plan: readonly Pane[],
  glow: boolean,
): void => {
  const bay = width / TILE.columns;
  const storey = height / TILE.rows;
  const line = Math.max(1, Math.round(bay * 0.03));
  ctx.globalAlpha = 1;
  ctx.fillStyle = glow ? "#000000" : colors.wall;
  ctx.fillRect(0, 0, width, height);

  for (let row = 0; row < TILE.rows; row++) {
    if (!glow) {
      ctx.fillStyle = colors.trim;
      ctx.globalAlpha = 0.5;
      ctx.fillRect(0, Math.round((row + 0.935) * storey), width, Math.max(1, Math.round(storey * 0.04)));
      ctx.globalAlpha = 1;
    }
    for (let column = 0; column < TILE.columns; column++) {
      const index = row * TILE.columns + column;
      const pane = plan[index];
      const x = Math.round(column * bay + bay * 0.29);
      const w = Math.round(bay * 0.42);
      const y = Math.round(row * storey + storey * 0.15);
      const h = Math.round(storey * 0.6);

      if (!glow) {
        ctx.fillStyle = colors.trim;
        ctx.fillRect(x - line, y - line, w + 2 * line, h + 2 * line);
        ctx.fillRect(x - 2 * line, y + h + line, w + 4 * line, Math.round(line * 1.5));
      }

      if (pane.on) {
        ctx.fillStyle = colors.lit[pane.tint];
        ctx.globalAlpha = glow ? pane.level : 0.5 + pane.level * 0.4;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        // A room is brightest near its lamp: the lower half falls off.
        const shade = ctx.createLinearGradient(0, y, 0, y + h);
        shade.addColorStop(0.25, "rgba(0,0,0,0)");
        shade.addColorStop(1, "rgba(0,0,0,0.5)");
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, w, h);
        if (pane.blind > 0) {
          if (index % 2 === 0) {
            // Curtains, drawn to the sides.
            ctx.fillStyle = "rgba(0,0,0,0.45)";
            ctx.fillRect(x, y, Math.round(w * 0.26), h);
            ctx.fillRect(x + w - Math.round(w * 0.26), y, Math.round(w * 0.26), h);
          } else {
            // A blind, part of the way down.
            ctx.fillStyle = glow ? "rgba(0,0,0,0.72)" : colors.trim;
            ctx.fillRect(x, y, w, Math.round(h * pane.blind));
          }
        }
      } else {
        ctx.fillStyle = glow ? "#000000" : colors.dark;
        ctx.fillRect(x, y, w, h);
        if (!glow) {
          // The night sky in the glass.
          ctx.globalAlpha = 0.1;
          ctx.fillStyle = colors.trim;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + w, y);
          ctx.lineTo(x, y + h * 0.7);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }

      // Glazing bars: one upright, one across.
      ctx.fillStyle = glow ? "#000000" : colors.trim;
      ctx.fillRect(Math.round(x + w / 2 - line / 2), y, line, h);
      ctx.fillRect(x, Math.round(y + h * 0.4), w, line);

      // A balcony on some: a slab, a handrail and its bars.
      if ((index * 7 + row * 3) % 5 === 0) {
        const left = Math.round(column * bay + bay * 0.14);
        const wide = Math.round(bay * 0.72);
        const top = Math.round(y + h * 0.58);
        const foot = y + h + line;
        ctx.fillStyle = glow ? "#000000" : colors.rail;
        ctx.fillRect(left, top, wide, line);
        ctx.fillRect(left, foot, wide, Math.round(line * 1.6));
        const bars = 9;
        for (let bar = 0; bar <= bars; bar++) {
          ctx.fillRect(Math.round(left + (bar / bars) * (wide - line)), top, Math.max(1, Math.round(line * 0.6)), foot - top);
        }
      }
    }
  }
  ctx.globalAlpha = 1;
};

/**
 * Neon lettering as a mask (white on black): the outline of each letter is
 * the glass tube. `weight` is the width of the tube as a fraction of the
 * letter's height: paint it twice, wide for the glow and thin for the core.
 */
export const paintNeon = (ctx: Ctx, width: number, height: number, text: string, font: string, weight: number): void => {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  const label = text.trim().toUpperCase();
  if (!label) return;
  let size = height * 0.72;
  const spacing = (px: number) => `${(px * 0.06).toFixed(1)}px`;
  const set = (px: number) => {
    ctx.font = `800 ${px}px ${font}`;
    // Tubes need air between letters.
    (ctx as Ctx & { letterSpacing?: string }).letterSpacing = spacing(px);
  };
  set(size);
  const room = width * 0.92;
  const wide = ctx.measureText(label).width;
  if (wide > room) {
    size *= room / wide;
    set(size);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = size * weight;
  ctx.strokeText(label, width / 2, height * 0.53);
};

/** The line drawing of the round sign on the corner, as a mask: what the shop is. */
export const paintIcon = (ctx: Ctx, width: number, height: number, local: LocalId, weight: number): void => {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  const u = Math.min(width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = u * weight;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // The ring of the sign.
  ctx.beginPath();
  ctx.arc(0, 0, u * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  if (local === "cafe") {
    // A cup, its handle and two wisps of steam.
    ctx.moveTo(-u * 0.2, -u * 0.02);
    ctx.lineTo(-u * 0.16, u * 0.2);
    ctx.lineTo(u * 0.1, u * 0.2);
    ctx.lineTo(u * 0.14, -u * 0.02);
    ctx.closePath();
    ctx.moveTo(u * 0.13, 0.02 * u);
    ctx.bezierCurveTo(u * 0.27, 0, u * 0.27, u * 0.15, u * 0.115, u * 0.14);
    ctx.moveTo(-u * 0.1, -u * 0.1);
    ctx.bezierCurveTo(-u * 0.15, -u * 0.17, -u * 0.05, -u * 0.2, -u * 0.1, -u * 0.27);
    ctx.moveTo(u * 0.03, -u * 0.1);
    ctx.bezierCurveTo(-u * 0.02, -u * 0.17, u * 0.08, -u * 0.2, u * 0.03, -u * 0.27);
  } else if (local === "bar") {
    // A cocktail glass with its stick.
    ctx.moveTo(-u * 0.21, -u * 0.17);
    ctx.lineTo(u * 0.21, -u * 0.17);
    ctx.lineTo(0, u * 0.05);
    ctx.closePath();
    ctx.moveTo(0, u * 0.05);
    ctx.lineTo(0, u * 0.24);
    ctx.moveTo(-u * 0.12, u * 0.24);
    ctx.lineTo(u * 0.12, u * 0.24);
    ctx.moveTo(u * 0.05, -u * 0.09);
    ctx.lineTo(u * 0.2, -u * 0.29);
  } else {
    // A shopping bag.
    ctx.moveTo(-u * 0.18, -u * 0.08);
    ctx.lineTo(u * 0.18, -u * 0.08);
    ctx.lineTo(u * 0.21, u * 0.24);
    ctx.lineTo(-u * 0.21, u * 0.24);
    ctx.closePath();
    ctx.moveTo(-u * 0.09, -u * 0.08);
    ctx.bezierCurveTo(-u * 0.09, -u * 0.3, u * 0.09, -u * 0.3, u * 0.09, -u * 0.08);
  }
  ctx.stroke();
  ctx.restore();
};

export type ShopColors = {
  /** Lamp light inside. */
  warm: string;
  /** The deepest shade of the room. */
  deep: string;
  /** Things against the light: furniture, people. */
  shade: string;
  /** The accent: what is on the shelves, a lampshade. */
  accent: string;
  second: string;
};

/**
 * The inside of the shop as seen through its window: a lit room with what it
 * sells against the light. It is the glow of the street, so it is painted
 * bright: silhouettes over lamp light.
 */
export const paintInterior = (ctx: Ctx, width: number, height: number, local: LocalId, colors: ShopColors): void => {
  const random = createRandom(local === "cafe" ? 5 : local === "bar" ? 9 : 14);
  // The room: brightest under its lamps, deeper towards the ceiling.
  const room = ctx.createLinearGradient(0, 0, 0, height);
  room.addColorStop(0, colors.deep);
  room.addColorStop(0.3, colors.warm);
  room.addColorStop(1, colors.warm);
  ctx.fillStyle = room;
  ctx.fillRect(0, 0, width, height);

  // Shelves along the back wall, with what the shop sells.
  const shelves = local === "tienda" ? 2 : 3;
  for (let shelf = 0; shelf < shelves; shelf++) {
    const y = height * (0.2 + shelf * (local === "tienda" ? 0.26 : 0.17));
    ctx.fillStyle = colors.shade;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(width * 0.04, y, width * 0.92, Math.max(2, height * 0.018));
    ctx.globalAlpha = 1;
    let x = width * 0.06;
    while (x < width * 0.94) {
      const wide = width * (local === "tienda" ? 0.035 + random() * 0.03 : 0.012 + random() * 0.012);
      const tall = height * (local === "tienda" ? 0.12 + random() * 0.08 : 0.07 + random() * 0.07);
      const pick = random();
      ctx.fillStyle = pick < 0.3 ? colors.accent : pick < 0.5 ? colors.second : colors.shade;
      ctx.globalAlpha = pick < 0.5 ? 0.85 : 0.5;
      if (local === "bar") {
        // Bottles: a body and a neck.
        ctx.fillRect(x, y - tall * 0.7, wide, tall * 0.7);
        ctx.fillRect(x + wide * 0.3, y - tall, wide * 0.4, tall * 0.34);
      } else {
        ctx.fillRect(x, y - tall, wide, tall);
      }
      x += wide + width * (0.006 + random() * 0.014);
    }
    ctx.globalAlpha = 1;
  }

  // The counter (or a table of folded clothes), dark against the light.
  ctx.fillStyle = colors.shade;
  ctx.fillRect(width * 0.05, height * 0.72, width * 0.58, height * 0.28);
  ctx.fillStyle = colors.accent;
  ctx.globalAlpha = 0.9;
  ctx.fillRect(width * 0.05, height * 0.72, width * 0.58, Math.max(2, height * 0.03));
  ctx.globalAlpha = 1;

  // Someone behind it, and someone waiting.
  const person = (x: number, tall: number) => {
    ctx.fillStyle = colors.shade;
    ctx.beginPath();
    ctx.arc(x, height * (1 - tall) + height * 0.055, height * 0.055, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - height * 0.075, height * (1 - tall) + height * 0.12, height * 0.15, height * tall);
  };
  person(width * 0.24, 0.52);
  person(width * 0.76, 0.5);
  if (local !== "tienda") person(width * 0.86, 0.46);

  // What stands on the counter.
  ctx.fillStyle = colors.shade;
  if (local === "cafe") {
    // The coffee machine.
    ctx.fillRect(width * 0.4, height * 0.5, width * 0.12, height * 0.22);
    ctx.fillStyle = colors.second;
    ctx.fillRect(width * 0.41, height * 0.53, width * 0.1, height * 0.03);
  } else if (local === "bar") {
    // Beer taps.
    for (let tap = 0; tap < 3; tap++) {
      ctx.fillRect(width * (0.42 + tap * 0.035), height * 0.54, width * 0.008, height * 0.18);
    }
  } else {
    // A mannequin.
    ctx.fillRect(width * 0.44, height * 0.36, width * 0.05, height * 0.36);
    ctx.beginPath();
    ctx.arc(width * 0.465, height * 0.3, height * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hanging lamps: the brightest points of the street.
  for (const x of [0.16, 0.38, 0.6, 0.82]) {
    ctx.strokeStyle = colors.shade;
    ctx.lineWidth = Math.max(1, height * 0.008);
    ctx.beginPath();
    ctx.moveTo(width * x, 0);
    ctx.lineTo(width * x, height * 0.12);
    ctx.stroke();
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.moveTo(width * x - height * 0.07, height * 0.17);
    ctx.lineTo(width * x - height * 0.03, height * 0.11);
    ctx.lineTo(width * x + height * 0.03, height * 0.11);
    ctx.lineTo(width * x + height * 0.07, height * 0.17);
    ctx.closePath();
    ctx.fill();
    const glow = ctx.createRadialGradient(width * x, height * 0.2, 0, width * x, height * 0.2, height * 0.22);
    glow.addColorStop(0, "rgba(255,255,255,0.95)");
    glow.addColorStop(0.25, "rgba(255,255,255,0.4)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(width * x - height * 0.25, 0, height * 0.5, height * 0.5);
  }
};

/** The shop's glass door: the room beyond, a bar to push and a small sign hung on it. */
export const paintDoor = (ctx: Ctx, width: number, height: number, colors: ShopColors): void => {
  const room = ctx.createLinearGradient(0, 0, 0, height);
  room.addColorStop(0, colors.warm);
  room.addColorStop(0.55, colors.deep);
  room.addColorStop(1, colors.shade);
  ctx.fillStyle = room;
  ctx.fillRect(0, 0, width, height);
  // The floor running back, and the counter's end.
  ctx.fillStyle = colors.shade;
  ctx.globalAlpha = 0.6;
  ctx.fillRect(0, height * 0.62, width * 0.34, height * 0.38);
  ctx.globalAlpha = 1;
  // The bars to push.
  ctx.fillRect(0, height * 0.52, width, Math.max(2, height * 0.02));
  // The sign: a card on a string.
  ctx.strokeStyle = colors.shade;
  ctx.lineWidth = Math.max(1, width * 0.012);
  ctx.beginPath();
  ctx.moveTo(width * 0.62, height * 0.2);
  ctx.lineTo(width * 0.72, height * 0.27);
  ctx.lineTo(width * 0.82, height * 0.2);
  ctx.stroke();
  ctx.fillStyle = colors.accent;
  ctx.fillRect(width * 0.58, height * 0.27, width * 0.28, height * 0.09);
  ctx.fillStyle = colors.warm;
  ctx.fillRect(width * 0.62, height * 0.3, width * 0.2, height * 0.025);
};

/** Awning cloth: stripes of two colours. */
export const paintAwning = (ctx: Ctx, width: number, height: number, a: string, b: string, stripes = 8): void => {
  const wide = width / stripes;
  for (let stripe = 0; stripe < stripes; stripe++) {
    ctx.fillStyle = stripe % 2 === 0 ? a : b;
    ctx.fillRect(Math.round(stripe * wide), 0, Math.ceil(wide), height);
  }
  // The cloth is darker where it hangs.
  const fold = ctx.createLinearGradient(0, 0, 0, height);
  fold.addColorStop(0, "rgba(0,0,0,0.22)");
  fold.addColorStop(0.5, "rgba(0,0,0,0)");
  fold.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = fold;
  ctx.fillRect(0, 0, width, height);
};

export type FrontColors = {
  /** Painted wood of each shopfront, one per tile at most. */
  frames: readonly string[];
  /** Light inside the ones that are open. */
  lit: readonly string[];
  /** Glass of the ones that are closed. */
  dark: string;
  shutter: string;
};

/**
 * The shopfronts of the street, FRONT_TILES of them side by side: a painted
 * frame with its fascia, a window with what it sells on two shelves (lit, or
 * dark behind a shutter) and a door. `glow` paints the same strip as an
 * emissive map: black except the light.
 */
export const paintFronts = (ctx: Ctx, width: number, height: number, colors: FrontColors, glow: boolean): void => {
  const random = createRandom(77);
  const tile = width / FRONT_TILES;
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, width, height);
  for (let index = 0; index < FRONT_TILES; index++) {
    const x = index * tile;
    const open = index % 3 !== 2;
    const frame = colors.frames[index % colors.frames.length];
    const light = colors.lit[index % colors.lit.length];
    const door = 0.66 + random() * 0.1;
    const name = tile * (0.2 + random() * 0.25);
    const shop = { left: x + tile * 0.07, top: height * 0.27, wide: tile * (door - 0.13), tall: height * 0.5 };
    const way = { left: x + tile * door, top: height * 0.25, wide: tile * 0.17, tall: height * 0.75 };

    if (!glow) {
      ctx.fillStyle = frame;
      ctx.fillRect(x, 0, tile, height);
      // The fascia, with a paler bar where the name is painted.
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x + tile * 0.03, height * 0.04, tile * 0.94, height * 0.15);
      ctx.fillStyle = colors.lit[(index + 1) % colors.lit.length];
      ctx.globalAlpha = 0.45;
      ctx.fillRect(x + tile * 0.5 - name / 2, height * 0.085, name, height * 0.06);
      ctx.globalAlpha = 1;
      // Pilasters between one shop and the next.
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.fillRect(x, 0, tile * 0.025, height);
      ctx.fillRect(x + tile * 0.975, 0, tile * 0.025, height);
    }

    for (const [pane, share] of [
      [shop, 1],
      [way, 0.5],
    ] as const) {
      if (open) {
        ctx.fillStyle = light;
        ctx.globalAlpha = (glow ? 0.8 : 0.9) * share;
        ctx.fillRect(pane.left, pane.top, pane.wide, pane.tall);
        ctx.globalAlpha = 1;
        const shade = ctx.createLinearGradient(0, pane.top, 0, pane.top + pane.tall);
        shade.addColorStop(0.2, "rgba(0,0,0,0)");
        shade.addColorStop(1, "rgba(0,0,0,0.55)");
        ctx.fillStyle = shade;
        ctx.fillRect(pane.left, pane.top, pane.wide, pane.tall);
      } else if (!glow) {
        ctx.fillStyle = colors.dark;
        ctx.fillRect(pane.left, pane.top, pane.wide, pane.tall);
        // A roller shutter: fine horizontal slats.
        ctx.fillStyle = colors.shutter;
        for (let slat = 0; slat < 12; slat++) {
          ctx.fillRect(pane.left, pane.top + (slat / 12) * pane.tall, pane.wide, Math.max(1, pane.tall * 0.03));
        }
      }
    }

    if (open) {
      // What it sells, on two shelves against the light.
      ctx.fillStyle = glow ? "#000000" : frame;
      ctx.globalAlpha = glow ? 0.85 : 0.8;
      for (const shelf of [0.52, 0.94]) {
        const base = shop.top + shop.tall * shelf;
        ctx.fillRect(shop.left, base, shop.wide, Math.max(1, height * 0.02));
        let sx = shop.left + shop.wide * 0.05;
        while (sx < shop.left + shop.wide * 0.93) {
          const sw = shop.wide * (0.03 + random() * 0.05);
          const sh = shop.tall * (0.1 + random() * 0.2);
          ctx.fillRect(sx, base - sh, sw, sh);
          sx += sw + shop.wide * (0.03 + random() * 0.07);
        }
      }
      // The door: a bar over it and its two leaves.
      ctx.globalAlpha = 1;
      ctx.fillRect(way.left, way.top + way.tall * 0.16, way.wide, Math.max(1, height * 0.025));
      ctx.fillRect(way.left + way.wide / 2 - 1, way.top + way.tall * 0.16, 2, way.tall * 0.84);
      if (glow) {
        // A strip of light under the fascia.
        ctx.fillStyle = light;
        ctx.globalAlpha = 0.35;
        ctx.fillRect(x + tile * 0.08, height * 0.2, tile * 0.84, height * 0.022);
        ctx.globalAlpha = 1;
      }
    }
  }
  ctx.globalAlpha = 1;
};
