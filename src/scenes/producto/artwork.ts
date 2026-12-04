import { contrast, inkOn, mix } from "../../formats/palette";
import type { Palette } from "../../formats/types";
import { createRandom } from "../../lib/prng";

/**
 * The printed artwork of the "producto" format, painted with the 2D canvas:
 * the label of a can, the faces of a box and the screen of a phone.
 *
 * Everything is drawn from the brand (name, tagline, logo) and the video's
 * colours, so a new product needs no image at all. Pure functions: the same
 * input paints the same pixels.
 */

export const LOGOS = ["gota", "rayo", "hoja", "estrella", "onda"] as const;
export type LogoId = (typeof LOGOS)[number];
export const isLogoId = (value: string): value is LogoId =>
  (LOGOS as readonly string[]).includes(value);

export const PANTALLAS = ["inicio", "tarjetas", "panel"] as const;
export type PantallaId = (typeof PANTALLAS)[number];
export const isPantallaId = (value: string): value is PantallaId =>
  (PANTALLAS as readonly string[]).includes(value);

/** A value with a file extension is a path inside /public, not a built-in. */
export const isFile = (value: string): boolean => /\.[a-z0-9]{2,5}$/i.test(value.trim());

/** Font families as the canvas wants them (see parts/canvasTexture.ts). */
export type Fonts = { display: string; sans: string; mono: string };

export type Brand = {
  nombre: string;
  eslogan: string;
  detalle: string;
  /** One of LOGOS; anything else draws no symbol. */
  logo: string;
  /** A logo file, already loaded. Wins over `logo`. */
  logoImage: HTMLImageElement | null;
  palette: Palette;
  fonts: Fonts;
};

type Ctx = CanvasRenderingContext2D;

const TAU = Math.PI * 2;
const WHITE = "#ffffff";
const INK = "#101418";

const setFont = (ctx: Ctx, weight: number, size: number, family: string) => {
  ctx.font = `${weight} ${size}px ${family}`;
};

const spacing = (ctx: Ctx, px: number) => {
  // Not in every TypeScript DOM library yet; browsers without it ignore it.
  (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
};

/** Sets the largest font (down from `max`) at which `text` fits `width`. */
const fit = (
  ctx: Ctx,
  text: string,
  weight: number,
  family: string,
  max: number,
  width: number,
): number => {
  setFont(ctx, weight, max, family);
  const measured = ctx.measureText(text).width;
  const size = measured > width ? Math.max(max * 0.25, (max * width) / measured) : max;
  setFont(ctx, weight, size, family);
  return size;
};

const wrap = (ctx: Ctx, text: string, width: number, maxLines: number): string[] => {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
};

const box = (ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  ctx.fillStyle = fill;
  ctx.fill();
};

const disc = (ctx: Ctx, x: number, y: number, r: number, fill: string) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
};

const hasSymbol = (brand: Brand) => Boolean(brand.logoImage) || isLogoId(brand.logo);

/**
 * The brand's symbol inside a `size` square centred on (cx, cy). `cut` is the
 * colour behind it, used for the details carved into the shape.
 */
const symbol = (
  ctx: Ctx,
  brand: Brand,
  cx: number,
  cy: number,
  size: number,
  color: string,
  cut: string,
) => {
  const image = brand.logoImage;
  if (image) {
    const ratio = image.naturalWidth / Math.max(1, image.naturalHeight);
    const w = ratio >= 1 ? size : size * ratio;
    const h = ratio >= 1 ? size / ratio : size;
    ctx.drawImage(image, cx - w / 2, cy - h / 2, w, h);
    return;
  }

  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();

  switch (brand.logo) {
    case "gota":
      ctx.moveTo(0, -0.5);
      ctx.bezierCurveTo(0.1, -0.28, 0.36, -0.06, 0.36, 0.14);
      ctx.arc(0, 0.14, 0.36, 0, Math.PI);
      ctx.bezierCurveTo(-0.36, -0.06, -0.1, -0.28, 0, -0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = cut;
      ctx.lineWidth = 0.065;
      ctx.arc(0, 0.14, 0.21, Math.PI * 0.56, Math.PI * 0.94);
      ctx.stroke();
      break;
    case "rayo":
      ctx.moveTo(0.12, -0.5);
      ctx.lineTo(-0.32, 0.08);
      ctx.lineTo(-0.03, 0.08);
      ctx.lineTo(-0.14, 0.5);
      ctx.lineTo(0.32, -0.1);
      ctx.lineTo(0.03, -0.1);
      ctx.closePath();
      ctx.fill();
      break;
    case "hoja":
      ctx.moveTo(-0.4, 0.4);
      ctx.bezierCurveTo(-0.5, -0.2, -0.1, -0.5, 0.42, -0.42);
      ctx.bezierCurveTo(0.5, 0.1, 0.2, 0.5, -0.4, 0.4);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = cut;
      ctx.lineWidth = 0.05;
      ctx.moveTo(-0.3, 0.3);
      ctx.quadraticCurveTo(-0.02, 0.06, 0.2, -0.2);
      ctx.stroke();
      break;
    case "estrella":
      ctx.moveTo(0, -0.5);
      ctx.quadraticCurveTo(0.07, -0.07, 0.5, 0);
      ctx.quadraticCurveTo(0.07, 0.07, 0, 0.5);
      ctx.quadraticCurveTo(-0.07, 0.07, -0.5, 0);
      ctx.quadraticCurveTo(-0.07, -0.07, 0, -0.5);
      ctx.fill();
      break;
    case "onda":
      ctx.lineWidth = 0.1;
      for (const y of [-0.26, 0, 0.26]) {
        ctx.moveTo(-0.44, y);
        ctx.bezierCurveTo(-0.26, y - 0.2, -0.18, y + 0.2, 0, y);
        ctx.bezierCurveTo(0.18, y - 0.2, 0.26, y + 0.2, 0.44, y);
      }
      ctx.stroke();
      break;
    default:
      break;
  }
  ctx.restore();
};

// --- Labels -----------------------------------------------------------------

/**
 * The small print on the back: symbol, name, lines standing in for text and a
 * bar code. `x` is the centre of the block, `width` what it may take.
 */
const backBlock = (ctx: Ctx, brand: Brand, x: number, width: number, h: number) => {
  const { palette, fonts } = brand;
  const ink = inkOn(palette.primary);
  const left = x - width / 2;

  ctx.save();
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  let nameX = left;
  if (hasSymbol(brand)) {
    symbol(ctx, brand, left + h * 0.03, h * 0.2, h * 0.06, palette.secondary, palette.primary);
    nameX += h * 0.08;
  }
  spacing(ctx, 0);
  ctx.fillStyle = ink;
  fit(ctx, brand.nombre, 800, fonts.display, h * 0.07, width - (nameX - left));
  ctx.fillText(brand.nombre, nameX, h * 0.224);

  // Lines of "text": deterministic lengths, so the label never flickers.
  const random = createRandom(11);
  ctx.globalAlpha = 0.42;
  for (let row = 0; row < 9; row++) {
    const length = row % 3 === 2 ? 0.45 + random() * 0.25 : 0.82 + random() * 0.18;
    box(ctx, left, h * (0.29 + row * 0.03), width * length, h * 0.011, h * 0.006, ink);
  }
  ctx.globalAlpha = 1;

  // Bar code
  const codeW = Math.min(width, h * 0.22);
  const codeH = h * 0.12;
  const codeY = h * 0.6;
  box(ctx, left, codeY, codeW, codeH, h * 0.012, WHITE);
  ctx.fillStyle = INK;
  let bar = left + codeW * 0.07;
  const end = left + codeW * 0.93;
  while (bar < end) {
    const thick = codeW * (0.008 + random() * 0.022);
    ctx.fillRect(bar, codeY + codeH * 0.14, Math.min(thick, end - bar), codeH * 0.72);
    bar += thick + codeW * (0.008 + random() * 0.018);
  }
  ctx.restore();
};

/**
 * The label.
 *  - `wrap: true`  a sheet that goes all the way round a can: its centre is
 *                  the front, its two ends meet at the back;
 *  - `wrap: false` the front face of a box.
 */
export const paintLabel = (ctx: Ctx, w: number, h: number, brand: Brand, wrapped: boolean) => {
  const { palette, fonts } = brand;
  const ink = inkOn(palette.primary);
  const inkBand = inkOn(palette.secondary);
  const cx = w / 2;
  // On a can only the middle of the sheet faces the camera.
  const front = wrapped ? w * 0.26 : w * 0.8;

  ctx.fillStyle = palette.primary;
  ctx.fillRect(0, 0, w, h);

  if (wrapped) {
    // Deeper colour towards the base, and a thin ring under the shoulder.
    const shade = ctx.createLinearGradient(0, h * 0.4, 0, h);
    shade.addColorStop(0, "rgba(0, 0, 0, 0)");
    shade.addColorStop(1, "rgba(0, 0, 0, 0.24)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = palette.secondary;
    ctx.fillRect(0, h * 0.055, w, h * 0.012);
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Symbol on a disc of the second colour.
  const marked = hasSymbol(brand);
  if (marked) {
    const y = h * (wrapped ? 0.25 : 0.2);
    const radius = h * 0.1;
    if (brand.logoImage) {
      symbol(ctx, brand, cx, y, radius * 2.1, ink, palette.primary);
    } else {
      disc(ctx, cx, y, radius, palette.secondary);
      symbol(ctx, brand, cx, y, radius * 1.18, inkBand, palette.secondary);
    }
  }

  // Name, as big as the front allows.
  const nameY = h * (marked ? (wrapped ? 0.545 : 0.47) : 0.44);
  spacing(ctx, 0);
  const size = fit(ctx, brand.nombre, 800, fonts.display, h * (wrapped ? 0.27 : 0.2), front);
  ctx.fillStyle = ink;
  // Capitals are about 0.72 em tall: centre them on nameY.
  ctx.fillText(brand.nombre, cx, nameY + size * 0.36);

  // Tagline
  if (brand.eslogan) {
    const tag = brand.eslogan.toUpperCase();
    const tagSize = h * 0.033;
    spacing(ctx, tagSize * 0.14);
    fit(ctx, tag, 500, fonts.mono, tagSize, front);
    ctx.globalAlpha = 0.92;
    ctx.fillText(tag, cx, nameY + size * 0.36 + tagSize * 2.3);
    ctx.globalAlpha = 1;
  }

  const detail = brand.detalle.toUpperCase();
  if (wrapped) {
    // A wavy band round the base. A whole number of waves, so the seam matches.
    const top = h * 0.815;
    const amplitude = h * 0.02;
    const waves = 7;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 6) {
      ctx.lineTo(x, top + Math.sin((x / w) * waves * TAU) * amplitude);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fillStyle = palette.secondary;
    ctx.fill();

    if (detail) {
      const detailSize = h * 0.046;
      spacing(ctx, detailSize * 0.1);
      fit(ctx, detail, 800, fonts.display, detailSize, front);
      ctx.fillStyle = inkBand;
      ctx.fillText(detail, cx, h * 0.93);
    }

    // The back of the can is where the two ends of the sheet meet.
    backBlock(ctx, brand, 0, w * 0.2, h);
    backBlock(ctx, brand, w, w * 0.2, h);
  } else {
    // A block of the second colour at the foot of the face.
    const margin = w * 0.075;
    const top = h * 0.74;
    box(ctx, margin, top, w - margin * 2, h - top - margin, w * 0.03, palette.secondary);
    if (detail) {
      const detailSize = h * 0.07;
      spacing(ctx, detailSize * 0.06);
      const used = fit(ctx, detail, 800, fonts.display, detailSize, w - margin * 4);
      ctx.fillStyle = inkBand;
      ctx.fillText(detail, cx, (top + h - margin) / 2 + used * 0.36);
    }
  }
  spacing(ctx, 0);
};

/** The back face of a box. */
export const paintBack = (ctx: Ctx, w: number, h: number, brand: Brand) => {
  ctx.fillStyle = brand.palette.primary;
  ctx.fillRect(0, 0, w, h);
  backBlock(ctx, brand, w / 2, w * 0.72, h);
};

/** A narrow side of a box: the name running up it. */
export const paintSide = (ctx: Ctx, w: number, h: number, brand: Brand) => {
  const { palette, fonts } = brand;
  ctx.fillStyle = palette.primary;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  spacing(ctx, 0);
  const size = fit(ctx, brand.nombre, 800, fonts.display, w * 0.62, h * 0.72);
  ctx.fillStyle = palette.secondary;
  ctx.fillText(brand.nombre, 0, size * 0.36);
  ctx.restore();
};

// --- Phone screens ----------------------------------------------------------

const statusBar = (ctx: Ctx, w: number, h: number, u: number, ink: string, fonts: Fonts) => {
  ctx.save();
  ctx.fillStyle = ink;
  ctx.strokeStyle = ink;
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  spacing(ctx, 0);
  setFont(ctx, 600, u * 4.1, fonts.sans);
  ctx.fillText("9:41", u * 8, u * 8.2);
  // Signal
  for (let i = 0; i < 4; i++) {
    const height = u * (1.2 + i * 0.75);
    ctx.fillRect(u * (70 + i * 1.7), u * 8.2 - height, u * 1.1, height);
  }
  // Battery
  ctx.lineWidth = u * 0.4;
  ctx.beginPath();
  ctx.roundRect(u * 82, u * 4.6, u * 9.4, u * 4, u * 1.1);
  ctx.stroke();
  box(ctx, u * 82.9, u * 5.5, u * 5.6, u * 2.2, u * 0.5, ink);
  // Home indicator
  ctx.globalAlpha = 0.55;
  box(ctx, u * 34, h - u * 3.4, u * 32, u * 1.3, u * 0.65, ink);
  ctx.restore();
};

const paintInicio = (ctx: Ctx, w: number, h: number, brand: Brand) => {
  const { palette, fonts } = brand;
  const u = w / 100;
  const ink = inkOn(palette.primary);
  const inkButton = inkOn(palette.secondary);
  const cx = w / 2;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, mix(palette.primary, WHITE, 0.08));
  sky.addColorStop(1, mix(palette.primary, "#000000", 0.46));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // A big sun of the second colour cut by the corner, rings at the foot.
  disc(ctx, w * 0.9, h * 0.08, w * 0.44, palette.secondary);
  ctx.strokeStyle = mix(palette.primary, WHITE, 0.3);
  ctx.lineWidth = u * 0.5;
  for (const radius of [0.46, 0.62, 0.78]) {
    ctx.beginPath();
    ctx.arc(w * 0.08, h * 0.9, w * radius, 0, TAU);
    ctx.stroke();
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const marked = hasSymbol(brand);
  if (marked) symbol(ctx, brand, cx, h * 0.39, u * 27, ink, palette.primary);

  spacing(ctx, 0);
  const nameY = h * (marked ? 0.555 : 0.47);
  const size = fit(ctx, brand.nombre, 800, fonts.display, u * 23, u * 82);
  ctx.fillStyle = ink;
  ctx.fillText(brand.nombre, cx, nameY);

  if (brand.eslogan) {
    fit(ctx, brand.eslogan, 500, fonts.sans, u * 4.8, u * 82);
    ctx.globalAlpha = 0.88;
    ctx.fillText(brand.eslogan, cx, nameY + size * 0.1 + u * 8);
    ctx.globalAlpha = 1;
  }

  // Button and page dots
  box(ctx, u * 16, h * 0.775, u * 68, u * 14, u * 7, palette.secondary);
  setFont(ctx, 600, u * 4.9, fonts.sans);
  ctx.fillStyle = inkButton;
  ctx.fillText("Empezar", cx, h * 0.775 + u * 8.7);

  ctx.globalAlpha = 0.9;
  box(ctx, cx - u * 6, h * 0.895, u * 6, u * 1.6, u * 0.8, ink);
  ctx.globalAlpha = 0.4;
  disc(ctx, cx + u * 3, h * 0.895 + u * 0.8, u * 0.8, ink);
  disc(ctx, cx + u * 6.4, h * 0.895 + u * 0.8, u * 0.8, ink);
  ctx.globalAlpha = 1;

  statusBar(ctx, w, h, u, ink, fonts);
};

const header = (ctx: Ctx, brand: Brand, u: number, symbolColor: string, text: string, behind: string) => {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let x = u * 7;
  if (hasSymbol(brand)) {
    symbol(ctx, brand, u * 11, u * 20, u * 8.5, symbolColor, behind);
    x = u * 17.5;
  }
  spacing(ctx, 0);
  fit(ctx, brand.nombre, 800, brand.fonts.display, u * 9, u * 56);
  ctx.fillStyle = text;
  ctx.fillText(brand.nombre, x, u * 23.2);
};

const tabBar = (ctx: Ctx, w: number, h: number, u: number, fill: string, idle: string, active: string) => {
  ctx.fillStyle = fill;
  ctx.fillRect(0, h - u * 23, w, u * 23);
  [14, 38, 62, 86].forEach((x, i) => {
    if (i === 0) {
      box(ctx, u * (x - 3.4), h - u * 17.4, u * 6.8, u * 6.8, u * 2, active);
      box(ctx, u * (x - 1.6), h - u * 8.6, u * 3.2, u * 1, u * 0.5, active);
    } else if (i % 2 === 1) {
      disc(ctx, u * x, h - u * 14, u * 3.3, idle);
    } else {
      box(ctx, u * (x - 3.2), h - u * 17.2, u * 6.4, u * 6.4, u * 1.6, idle);
    }
  });
};

const paintTarjetas = (ctx: Ctx, w: number, h: number, brand: Brand) => {
  const { palette, fonts } = brand;
  const u = w / 100;
  const paper = mix(WHITE, palette.primary, 0.06);
  const dark = "#12151b";
  const soft = mix(dark, paper, 0.72);
  const ink = inkOn(palette.primary);

  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, w, h);

  header(ctx, brand, u, palette.primary, dark, paper);
  disc(ctx, u * 88.5, u * 20, u * 4.8, palette.secondary);

  // Hero card
  const top = u * 30;
  const cardH = u * 64;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(u * 6, top, u * 88, cardH, u * 6);
  ctx.clip();
  ctx.fillStyle = palette.primary;
  ctx.fillRect(u * 6, top, u * 88, cardH);
  disc(ctx, u * 84, top + u * 10, u * 24, palette.secondary);
  ctx.strokeStyle = mix(palette.primary, WHITE, 0.3);
  ctx.lineWidth = u * 0.5;
  ctx.beginPath();
  ctx.arc(u * 84, top + u * 10, u * 33, 0, TAU);
  ctx.stroke();
  ctx.restore();

  if (brand.detalle) {
    ctx.textAlign = "left";
    setFont(ctx, 600, u * 3.5, fonts.sans);
    const pill = ctx.measureText(brand.detalle).width + u * 7;
    ctx.globalAlpha = 0.2;
    box(ctx, u * 12, top + u * 8, pill, u * 8, u * 4, ink);
    ctx.globalAlpha = 1;
    ctx.fillStyle = ink;
    ctx.fillText(brand.detalle, u * 15.5, top + u * 13.3);
  }
  setFont(ctx, 600, u * 7.4, fonts.sans);
  ctx.fillStyle = ink;
  ctx.textAlign = "left";
  const lines = wrap(ctx, brand.eslogan || brand.nombre, u * 62, 3);
  lines.forEach((line, i) => {
    ctx.fillText(line, u * 12, top + cardH - u * 9 - (lines.length - 1 - i) * u * 9.2);
  });

  // List
  box(ctx, u * 6, u * 102, u * 30, u * 3.6, u * 1.8, dark);
  const tints = [mix(palette.primary, WHITE, 0.72), palette.secondary, mix(palette.primary, WHITE, 0.4)];
  for (let row = 0; row < 3; row++) {
    const y = u * (112 + row * 31);
    box(ctx, u * 6, y, u * 88, u * 27, u * 5, WHITE);
    box(ctx, u * 10, y + u * 4.5, u * 18, u * 18, u * 4, tints[row]);
    box(ctx, u * 33, y + u * 8, u * (38 - row * 5), u * 3.4, u * 1.7, dark);
    box(ctx, u * 33, y + u * 15, u * (24 + row * 4), u * 2.8, u * 1.4, soft);
    box(ctx, u * 75, y + u * 9.5, u * 14, u * 8, u * 4, mix(paper, palette.primary, 0.16));
  }

  tabBar(ctx, w, h, u, WHITE, soft, palette.primary);
  statusBar(ctx, w, h, u, dark, fonts);
};

const paintPanel = (ctx: Ctx, w: number, h: number, brand: Brand) => {
  const { palette, fonts } = brand;
  const u = w / 100;
  const night = mix("#0d0f14", palette.primary, 0.1);
  const card = mix(night, WHITE, 0.07);
  const light = "#f2f4f7";
  const dim = mix(light, night, 0.5);
  const inkPill = inkOn(palette.secondary);
  const bar = contrast(palette.primary, card) >= 2.2 ? palette.primary : mix(palette.primary, WHITE, 0.35);

  ctx.fillStyle = night;
  ctx.fillRect(0, 0, w, h);
  header(ctx, brand, u, palette.secondary, light, night);

  // Big figure
  box(ctx, u * 6, u * 30, u * 88, u * 50, u * 6, card);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  spacing(ctx, 0);
  fit(ctx, brand.eslogan || brand.nombre, 500, fonts.sans, u * 4, u * 76);
  ctx.fillStyle = dim;
  ctx.fillText(brand.eslogan || brand.nombre, u * 12, u * 41.5);
  setFont(ctx, 800, u * 25, fonts.display);
  ctx.fillStyle = light;
  ctx.fillText("1.284", u * 12, u * 70);
  box(ctx, u * 63, u * 57, u * 25, u * 9.6, u * 4.8, palette.secondary);
  setFont(ctx, 600, u * 4.4, fonts.sans);
  ctx.fillStyle = inkPill;
  ctx.textAlign = "center";
  ctx.fillText("+12 %", u * 75.5, u * 63.4);

  // Bars
  box(ctx, u * 6, u * 86, u * 88, u * 66, u * 6, card);
  ctx.globalAlpha = 0.16;
  for (let line = 0; line < 3; line++) {
    ctx.fillStyle = light;
    ctx.fillRect(u * 12, u * (100 + line * 15), u * 76, u * 0.3);
  }
  ctx.globalAlpha = 1;
  const random = createRandom(23);
  const heights = Array.from({ length: 7 }, (_, i) => 0.3 + random() * 0.4 + i * 0.045);
  heights.forEach((value, i) => {
    const tall = u * 46 * Math.min(1, value);
    box(ctx, u * (13 + i * 11.2), u * 144 - tall, u * 6.6, tall, u * 2, i === 6 ? palette.secondary : bar);
  });

  // Tiles
  for (const [i, x] of [6, 52].entries()) {
    box(ctx, u * x, u * 158, u * 42, u * 28, u * 5, card);
    box(ctx, u * (x + 5), u * 165, u * 16, u * 2.6, u * 1.3, dim);
    box(ctx, u * (x + 5), u * 173, u * (i === 0 ? 24 : 18), u * 5, u * 2.5, light);
    ctx.lineWidth = u * 1.6;
    ctx.lineCap = "round";
    ctx.strokeStyle = mix(card, WHITE, 0.12);
    ctx.beginPath();
    ctx.arc(u * (x + 34), u * 172, u * 4.6, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = i === 0 ? bar : palette.secondary;
    ctx.beginPath();
    ctx.arc(u * (x + 34), u * 172, u * 4.6, -Math.PI / 2, -Math.PI / 2 + TAU * (i === 0 ? 0.68 : 0.42));
    ctx.stroke();
  }

  tabBar(ctx, w, h, u, card, dim, palette.secondary);
  statusBar(ctx, w, h, u, light, fonts);
};

/**
 * The phone's screen: one of the built-in layouts, or a screenshot that
 * covers it.
 */
export const paintScreen = (
  ctx: Ctx,
  w: number,
  h: number,
  brand: Brand,
  pantalla: string,
  image: HTMLImageElement | null,
) => {
  if (image) {
    const scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
    const iw = image.naturalWidth * scale;
    const ih = image.naturalHeight * scale;
    ctx.drawImage(image, (w - iw) / 2, (h - ih) / 2, iw, ih);
    return;
  }
  if (pantalla === "tarjetas") paintTarjetas(ctx, w, h, brand);
  else if (pantalla === "panel") paintPanel(ctx, w, h, brand);
  else paintInicio(ctx, w, h, brand);
};

/** A soft round spot, white in the middle: the mask of shadows and glows. */
export const paintSpot = (ctx: Ctx, w: number, h: number) => {
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, w, h);
  const spot = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  spot.addColorStop(0, "#ffffff");
  spot.addColorStop(0.35, "#b4b4b4");
  spot.addColorStop(0.7, "#383838");
  spot.addColorStop(1, "#000000");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
};
