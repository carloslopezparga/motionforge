import { Path, type Vector2 } from "three";
import type { ObjetoId } from "../../formats/boceto";

/**
 * The objects of the "boceto" format. Each is a handful of outlines turned
 * round an axis, and that one description is used twice: the pencil draws it
 * on the paper and the lathe builds it in 3D, so the drawing and the object
 * can never disagree.
 */

/** What a part is coated with once the object is finished. */
export type Tone = "principal" | "secundario" | "metal" | "luz";

export type Part = {
  /** Its outline from the axis outwards, bottom first: x = radius, y = height. */
  profile: Vector2[];
  tone: Tone;
  /** Thin and open (a lampshade): seen from inside as well. */
  open?: boolean;
};

export type Design = {
  parts: Part[];
  height: number;
  radius: number;
  /** Heights where the drawing marks an edge and a ring lifts off the paper. */
  rings: number[];
};

const outline = (draw: (path: Path) => void, detail = 10): Vector2[] => {
  const path = new Path();
  draw(path);
  return path.getPoints(detail);
};

const botella = (): Part[] => [
  {
    tone: "principal",
    profile: outline((p) => {
      p.moveTo(0, 0);
      p.lineTo(0.2, 0);
      p.quadraticCurveTo(0.24, 0, 0.24, 0.045);
      p.lineTo(0.24, 0.72);
      p.bezierCurveTo(0.24, 0.87, 0.125, 0.85, 0.125, 0.98);
      p.lineTo(0.125, 1.04);
    }),
  },
  // A band to hold it by.
  {
    tone: "secundario",
    profile: outline((p) => {
      p.moveTo(0.24, 0.3);
      p.quadraticCurveTo(0.249, 0.3, 0.249, 0.31);
      p.lineTo(0.249, 0.41);
      p.quadraticCurveTo(0.249, 0.42, 0.24, 0.42);
    }, 5),
  },
  // The cap.
  {
    tone: "metal",
    profile: outline((p) => {
      p.moveTo(0.125, 1.04);
      p.lineTo(0.145, 1.04);
      p.lineTo(0.145, 1.19);
      p.quadraticCurveTo(0.145, 1.235, 0.1, 1.235);
      p.lineTo(0, 1.235);
    }, 6),
  },
];

const jarron = (): Part[] => [
  {
    tone: "principal",
    profile: outline((p) => {
      p.moveTo(0, 0);
      p.lineTo(0.15, 0);
      p.quadraticCurveTo(0.19, 0, 0.2, 0.03);
      p.bezierCurveTo(0.26, 0.2, 0.36, 0.3, 0.36, 0.5);
      p.bezierCurveTo(0.36, 0.72, 0.13, 0.76, 0.13, 0.93);
      p.bezierCurveTo(0.13, 1.0, 0.2, 1.02, 0.21, 1.08);
      // The lip, and a little of the inside.
      p.lineTo(0.185, 1.08);
      p.bezierCurveTo(0.17, 1.03, 0.105, 1.0, 0.105, 0.93);
      p.lineTo(0.105, 0.82);
      p.lineTo(0, 0.82);
    }, 14),
  },
  // A ring round its neck.
  {
    tone: "secundario",
    profile: outline((p) => {
      p.moveTo(0.131, 0.89);
      p.quadraticCurveTo(0.142, 0.89, 0.142, 0.9);
      p.lineTo(0.142, 0.945);
      p.quadraticCurveTo(0.142, 0.955, 0.131, 0.955);
    }, 5),
  },
];

const lampara = (): Part[] => [
  // Foot and stem.
  {
    tone: "metal",
    profile: outline((p) => {
      p.moveTo(0, 0);
      p.lineTo(0.22, 0);
      p.quadraticCurveTo(0.238, 0, 0.238, 0.02);
      p.lineTo(0.225, 0.045);
      p.bezierCurveTo(0.1, 0.06, 0.04, 0.08, 0.03, 0.17);
      p.lineTo(0.028, 0.6);
      p.lineTo(0.05, 0.62);
      p.lineTo(0.05, 0.66);
      p.lineTo(0, 0.66);
    }, 10),
  },
  // The shade: out and back, so it has a thickness.
  {
    tone: "luz",
    open: true,
    profile: outline((p) => {
      p.moveTo(0.355, 0.58);
      p.lineTo(0.365, 0.58);
      p.lineTo(0.205, 1.12);
      p.lineTo(0.195, 1.12);
    }, 2),
  },
  // The ring the shade hangs from: it closes its top.
  {
    tone: "luz",
    profile: outline((p) => {
      p.moveTo(0.02, 1.102);
      p.lineTo(0.2, 1.102);
      p.lineTo(0.2, 1.114);
      p.lineTo(0.02, 1.114);
    }, 1),
  },
  // The knob on top.
  {
    tone: "secundario",
    profile: outline((p) => {
      p.moveTo(0.02, 1.1);
      p.lineTo(0.02, 1.13);
      p.quadraticCurveTo(0.045, 1.14, 0.04, 1.165);
      p.quadraticCurveTo(0.035, 1.19, 0, 1.19);
    }, 6),
  },
];

const BUILDERS: Record<ObjetoId, () => Part[]> = { botella, jarron, lampara };

/** Heights, as fractions of the object's, where a ring lifts off the paper. */
const RINGS: Record<ObjetoId, number[]> = {
  botella: [0, 0.035, 0.25, 0.34, 0.47, 0.585, 0.7, 0.8, 0.845, 0.965, 1],
  jarron: [0, 0.03, 0.17, 0.3, 0.46, 0.6, 0.72, 0.86, 0.94, 1],
  lampara: [0, 0.04, 0.14, 0.32, 0.5, 0.56, 0.68, 0.8, 0.94, 1],
};

/**
 * How wide the object is at a height: the outermost outline that crosses it.
 * It is what the rings and the plan view are drawn with.
 */
export const radiusAt = (parts: Part[], height: number): number => {
  let widest = 0;
  for (const { profile } of parts) {
    for (let index = 0; index + 1 < profile.length; index++) {
      const a = profile[index];
      const b = profile[index + 1];
      const low = Math.min(a.y, b.y);
      const high = Math.max(a.y, b.y);
      if (height < low - 1e-6 || height > high + 1e-6) continue;
      const t = high - low < 1e-6 ? 0.5 : (height - a.y) / (b.y - a.y);
      widest = Math.max(widest, a.x + (b.x - a.x) * Math.min(1, Math.max(0, t)));
    }
  }
  return widest;
};

export const designOf = (id: ObjetoId): Design => {
  const parts = BUILDERS[id]();
  let height = 0;
  let radius = 0;
  for (const { profile } of parts) {
    for (const point of profile) {
      height = Math.max(height, point.y);
      radius = Math.max(radius, point.x);
    }
  }
  return { parts, height, radius, rings: RINGS[id].map((share) => share * height) };
};
