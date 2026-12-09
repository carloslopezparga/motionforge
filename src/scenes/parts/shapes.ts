import { ExtrudeGeometry, Float32BufferAttribute, Path, Shape, ShapeGeometry } from "three";

/**
 * Flat outlines and what is cut or raised from them: the plates, frames and
 * printed faces that manufactured things are made of. Shapes are drawn in
 * their own plane (x right, y up); lay a mesh down with rotation-x = -90°
 * and y becomes "away from the camera".
 */

const trace = <T extends Path>(path: T, width: number, height: number, radius: number, clockwise: boolean): T => {
  const x = width / 2;
  const y = height / 2;
  const r = Math.max(0.0001, Math.min(radius, x, y));
  if (clockwise) {
    // Holes run the other way round.
    path.moveTo(-x + r, -y);
    path.absarc(-x + r, -y + r, r, Math.PI * 1.5, Math.PI, true);
    path.lineTo(-x, y - r);
    path.absarc(-x + r, y - r, r, Math.PI, Math.PI / 2, true);
    path.lineTo(x - r, y);
    path.absarc(x - r, y - r, r, Math.PI / 2, 0, true);
    path.lineTo(x, -y + r);
    path.absarc(x - r, -y + r, r, 0, -Math.PI / 2, true);
    return path;
  }
  path.moveTo(-x + r, -y);
  path.lineTo(x - r, -y);
  path.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x, y - r);
  path.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  path.lineTo(-x + r, y);
  path.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(-x, -y + r);
  path.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
};

/** A rectangle with round corners, centred on the origin. */
export const roundedRect = (width: number, height: number, radius: number): Shape =>
  trace(new Shape(), width, height, radius, false);

/** The same with a rounded-rectangle hole: a frame, a gasket, a bezel. */
export const roundedFrame = (
  width: number,
  height: number,
  radius: number,
  inset: number,
  innerRadius = Math.max(0.0001, radius - inset),
): Shape => {
  const shape = roundedRect(width, height, radius);
  shape.holes.push(trace(new Path(), width - inset * 2, height - inset * 2, innerRadius, true));
  return shape;
};

/**
 * A plate cut from a shape, `thickness` thick, with its edges eased. Lay it
 * down (rotation-x = -90°) and lift it by its `bevel`: it then spans from 0
 * to `thickness` in height.
 */
export const plate = (shape: Shape, thickness: number, bevel = Math.min(0.004, thickness * 0.3)) =>
  new ExtrudeGeometry(shape, {
    depth: Math.max(0.0001, thickness - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 20,
  });

/**
 * The flat face of a shape, for a picture: its texture coordinates run from
 * 0 to 1 across `width` × `height`, so a canvas covers it exactly.
 */
export const face = (shape: Shape, width: number, height: number) => {
  const geometry = new ShapeGeometry(shape, 20);
  const position = geometry.getAttribute("position");
  const uv = new Float32Array(position.count * 2);
  for (let index = 0; index < position.count; index++) {
    uv[index * 2] = position.getX(index) / width + 0.5;
    uv[index * 2 + 1] = position.getY(index) / height + 0.5;
  }
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  return geometry;
};
