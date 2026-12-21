/**
 * The staircase of the "pasos" format, as plain numbers: where each tread
 * sticks out of the wall and how big it is. The scene draws it, the shots are
 * composed on it and the notes are pinned to it, so they always agree.
 *
 * The wall's face is the plane z = 0; treads stick out towards the camera
 * (+z) and the stair climbs to the right (+x).
 */

/** Distance between the centres of two treads, along the wall. */
export const RUN = 0.92;
/** Height gained per step. */
export const RISE = 0.46;
/** Width of a tread along the wall: the gap between two is the air that makes them float. */
export const TREAD_WIDTH = 0.8;
/** How far a tread sticks out of the wall. */
export const TREAD_DEPTH = 0.96;
/** Thickness of a tread: its front face is where its number is printed. */
export const TREAD_THICK = 0.2;
/** The landing at the top, where the goal stands. */
export const LANDING_WIDTH = 1.5;
export const LANDING_DEPTH = 1.25;
/** Radius of the ring of light that is the goal. */
export const GOAL_RADIUS = 0.42;
/** How much of a tread is already out of the wall before its turn. */
export const STUB = 0.16;

export type Tread = {
  /** Centre of the tread along the wall. */
  x: number;
  /** Height of its top face. */
  top: number;
  width: number;
  depth: number;
};

export type StairLayout = {
  treads: Tread[];
  landing: Tread;
  /** Centre of the ring of the goal. */
  goal: [number, number, number];
  /** Left and right ends of the whole stair, landing included. */
  from: number;
  to: number;
  /** Top of the goal: the highest point of the stair. */
  height: number;
};

/** The stair for `count` steps, centred on x = 0. */
export const layoutStair = (count: number): StairLayout => {
  // The landing is one more step up, a little further along: it is wider.
  const landingX = count * RUN + (LANDING_WIDTH - TREAD_WIDTH) / 2;
  const first = -TREAD_WIDTH / 2;
  const last = landingX + LANDING_WIDTH / 2;
  const shift = -(first + last) / 2;

  const treads = Array.from({ length: count }, (_, index) => ({
    x: index * RUN + shift,
    top: (index + 1) * RISE,
    width: TREAD_WIDTH,
    depth: TREAD_DEPTH,
  }));
  const landing = {
    x: landingX + shift,
    top: (count + 1) * RISE,
    width: LANDING_WIDTH,
    depth: LANDING_DEPTH,
  };
  const goal: [number, number, number] = [
    landing.x,
    landing.top + GOAL_RADIUS + 0.1,
    LANDING_DEPTH * 0.46,
  ];

  return {
    treads,
    landing,
    goal,
    from: first + shift,
    to: last + shift,
    height: goal[1] + GOAL_RADIUS,
  };
};
