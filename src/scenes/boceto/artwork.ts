import { mix } from "../../formats/palette";
import { createRandom } from "../../lib/prng";

/**
 * What is printed or written on the sheet of the "boceto" format: the paper
 * itself (its fibres, its dot grid, its printed border) and the lettering of
 * the measurements. Painted on a canvas, the same pixels on every machine.
 */

export type PaperColors = {
  paper: string;
  /** The printed dots and border. */
  print: string;
};

export const paperColors = (light: boolean): PaperColors => {
  const paper = light ? "#fbf8f1" : "#ece5d6";
  return { paper, print: mix(paper, "#4f6591", 0.42) };
};

/** A sheet of drawing paper: `across` is how many dots fit in its width. */
export const paintPaper = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  colors: PaperColors,
  across: number,
): void => {
  const random = createRandom(73);
  ctx.fillStyle = colors.paper;
  ctx.fillRect(0, 0, width, height);

  // Fibres: paper is never one flat colour.
  for (let index = 0; index < 2600; index++) {
    const x = random() * width;
    const y = random() * height;
    const reach = (0.004 + random() * 0.012) * width;
    const turn = random() * Math.PI;
    ctx.strokeStyle = random() > 0.5 ? "rgba(255, 255, 255, 0.35)" : "rgba(96, 82, 60, 0.07)";
    ctx.lineWidth = Math.max(1, width / 1400);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach);
    ctx.stroke();
  }

  // The dot grid a designer draws on.
  const step = width / across;
  const dot = Math.max(1, width / 900);
  ctx.fillStyle = colors.print;
  ctx.globalAlpha = 0.5;
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      ctx.beginPath();
      ctx.arc(x, y, dot, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // The printed border, with its corner marks.
  const inset = width * 0.028;
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = colors.print;
  ctx.lineWidth = Math.max(1.5, width / 700);
  ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
  ctx.globalAlpha = 1;
};

/**
 * A line of lettering, as large as fits in the box. Transparent around it:
 * the box is laid on the paper.
 */
export const paintNote = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
  font: string,
  ink: string,
  align: "left" | "center",
): void => {
  ctx.clearRect(0, 0, width, height);
  const label = text.trim();
  if (!label) return;
  let size = height * 0.74;
  ctx.font = `500 ${size}px ${font}`;
  const wide = ctx.measureText(label).width;
  const room = width * 0.97;
  if (wide > room) {
    size *= room / wide;
    ctx.font = `500 ${size}px ${font}`;
  }
  ctx.fillStyle = ink;
  ctx.textBaseline = "middle";
  ctx.textAlign = align === "left" ? "left" : "center";
  ctx.fillText(label, align === "left" ? 0 : width / 2, height * 0.54);
};
