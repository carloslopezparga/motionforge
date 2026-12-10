import { Quaternion, Vector3, type Object3D } from "three";

/** Small pure helpers the profile subjects share. Nothing here keeps state between calls. */

const UP = new Vector3(0, 1, 0);
const span = new Vector3();
const turn = new Quaternion();

/** Lays a unit cylinder (height 1 along Y) from `a` to `b`, `radius` thick. */
export const placeBetween = (
  object: Object3D,
  a: Vector3,
  b: Vector3,
  radius: number,
): void => {
  span.subVectors(b, a);
  const length = span.length();
  object.position.addVectors(a, b).multiplyScalar(0.5);
  object.quaternion.copy(turn.setFromUnitVectors(UP, span.normalize()));
  object.scale.set(radius, length, radius);
};

/** Time since `at`, wrapped into a loop of `loop` seconds: always in [0, loop). */
export const wrap = (time: number, at: number, loop: number): number => {
  const d = (time - at) % loop;
  return d < 0 ? d + loop : d;
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
export const easeInOut = (x: number) =>
  0.5 - 0.5 * Math.cos(clamp01(x) * Math.PI);
export const easeOut = (x: number) => 1 - (1 - clamp01(x)) ** 3;

/** A point on a quadratic Bézier. */
export const bezier = (
  out: Vector3,
  a: Vector3,
  c: Vector3,
  b: Vector3,
  t: number,
): Vector3 => {
  const u = 1 - t;
  return out.set(
    u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    u * u * a.z + 2 * u * t * c.z + t * t * b.z,
  );
};

/** Standard normal from two uniforms (Box–Muller), for seeded random walks. */
export const gaussian = (random: () => number): number => {
  const u = Math.max(1e-9, random());
  const v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
