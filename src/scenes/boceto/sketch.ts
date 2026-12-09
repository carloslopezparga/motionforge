import { BufferAttribute, BufferGeometry } from "three";
import { createRandom } from "../../lib/prng";
import { radiusAt, type Design } from "./designs";

/**
 * The pencil drawing of the "boceto" format: every line is a thin ribbon
 * lying on the paper, all of them in one geometry in the order a hand would
 * draw them. Showing the first N triangles shows the drawing so far, and the
 * end of the last one shown is where the pencil's tip is.
 *
 * Pure geometry from a seed: the same design gives the same drawing.
 */

type Point = [number, number];

/** One line of the drawing, on the paper: x to the right, z towards the viewer. */
export type Stroke = {
  points: Point[];
  /** Width of the line. */
  width: number;
  /** How dark: 1 is a firm line, 0.3 a construction line. */
  ink: number;
  /** A straight ruled line keeps its ends; a freehand one wobbles and tapers. */
  ruled?: boolean;
};

/** A line of writing on the sheet: where it goes and how it is set. */
export type Note = { centre: Point; width: number; depth: number; align: "left" | "center" };

/** Where things are on the sheet. */
export type Layout = {
  sheet: { width: number; depth: number; centre: Point };
  /** The axis of the side view, and where its base line is. */
  axis: number;
  base: number;
  /** Centre of the view from above: where the object will stand. */
  plan: Point;
  /** Where the dimension line of the height runs. */
  dimension: number;
  /** The measurements and the name in the title block. */
  notes: { height: Note; width: Note; title: Note };
  titleBlock: { centre: Point; width: number; depth: number };
};

export const layoutOf = (design: Design): Layout => {
  const sheet = { width: 1.76, depth: 2.72, centre: [0, -0.07] as Point };
  const margin = 0.07;
  // A wide object moves its axis left, so its height still fits beside it.
  const axis = -(0.08 + design.radius * 0.5);
  const base = 0.04;
  // ...and its view from above moves up, clear of the sheet's bottom edge.
  const plan: Point = [axis, 0.64 - Math.max(0, design.radius - 0.25) * 0.5];
  const dimension = axis + design.radius + 0.2;
  const room = sheet.centre[0] + sheet.width / 2 - margin - (dimension + 0.06);
  const titleBlock = { centre: [0.5, 1.12] as Point, width: 0.58, depth: 0.15 };
  return {
    sheet,
    axis,
    base,
    plan,
    dimension,
    notes: {
      height: {
        centre: [dimension + 0.06 + room / 2, base - design.height / 2],
        width: room,
        depth: 0.105,
        align: "left",
      },
      width: {
        centre: [axis, plan[1] + design.radius + 0.195],
        width: 0.62,
        depth: 0.095,
        align: "center",
      },
      title: {
        centre: titleBlock.centre,
        width: titleBlock.width - 0.06,
        depth: titleBlock.depth - 0.055,
        align: "center",
      },
    },
    titleBlock,
  };
};

const line = (from: Point, to: Point, steps = 2): Point[] =>
  Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  });

/** The lines of the drawing, in the order they are drawn. */
export const drawingOf = (design: Design, layout: Layout): { strokes: Stroke[]; marks: Record<string, number> } => {
  const { axis, base, plan } = layout;
  const { height, radius, parts } = design;
  const strokes: Stroke[] = [];
  /** Index of the first stroke of each stage: the texts appear with theirs. */
  const marks: Record<string, number> = {};
  const light = 0.0054;
  const firm = 0.0105;

  // 1. Construction: the axis, the ground, the box the object fits in.
  strokes.push({ points: line([axis, base - height - 0.14], [axis, plan[1] + radius + 0.1], 8), width: light, ink: 0.34, ruled: true });
  strokes.push({ points: line([axis - radius - 0.16, base], [axis + radius + 0.22, base], 4), width: light, ink: 0.4, ruled: true });
  strokes.push({ points: line([axis - radius - 0.1, base - height], [axis + radius + 0.1, base - height], 4), width: light, ink: 0.28, ruled: true });
  strokes.push({ points: line([axis + radius, base + 0.03], [axis + radius, base - height - 0.05], 6), width: light, ink: 0.24, ruled: true });
  strokes.push({ points: line([axis - radius, base + 0.03], [axis - radius, base - height - 0.05], 6), width: light, ink: 0.24, ruled: true });
  strokes.push({ points: line([axis - radius - 0.16, plan[1]], [axis + radius + 0.16, plan[1]], 4), width: light, ink: 0.34, ruled: true });

  // 2. The object from the side: each part's outline, one side and then the other.
  marks.outline = strokes.length;
  for (const [index, part] of parts.entries()) {
    // From the side only the outside shows: stop where the outline turns back
    // down into the object (the inside of a vase's neck).
    const top = Math.max(...part.profile.map((point) => point.y));
    let last = part.profile.findIndex((point) => point.y >= top - 1e-6);
    while (last + 1 < part.profile.length && part.profile[last + 1].y >= top - 1e-6) last++;
    const seen = part.profile.slice(0, last + 1);
    if (seen.length < 2) continue;
    const right: Point[] = seen.map((point) => [axis + point.x, base - point.y]);
    const left: Point[] = [...seen].reverse().map((point) => [axis - point.x, base - point.y]);
    strokes.push({ points: right, width: firm, ink: 0.92 });
    strokes.push({ points: left, width: firm, ink: 0.92 });
    // A second pass over the main part, as a hand would to firm the line up.
    if (index === 0) {
      strokes.push({ points: right, width: firm * 0.7, ink: 0.42 });
      strokes.push({ points: left, width: firm * 0.7, ink: 0.42 });
    }
  }
  // Its edges, bowed a little: they are circles seen from the side.
  for (const ring of design.rings.slice(1, -1)) {
    const reach = radiusAt(parts, ring);
    if (reach < 0.02) continue;
    const bow = Math.min(0.016, reach * 0.07);
    strokes.push({
      points: Array.from({ length: 13 }, (_, index): Point => {
        const t = index / 12;
        return [axis - reach + 2 * reach * t, base - ring + Math.sin(Math.PI * t) * bow];
      }),
      width: light * 1.1,
      ink: 0.5,
    });
  }

  // 3. The object from above: one circle per ring that has a width of its own.
  marks.plan = strokes.length;
  const circles: number[] = [];
  for (const ring of design.rings) {
    const reach = radiusAt(parts, ring);
    if (reach > 0.02 && !circles.some((other) => Math.abs(other - reach) < 0.012)) circles.push(reach);
  }
  circles.sort((a, b) => b - a);
  for (const [index, reach] of circles.entries()) {
    const steps = 56;
    const start = -2.2 + index * 0.9;
    strokes.push({
      // A little more than one turn: the ends of a hand-drawn circle overlap.
      points: Array.from({ length: steps + 1 }, (_, step): Point => {
        const angle = start + (step / steps) * Math.PI * 2.1;
        return [plan[0] + Math.cos(angle) * reach, plan[1] + Math.sin(angle) * reach];
      }),
      width: index === 0 ? firm : light * 1.4,
      ink: index === 0 ? 0.9 : 0.6,
    });
  }

  // 4. Shading: short strokes down one side.
  marks.shade = strokes.length;
  for (let index = 0; index < 11; index++) {
    const level = height * (0.1 + index * 0.055);
    const reach = radiusAt(parts, level);
    if (reach < 0.08) continue;
    strokes.push({
      points: line([axis + reach * 0.5, base - level - 0.035], [axis + reach * 0.9, base - level + 0.03], 3),
      width: light,
      ink: 0.36,
    });
  }

  // 5. Measurements: how tall, how wide.
  marks.height = strokes.length;
  const tall = layout.dimension;
  strokes.push({ points: line([axis + radius + 0.03, base], [tall + 0.05, base], 2), width: light, ink: 0.4, ruled: true });
  strokes.push({ points: line([axis + radius * 0.6, base - height], [tall + 0.05, base - height], 2), width: light, ink: 0.4, ruled: true });
  strokes.push({ points: line([tall, base], [tall, base - height], 8), width: light * 1.2, ink: 0.62, ruled: true });
  strokes.push({ points: line([tall - 0.022, base - 0.022], [tall + 0.022, base + 0.022], 1), width: light * 1.5, ink: 0.7, ruled: true });
  strokes.push({ points: line([tall - 0.022, base - height - 0.022], [tall + 0.022, base - height + 0.022], 1), width: light * 1.5, ink: 0.7, ruled: true });

  marks.width = strokes.length;
  const wide = plan[1] + radius + 0.11;
  strokes.push({ points: line([plan[0] - radius, plan[1] + 0.04], [plan[0] - radius, wide + 0.04], 2), width: light, ink: 0.4, ruled: true });
  strokes.push({ points: line([plan[0] + radius, plan[1] + 0.04], [plan[0] + radius, wide + 0.04], 2), width: light, ink: 0.4, ruled: true });
  strokes.push({ points: line([plan[0] - radius, wide], [plan[0] + radius, wide], 6), width: light * 1.2, ink: 0.62, ruled: true });
  strokes.push({ points: line([plan[0] - radius - 0.022, wide + 0.022], [plan[0] - radius + 0.022, wide - 0.022], 1), width: light * 1.5, ink: 0.7, ruled: true });
  strokes.push({ points: line([plan[0] + radius - 0.022, wide + 0.022], [plan[0] + radius + 0.022, wide - 0.022], 1), width: light * 1.5, ink: 0.7, ruled: true });

  // 6. The title block in the corner.
  marks.title = strokes.length;
  const { centre, width, depth } = layout.titleBlock;
  const x0 = centre[0] - width / 2;
  const x1 = centre[0] + width / 2;
  const z0 = centre[1] - depth / 2;
  const z1 = centre[1] + depth / 2;
  strokes.push({
    points: [...line([x0, z0], [x1, z0], 3), ...line([x1, z0], [x1, z1], 1), ...line([x1, z1], [x0, z1], 3), ...line([x0, z1], [x0, z0], 1)],
    width: light * 1.2,
    ink: 0.6,
    ruled: true,
  });

  return { strokes, marks };
};

/** What is drawn so far, and where the pencil is. */
export type Drawn = { count: number; x: number; z: number; lift: number };

export type Sketch = {
  geometry: BufferGeometry;
  /** `progress` 0–1 over the whole drawing. */
  at: (progress: number) => Drawn;
  /** Progress at which each stroke starts. */
  starts: number[];
};

/** Splits a polyline so that no piece is longer than `step`. */
const resample = (points: Point[], step: number): Point[] => {
  const out: Point[] = [points[0]];
  for (let index = 1; index < points.length; index++) {
    const [ax, az] = points[index - 1];
    const [bx, bz] = points[index];
    const pieces = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let piece = 1; piece <= pieces; piece++) {
      out.push([ax + ((bx - ax) * piece) / pieces, az + ((bz - az) * piece) / pieces]);
    }
  }
  return out;
};

export const buildSketch = (strokes: Stroke[], seed: number, height = 0.0016): Sketch => {
  const random = createRandom(seed);
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const spans: { from: number; to: number; first: number; pieces: number; path: Point[] }[] = [];
  const durations: number[] = [];
  const gaps: number[] = [];

  let previous: Point | null = null;
  for (const stroke of strokes) {
    // A hand never repeats a line: each one drifts by its own slow wave.
    const drift = stroke.ruled ? 0.0012 : 0.004;
    const wave = [random() * 6.28, random() * 6.28, 6 + random() * 9, 14 + random() * 12];
    const path = resample(stroke.points, 0.014).map(([x, z], index, all): Point => {
      const t = index / Math.max(1, all.length - 1);
      const along = t * (all.length - 1) * 0.014;
      return [
        x + Math.sin(wave[0] + along * wave[2]) * drift + Math.sin(wave[1] + along * wave[3]) * drift * 0.4,
        z + Math.cos(wave[1] + along * wave[2] * 0.8) * drift,
      ];
    });
    const first = indices.length;
    const base = positions.length / 3;
    let length = 0;
    const pressure = 0.85 + random() * 0.3;
    for (let index = 0; index < path.length; index++) {
      const [x, z] = path[index];
      const before = path[Math.max(0, index - 1)];
      const after = path[Math.min(path.length - 1, index + 1)];
      let dx = after[0] - before[0];
      let dz = after[1] - before[1];
      const span = Math.hypot(dx, dz) || 1;
      dx /= span;
      dz /= span;
      if (index > 0) length += Math.hypot(x - path[index - 1][0], z - path[index - 1][1]);
      const t = index / Math.max(1, path.length - 1);
      // The pencil lands, presses and lifts.
      const taper = stroke.ruled ? 0.85 : 0.45 + 0.55 * Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.45;
      const half = (stroke.width * taper * pressure) / 2;
      positions.push(x - dz * half, height, z + dx * half, x + dz * half, height, z - dx * half);
      const ink = stroke.ink * (0.86 + 0.14 * Math.sin(wave[0] + t * 9));
      colors.push(1, 1, 1, ink, 1, 1, 1, ink);
      uvs.push(length * 9, 0, length * 9, 1);
      if (index > 0) {
        const a = base + (index - 1) * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    spans.push({ from: 0, to: 0, first, pieces: path.length - 1, path });
    // Time is what the hand spends: a long line takes longer, never proportionally.
    durations.push(0.05 + Math.sqrt(length) * 0.24);
    gaps.push(previous ? 0.03 + Math.hypot(path[0][0] - previous[0], path[0][1] - previous[1]) * 0.07 : 0);
    previous = path[path.length - 1];
  }

  const total = durations.reduce((sum, value) => sum + value, 0) + gaps.reduce((sum, value) => sum + value, 0);
  let clock = 0;
  for (const [index, span] of spans.entries()) {
    clock += gaps[index];
    span.from = clock / total;
    clock += durations[index];
    span.to = clock / total;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("color", new BufferAttribute(new Float32Array(colors), 4));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(indices);
  const all = indices.length;

  const at = (progress: number): Drawn => {
    const p = Math.min(1, Math.max(0, progress));
    for (const [index, span] of spans.entries()) {
      if (p < span.from) {
        // On its way to this line, tip off the paper.
        const last = index > 0 ? spans[index - 1] : null;
        const from = last ? last.path[last.path.length - 1] : span.path[0];
        const start = last ? last.to : 0;
        const t = span.from - start < 1e-6 ? 1 : (p - start) / (span.from - start);
        return {
          count: span.first,
          x: from[0] + (span.path[0][0] - from[0]) * t,
          z: from[1] + (span.path[0][1] - from[1]) * t,
          lift: Math.sin(Math.PI * t),
        };
      }
      if (p <= span.to) {
        const t = (p - span.from) / Math.max(1e-6, span.to - span.from);
        const along = t * span.pieces;
        const piece = Math.min(span.pieces - 1, Math.floor(along));
        const part = along - piece;
        const a = span.path[piece];
        const b = span.path[piece + 1];
        return {
          count: span.first + Math.min(span.pieces, Math.floor(along + 1e-6)) * 6,
          x: a[0] + (b[0] - a[0]) * part,
          z: a[1] + (b[1] - a[1]) * part,
          lift: 0,
        };
      }
    }
    const end = spans[spans.length - 1].path;
    return { count: all, x: end[end.length - 1][0], z: end[end.length - 1][1], lift: 0 };
  };

  return { geometry, at, starts: spans.map((span) => span.from) };
};
