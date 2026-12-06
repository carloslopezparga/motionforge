import { PerspectiveCamera, Vector3 } from "three";
import type { Shot } from "../../timelines/shared";

/**
 * Composing shots by where things should land on screen, instead of by
 * guessing camera coordinates: "the top of the tower a third from the top of
 * the frame, seen from the left at knee height". The same recipe then gives
 * the right camera in a 9:16 reel and in 16:9.
 */

type Point = readonly [number, number, number];

/** Distance at which something `span` tall takes `share` of the frame's height. */
export const distanceForHeight = (span: number, share: number, fov: number): number =>
  span / (2 * Math.tan((fov * Math.PI) / 360) * share);

/** Distance at which something `span` wide takes `share` of the frame's width. */
export const distanceForWidth = (span: number, share: number, fov: number, aspect: number): number =>
  span / (2 * Math.tan((fov * Math.PI) / 360) * aspect * share);

const probe = new PerspectiveCamera();
const seen = new Vector3();

/**
 * Where a point of the world lands on screen in a shot: [-1, 1] across and
 * [-1, 1] up. For checking a framing instead of trusting it: project the
 * corners of what must stay inside a margin and correct the shot.
 */
export const screenOf = (shot: Shot, aspect: number, point: Point): [number, number] => {
  probe.fov = shot.fov;
  probe.aspect = aspect;
  probe.near = 0.1;
  probe.far = 1000;
  probe.updateProjectionMatrix();
  probe.position.set(shot.position[0], shot.position[1], shot.position[2]);
  probe.lookAt(shot.target[0], shot.target[1], shot.target[2]);
  probe.updateMatrixWorld();
  seen.set(point[0], point[1], point[2]).project(probe);
  return [seen.x, seen.y];
};

export type Framing = {
  /** The point being placed: the top of the subject, its centre... */
  subject: Point;
  /**
   * Where it lands on screen: [-1, 1] from the left edge to the right one,
   * [-1, 1] from the bottom to the top. [0, 0] is the centre.
   */
  at: readonly [number, number];
  /**
   * Which side the camera stands on, as an angle round the subject (radians):
   * 0 is straight in front (+z), positive walks round to the right.
   */
  azimuth: number;
  /** Height of the camera above the ground. Low looks up: things get tall. */
  height: number;
  /** Distance from the subject, measured on the ground. */
  distance: number;
  fov: number;
  aspect: number;
  /** What the lens focuses on. Defaults to the subject. */
  focus?: Point;
  aperture?: number;
};

/**
 * The shot that shows `subject` at the given place of the frame from the
 * given side. The camera turns away from the subject just enough to push it
 * off-centre, so there is room next to it for a title.
 */
export const frameShot = ({
  subject,
  at,
  azimuth,
  height,
  distance,
  fov,
  aspect,
  focus,
  aperture,
}: Framing): Shot => {
  const position: [number, number, number] = [
    subject[0] + Math.sin(azimuth) * distance,
    height,
    subject[2] + Math.cos(azimuth) * distance,
  ];
  const dx = subject[0] - position[0];
  const dy = subject[1] - position[1];
  const dz = subject[2] - position[2];
  const reach = Math.hypot(dx, dy, dz);
  const halfTall = (fov * Math.PI) / 360;
  const halfWide = Math.atan(Math.tan(halfTall) * aspect);

  probe.fov = fov;
  probe.aspect = aspect;
  probe.near = 0.1;
  probe.far = 1000;
  probe.updateProjectionMatrix();
  probe.position.set(position[0], position[1], position[2]);

  // Start looking straight at the subject, then turn until it sits where asked.
  let yaw = Math.atan2(dx, dz);
  let pitch = Math.atan2(dy, Math.hypot(dx, dz));
  const target: [number, number, number] = [subject[0], subject[1], subject[2]];
  for (let step = 0; step < 12; step++) {
    target[0] = position[0] + Math.sin(yaw) * Math.cos(pitch) * reach;
    target[1] = position[1] + Math.sin(pitch) * reach;
    target[2] = position[2] + Math.cos(yaw) * Math.cos(pitch) * reach;
    probe.lookAt(target[0], target[1], target[2]);
    probe.updateMatrixWorld();
    seen.set(subject[0], subject[1], subject[2]).project(probe);
    yaw -= (seen.x - at[0]) * halfWide * 0.8;
    pitch += (seen.y - at[1]) * halfTall * 0.8;
  }

  return { position, target, fov, focus: focus ?? subject, aperture };
};
