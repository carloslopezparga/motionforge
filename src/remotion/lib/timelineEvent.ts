/**
 * Sent on `window` whenever a video builds its GSAP timeline, with the timeline
 * as the detail: what it moves is in its `data`. The gallery listens to draw it
 * (galeria/[formato]/timeline); while rendering, nobody does.
 */
export const TIMELINE_EVENT = "mf:timeline";

declare global {
  interface WindowEventMap {
    "mf:timeline": CustomEvent<gsap.core.Timeline>;
  }
}
