import { inkOn, mix } from "../../formats/palette";
import type { Palette } from "../../formats/types";
import type { Lang } from "../../i18n/lang";
import { createRandom } from "../../lib/prng";

/**
 * The printed surfaces of the "explotada" format, painted with the 2D canvas:
 * what the display shows, the circuit board and the battery's label.
 *
 * Portrait pictures: the top of the canvas is the top of the device. Pure
 * functions: the same input paints the same pixels.
 */

export type Fonts = { display: string; sans: string; mono: string };

/** What the device says by itself. */
const WORDS = {
  es: {
    date: "martes, 14 de mayo",
    hello: "Hola",
    ready: "Todo listo por dentro.",
    battery: "Batería",
    capacity: "4 500 mAh",
    small: ["Li-ion · 3,85 V · 17,3 Wh", "No perforar ni doblar", "Reciclar en un punto limpio"],
  },
  en: {
    date: "Tuesday, 14 May",
    hello: "Hello",
    ready: "All set on the inside.",
    battery: "Battery",
    capacity: "4,500 mAh",
    small: ["Li-ion · 3.85 V · 17.3 Wh", "Do not pierce or bend", "Take it to a recycling point"],
  },
} satisfies Record<Lang, unknown>;

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;

const pill = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
};

/** The display: a lock screen in the video's colours, with the brand under the clock. */
export const paintDisplay = (
  ctx: Ctx,
  w: number,
  h: number,
  palette: Palette,
  fonts: Fonts,
  brand: string,
  lang: Lang,
) => {
  const words = WORDS[lang];
  // Darker than the device's own colour, so the screen never melts into its body.
  const wash = ctx.createLinearGradient(0, 0, w * 0.4, h);
  wash.addColorStop(0, mix(palette.primary, "#05060a", 0.62));
  wash.addColorStop(0.5, mix(palette.primary, "#05060a", 0.84));
  wash.addColorStop(1, "#05060a");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  // Wallpaper: three soft discs, cut by the edges.
  const discs: [number, number, number, string, number][] = [
    [0.86, 0.24, 0.46, mix(palette.primary, "#ffffff", 0.18), 0.95],
    [0.1, 0.63, 0.34, mix(palette.primary, "#ffffff", 0.6), 0.42],
    [0.74, 0.9, 0.3, palette.primary, 0.8],
  ];
  for (const [x, y, r, color, alpha] of discs) {
    const glow = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
    glow.addColorStop(0, color);
    glow.addColorStop(0.72, color);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.globalAlpha = alpha;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x * w, y * h, r * w, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const ink = "#ffffff";
  ctx.fillStyle = ink;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Status bar
  ctx.font = `600 ${h * 0.02}px ${fonts.sans}`;
  ctx.textAlign = "left";
  ctx.fillText("9:41", w * 0.09, h * 0.052);
  pill(ctx, w * 0.8, h * 0.036, w * 0.11, h * 0.019, h * 0.005);
  ctx.fill();
  ctx.textAlign = "center";

  // Clock and date
  ctx.font = `800 ${h * 0.115}px ${fonts.display}`;
  ctx.fillText("9:41", w / 2, h * 0.27);
  ctx.globalAlpha = 0.85;
  ctx.font = `500 ${h * 0.023}px ${fonts.sans}`;
  ctx.fillText(words.date, w / 2, h * 0.315);
  ctx.globalAlpha = 1;

  // A notification card with the brand
  const cardX = w * 0.08;
  const cardY = h * 0.62;
  const cardW = w * 0.84;
  const cardH = h * 0.105;
  ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
  pill(ctx, cardX, cardY, cardW, cardH, h * 0.022);
  ctx.fill();
  ctx.fillStyle = palette.primary;
  pill(ctx, cardX + cardH * 0.2, cardY + cardH * 0.2, cardH * 0.6, cardH * 0.6, cardH * 0.16);
  ctx.fill();
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  ctx.font = `700 ${h * 0.024}px ${fonts.sans}`;
  ctx.fillText(brand || words.hello, cardX + cardH * 1.02, cardY + cardH * 0.46);
  ctx.globalAlpha = 0.75;
  ctx.font = `500 ${h * 0.019}px ${fonts.sans}`;
  ctx.fillText(words.ready, cardX + cardH * 1.02, cardY + cardH * 0.76);
  ctx.globalAlpha = 1;

  // Home bar
  ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
  pill(ctx, w * 0.33, h * 0.962, w * 0.34, h * 0.007, h * 0.004);
  ctx.fill();
};

/** What a circuit board is made of, from the video's colours. */
export type BoardColors = { mask: string; trace: string; gold: string; silk: string };

export const boardColors = (palette: Palette): BoardColors => ({
  // A dark board, as in anything pocket-sized, with only a hint of the main
  // colour: the device's shell is what carries it.
  mask: mix(mix("#0d2a22", palette.primary, 0.14), "#04070a", 0.55),
  trace: mix(mix("#2f8f6c", palette.primary, 0.18), "#04070a", 0.3),
  gold: "#e6b852",
  silk: "#e8edeb",
});

/**
 * A circuit board seen from above: traces that run straight and turn at 45°,
 * rows of pads, the white marks of the silk-screen. `w` × `h` cover the
 * board's whole footprint.
 */
export const paintBoard = (ctx: Ctx, w: number, h: number, colors: BoardColors) => {
  const random = createRandom(97);
  ctx.fillStyle = colors.mask;
  ctx.fillRect(0, 0, w, h);

  // Traces: buses of parallel lines.
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (let bus = 0; bus < 46; bus++) {
    const lines = 2 + Math.floor(random() * 5);
    const pitch = w * (0.007 + random() * 0.004);
    let x = random() * w;
    let y = random() * h;
    const steps = 2 + Math.floor(random() * 3);
    const path: [number, number][] = [[x, y]];
    let heading = Math.floor(random() * 4);
    for (let step = 0; step < steps; step++) {
      const run = w * (0.06 + random() * 0.22);
      const diagonal = random() < 0.4;
      const dx = [1, 0, -1, 0][heading] * run;
      const dy = [0, 1, 0, -1][heading] * run;
      if (diagonal) {
        const turn = random() < 0.5 ? 1 : -1;
        x += dx + (dy !== 0 ? turn * run : 0) * 0.5;
        y += dy + (dx !== 0 ? turn * run : 0) * 0.5;
      } else {
        x += dx;
        y += dy;
      }
      path.push([x, y]);
      heading = (heading + (random() < 0.5 ? 1 : 3)) % 4;
    }
    ctx.strokeStyle = colors.trace;
    ctx.lineWidth = pitch * 0.42;
    for (let line = 0; line < lines; line++) {
      const off = (line - (lines - 1) / 2) * pitch;
      ctx.beginPath();
      path.forEach(([px, py], index) => {
        if (index === 0) ctx.moveTo(px + off, py + off);
        else ctx.lineTo(px + off, py + off);
      });
      ctx.stroke();
    }
    // A via at each end of the bus.
    ctx.fillStyle = colors.gold;
    for (const [px, py] of [path[0], path[path.length - 1]]) {
      ctx.beginPath();
      ctx.arc(px, py, pitch * 0.9, 0, TAU);
      ctx.fill();
    }
  }

  // Rows of pads and test points.
  for (let row = 0; row < 16; row++) {
    const x = random() * w * 0.9;
    const y = random() * h * 0.96;
    const count = 4 + Math.floor(random() * 9);
    const size = w * (0.008 + random() * 0.006);
    const across = random() < 0.5;
    ctx.fillStyle = colors.gold;
    for (let pad = 0; pad < count; pad++) {
      const px = x + (across ? pad * size * 2.1 : 0);
      const py = y + (across ? 0 : pad * size * 2.1);
      ctx.fillRect(px, py, size * (across ? 1 : 2.2), size * (across ? 2.2 : 1));
    }
  }

  // Silk-screen: outlines and reference marks.
  ctx.strokeStyle = colors.silk;
  ctx.fillStyle = colors.silk;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = Math.max(1, w * 0.0022);
  ctx.font = `600 ${w * 0.018}px monospace`;
  ctx.textAlign = "left";
  for (let mark = 0; mark < 22; mark++) {
    const x = random() * w * 0.88;
    const y = random() * h * 0.95;
    const bw = w * (0.03 + random() * 0.08);
    const bh = w * (0.02 + random() * 0.06);
    ctx.strokeRect(x, y, bw, bh);
    ctx.fillText(`${"UCRLQ"[mark % 5]}${10 + mark * 3}`, x, y - w * 0.006);
  }
  ctx.globalAlpha = 1;
};

/** The label of the battery: a dark wrap with its figures and its warnings. */
export const paintBattery = (
  ctx: Ctx,
  w: number,
  h: number,
  palette: Palette,
  fonts: Fonts,
  brand: string,
  lang: Lang,
  wrap: string,
) => {
  const words = WORDS[lang];
  const ink = inkOn(wrap);
  ctx.fillStyle = wrap;
  ctx.fillRect(0, 0, w, h);
  // A band of the main colour across the top.
  ctx.fillStyle = palette.primary;
  ctx.fillRect(0, 0, w, h * 0.16);
  ctx.fillStyle = inkOn(palette.primary);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.font = `800 ${h * 0.075}px ${fonts.display}`;
  ctx.fillText((brand || words.battery).toUpperCase(), w * 0.07, h * 0.115);

  ctx.fillStyle = ink;
  ctx.font = `800 ${h * 0.12}px ${fonts.display}`;
  ctx.fillText(words.capacity, w * 0.07, h * 0.36);
  ctx.globalAlpha = 0.8;
  ctx.font = `500 ${h * 0.04}px ${fonts.mono}`;
  words.small.forEach((line, index) => {
    ctx.fillText(line, w * 0.07, h * (0.47 + index * 0.065));
  });
  ctx.globalAlpha = 1;

  // Warning marks and a code, at the foot.
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, h * 0.006);
  for (let icon = 0; icon < 3; icon++) {
    const x = w * (0.07 + icon * 0.13);
    ctx.beginPath();
    ctx.arc(x + h * 0.045, h * 0.8, h * 0.045, 0, TAU);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + h * 0.014, h * 0.832);
    ctx.lineTo(x + h * 0.076, h * 0.768);
    ctx.stroke();
  }
  const random = createRandom(5);
  ctx.fillStyle = ink;
  let x = w * 0.56;
  while (x < w * 0.93) {
    const bar = w * (0.004 + random() * 0.012);
    ctx.fillRect(x, h * 0.74, bar, h * 0.12);
    x += bar + w * (0.004 + random() * 0.008);
  }
};
