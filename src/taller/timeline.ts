import gsap from "gsap";
import type { Vec3, View } from "./types";
import type { MachineClock } from "./Machine";

/**
 * All the motion of the workshop. As everywhere in the project, the builders
 * fill the timeline they are given and never play it.
 */

/** Where the camera is: the page tweens these numbers, `CameraMan` places it. */
export type Shot = {
  azimuth: number;
  elevation: number;
  zoom: number;
  x: number;
  y: number;
  z: number;
};

export const toShot = (view: View): Shot => {
  const [x, y, z]: Vec3 = view.target;
  return { azimuth: view.azimuth, elevation: view.elevation, zoom: view.zoom, x, y, z };
};

/** One turn of the machine's loop. Whoever calls decides how many times. */
export const buildLoop = (
  tl: gsap.core.Timeline,
  clock: MachineClock | null,
  seconds: number,
): void => {
  if (!clock) return;
  tl.fromTo(clock, { t: 0 }, { t: 1, duration: seconds, ease: "none" }, 0);
};

/** The camera comes in from one side and settles in front of the whole machine. */
export const buildArrival = (tl: gsap.core.Timeline, shot: Shot, rest: Shot): void => {
  tl.fromTo(
    shot,
    { ...rest, azimuth: rest.azimuth - 26, elevation: rest.elevation + 9, zoom: rest.zoom * 0.8 },
    { ...rest, duration: 1.9, ease: "expo.out" },
    0,
  );
};

/** From wherever the camera is to another view, taking the short way round. */
export const buildFlight = (tl: gsap.core.Timeline, shot: Shot, to: Shot): void => {
  const turn = ((((to.azimuth - shot.azimuth) % 360) + 540) % 360) - 180;
  tl.to(shot, { ...to, azimuth: shot.azimuth + turn, duration: 1.15, ease: "power3.inOut" }, 0);
};
