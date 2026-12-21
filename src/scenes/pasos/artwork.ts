/**
 * What is painted by code in the "pasos" scene: the board-marked concrete of
 * the wall, the terrazzo of the treads, the number on each tread's front and
 * the shape of the light an LED throws on the wall. Every function is
 * deterministic: the same arguments paint the same pixels.
 */
import { createRandom } from "../../lib/prng";

type Paint = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) => void;

/** World size of one tile of the wall texture, in units (metres). */
export const CONCRETE_TILE = 2.4;
/** World size of one tile of the terrazzo. */
export const TERRAZZO_TILE = 0.9;

export type ConcreteColors = { base: string; dark: string; light: string };

/**
 * Board-marked concrete, one tile of 2.4 × 2.4 m: cloudy patches, the seams
 * of two rows of formwork panels and the plugged holes of their ties.
 */
export const paintConcrete =
  (colors: ConcreteColors, seed = 7): Paint =>
  (context, width, height) => {
    const random = createRandom(seed);
    context.fillStyle = colors.base;
    context.fillRect(0, 0, width, height);

    // Cloudy patches: where the mix was wetter or the pour slower.
    for (let index = 0; index < 160; index++) {
      const x = random() * width;
      const y = random() * height;
      const radius = (0.04 + random() * 0.16) * width;
      const tone = random() < 0.5 ? colors.dark : colors.light;
      const patch = context.createRadialGradient(x, y, 0, x, y, radius);
      patch.addColorStop(0, tone);
      patch.addColorStop(1, `${tone}00`);
      context.globalAlpha = 0.05 + random() * 0.08;
      context.fillStyle = patch;
      // Drawn three times across the edges, so the tile repeats seamlessly.
      for (const dx of [-width, 0, width]) {
        for (const dy of [-height, 0, height]) {
          context.fillRect(
            x + dx - radius,
            y + dy - radius,
            radius * 2,
            radius * 2,
          );
        }
      }
    }

    // Fine pitting: tiny dark specks.
    for (let index = 0; index < 2600; index++) {
      context.globalAlpha = 0.12 + random() * 0.25;
      context.fillStyle = random() < 0.8 ? colors.dark : colors.light;
      const size = 0.6 + random() * random() * 2.6;
      context.fillRect(random() * width, random() * height, size, size);
    }
    context.globalAlpha = 1;

    // Two rows of panels, 2.4 × 1.2 m, the second shifted by half a panel.
    const unit = width / CONCRETE_TILE;
    const seam = (x0: number, y0: number, x1: number, y1: number) => {
      context.strokeStyle = colors.dark;
      context.globalAlpha = 0.55;
      context.lineWidth = Math.max(1.5, unit * 0.006);
      context.beginPath();
      context.moveTo(x0, y0);
      context.lineTo(x1, y1);
      context.stroke();
      // The lip the board left beside it catches the light.
      context.strokeStyle = colors.light;
      context.globalAlpha = 0.25;
      context.lineWidth = Math.max(1, unit * 0.003);
      context.beginPath();
      context.moveTo(x0 + (y0 === y1 ? 0 : 2), y0 + (y0 === y1 ? 2 : 0));
      context.lineTo(x1 + (y0 === y1 ? 0 : 2), y1 + (y0 === y1 ? 2 : 0));
      context.stroke();
      context.globalAlpha = 1;
    };
    seam(0, height / 2, width, height / 2);
    seam(0, 1, width, 1);
    seam(width / 2, 0, width / 2, height / 2);
    seam(1, height / 2, 1, height);

    // Tie holes: three across and two up in each panel, plugged and a touch darker.
    const hole = unit * 0.022;
    for (let row = 0; row < 2; row++) {
      const offset = row === 0 ? width / 2 : 0;
      for (let across = 0; across < 6; across++) {
        for (let up = 0; up < 2; up++) {
          const x = (offset + ((across + 0.5) / 6) * width) % width;
          const y = (row * height) / 2 + ((up + 0.5) / 2) * (height / 2);
          const ring = context.createRadialGradient(x, y, 0, x, y, hole * 1.8);
          ring.addColorStop(0, colors.dark);
          ring.addColorStop(0.55, colors.dark);
          ring.addColorStop(0.7, colors.light);
          ring.addColorStop(1, `${colors.base}00`);
          context.globalAlpha = 0.7;
          context.fillStyle = ring;
          context.fillRect(x - hole * 2, y - hole * 2, hole * 4, hole * 4);
        }
      }
    }
    context.globalAlpha = 1;
  };

export type TerrazzoColors = {
  base: string;
  chips: readonly string[];
  weights: readonly number[];
};

/** Polished terrazzo, one tile of 0.9 × 0.9 m: chips of stone and glass in a pale binder. */
export const paintTerrazzo =
  (colors: TerrazzoColors, seed = 11): Paint =>
  (context, width, height) => {
    const random = createRandom(seed);
    context.fillStyle = colors.base;
    context.fillRect(0, 0, width, height);
    const total = colors.weights.reduce((sum, weight) => sum + weight, 0);
    const pick = () => {
      let roll = random() * total;
      for (let index = 0; index < colors.chips.length; index++) {
        roll -= colors.weights[index];
        if (roll <= 0) return colors.chips[index];
      }
      return colors.chips[0];
    };

    for (let index = 0; index < 1400; index++) {
      const big = random() < 0.08;
      const size =
        (big ? 0.012 + random() * 0.018 : 0.003 + random() * random() * 0.01) *
        width;
      const x = random() * width;
      const y = random() * height;
      const sides = 4 + Math.floor(random() * 4);
      const turn = random() * Math.PI;
      context.fillStyle = pick();
      context.globalAlpha = 0.85 + random() * 0.15;
      for (const dx of [-width, 0, width]) {
        for (const dy of [-height, 0, height]) {
          if (x + dx < -size * 2 || x + dx > width + size * 2) continue;
          if (y + dy < -size * 2 || y + dy > height + size * 2) continue;
          context.beginPath();
          for (let corner = 0; corner < sides; corner++) {
            const angle = turn + (corner / sides) * Math.PI * 2;
            const reach = size * (0.65 + random() * 0.5);
            const px = x + dx + Math.cos(angle) * reach;
            const py = y + dy + Math.sin(angle) * reach;
            if (corner === 0) context.moveTo(px, py);
            else context.lineTo(px, py);
          }
          context.closePath();
          context.fill();
        }
      }
    }
    context.globalAlpha = 1;
  };

/**
 * The number of a step, as engraved on the front of its tread: «01» on the
 * left and a short rule after it. Transparent around it: a decal.
 */
export const paintStepNumber =
  (label: string, ink: string, font: string): Paint =>
  (context, width, height) => {
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.textBaseline = "middle";
    context.font = `600 ${Math.round(height * 0.5)}px ${font}`;
    const left = height * 0.42;
    context.fillText(label, left, height * 0.53);
    const end = left + context.measureText(label).width + height * 0.28;
    context.fillRect(
      end,
      height * 0.5,
      height * 0.9,
      Math.max(2, height * 0.04),
    );
  };

/**
 * The light an LED strip under a tread leaves on the wall below it: brightest
 * just under the strip, fading down and towards both ends. A mask (alpha map).
 */
export const paintWash: Paint = (context, width, height) => {
  context.fillStyle = "#000000";
  context.fillRect(0, 0, width, height);
  const image = context.getImageData(0, 0, width, height);
  for (let y = 0; y < height; y++) {
    // 0 at the strip, 1 at the bottom of the mask.
    const down = y / (height - 1);
    const fall = Math.pow(1 - down, 2.2);
    for (let x = 0; x < width; x++) {
      const across = Math.abs(x / (width - 1) - 0.5) * 2;
      // The pool spreads as it falls, like a real beam.
      const spread = 0.62 + 0.38 * down;
      const side = Math.max(0, 1 - Math.pow(across / spread, 3));
      const value = Math.round(255 * fall * side);
      const at = (y * width + x) * 4;
      image.data[at] = value;
      image.data[at + 1] = value;
      image.data[at + 2] = value;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
};
