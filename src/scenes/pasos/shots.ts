import { REEL, REEL_SAFE } from "../../remotion/lib/safeZones";
import type { Shot } from "../../timelines/shared";
import { distanceForWidth, frameShot, screenOf } from "../parts/framing";
import {
  GOAL_RADIUS,
  TREAD_THICK,
  type StairLayout,
  type Tread,
} from "./stair";

type Vec = [number, number, number];

/** The same shot a step closer: the slow push the video ends on. */
export const closeOf = (shot: Shot): Shot => ({
  ...shot,
  position: [
    shot.position[0] + (shot.target[0] - shot.position[0]) * 0.07,
    shot.position[1] + (shot.target[1] - shot.position[1]) * 0.04,
    shot.position[2] + (shot.target[2] - shot.position[2]) * 0.07,
  ],
  fov: shot.fov - 0.6,
});

/**
 * Where the camera stands at each beat of the "pasos" format, worked out for
 * the frame's proportions. Pure: no React, no scene; the same stair and the
 * same frame always give the same shots.
 */
export const pasosShots = (stair: StairLayout, aspect: number) => {
  const tall = aspect < 1;
  const { treads, landing, goal } = stair;
  const corner = (tread: Tread): Vec => [
    tread.x - tread.width / 2 + 0.05,
    tread.top,
    tread.depth,
  ];
  const face = (tread: Tread): Vec => [
    tread.x,
    tread.top - TREAD_THICK / 2,
    tread.depth,
  ];

  // At the foot of the wall, almost on the floor: the first slab sticks out
  // over the camera, the stair climbs away into the dark.
  const first = treads[0];
  const openFov = tall ? 44 : 38;
  const open = frameShot({
    subject: face(first),
    at: tall ? [0.3, -0.12] : [0.02, -0.06],
    azimuth: -0.72,
    height: 0.16,
    distance: tall ? 2.6 : 2.1,
    fov: openFov,
    aspect,
    focus: face(first),
    aperture: 1.5,
  });

  // One per step: beside its tread, a little below it, looking up. The
  // camera climbs with the stair and the slab sits right of centre, so its
  // note has the wall on the left.
  const stepFov = tall ? 42 : 34;
  const steps = treads.map((tread, index) => {
    const along = treads.length > 1 ? index / (treads.length - 1) : 0;
    return frameShot({
      subject: corner(tread),
      at: tall ? [0.18, -0.04] : [0.2, -0.02],
      azimuth: -0.62 + 0.14 * along,
      height: tread.top - 0.3,
      distance: tall ? 2.3 : 2.5,
      fov: stepFov,
      aspect,
      focus: face(tread),
      aperture: 1.35,
    });
  });

  // The goal, from just below the landing.
  const goalFov = tall ? 42 : 34;
  const goalShot = frameShot({
    subject: goal,
    at: tall ? [0, 0.08] : [-0.12, 0.04],
    azimuth: -0.38,
    height: landing.top - 0.15,
    distance: tall ? 4 : 3.6,
    fov: goalFov,
    aspect,
    focus: goal,
    aperture: 1.25,
  });

  // The whole stair with room for the title: beside it in 16:9 (it takes
  // the right of the frame), under it in a reel.
  const span = stair.to - stair.from;
  const centre: Vec = [(stair.from + stair.to) / 2, stair.height * 0.5, 0.6];
  const wideFov = tall ? 40 : 30;
  const focus: Vec = [landing.x - 0.6, landing.top - 0.3, landing.depth];
  // Framed, measured and corrected (3–4 rounds) so the whole stair lands in
  // its box of the frame as the final push leaves it, however many steps:
  // under the title and inside Instagram's margins in a reel, right of the
  // title in 16:9.
  const box = tall
    ? {
        left: -1 + (2 * (REEL_SAFE.left + 12)) / REEL.width,
        right: 1 - (2 * (REEL_SAFE.right + 12)) / REEL.width,
        floor: -1 + (2 * REEL_SAFE.bottom) / REEL.height,
        // Where the title block ends.
        ceiling: 0.2,
      }
    : { left: 0.04, right: 0.9, floor: -0.72, ceiling: 0.76 };
  // Every corner of every slab (the wall side too: from the foot of the stair
  // it is what reaches furthest out) and the top of the goal.
  const points: Vec[] = [
    ...[...treads, landing].flatMap((tread) =>
      [-1, 1].flatMap((side) =>
        [tread.top, tread.top - TREAD_THICK].flatMap((y) =>
          [0, tread.depth].map(
            (z): Vec => [tread.x + (side * tread.width) / 2, y, z],
          ),
        ),
      ),
    ),
    [goal[0] - GOAL_RADIUS, goal[1] + GOAL_RADIUS + 0.05, goal[2]],
    [goal[0] + GOAL_RADIUS, goal[1] + GOAL_RADIUS + 0.05, goal[2]],
  ];
  let share = tall ? 0.84 : 0.5;
  let x = (box.left + box.right) / 2;
  let y = (box.floor + box.ceiling) / 2;
  const make = (): Shot =>
    frameShot({
      subject: centre,
      at: [x, y],
      // From the foot of the stair: it climbs away from the camera, a
      // diagonal that reads in a tall frame as well as in a wide one.
      azimuth: tall ? -0.85 : -0.82,
      height: tall ? 0.75 : 0.95,
      distance: distanceForWidth(span, share, wideFov, aspect),
      fov: wideFov,
      aspect,
      focus,
      aperture: 0.85,
    });
  let wide = make();
  for (let step = 0; step < 6; step++) {
    const seen = points.map((point) => screenOf(closeOf(wide), aspect, point));
    const from = Math.min(...seen.map((point) => point[0]));
    const to = Math.max(...seen.map((point) => point[0]));
    const low = Math.min(...seen.map((point) => point[1]));
    const high = Math.max(...seen.map((point) => point[1]));
    share *= Math.min(
      (box.right - box.left) / (to - from),
      (box.ceiling - box.floor) / (high - low),
    );
    x += (box.left + box.right) / 2 - (from + to) / 2;
    y += (box.ceiling + box.floor) / 2 - (high + low) / 2;
    wide = make();
  }

  return { open, steps, goal: goalShot, wide, close: closeOf(wide) };
};
