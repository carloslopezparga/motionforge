import gsap from "gsap";
import { useCallback, useLayoutEffect, useRef, type ReactNode } from "react";
import { useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { startOnOwnClock } from "../../lib/gsapTime";
import { SubFrameClock, type SubFrameSeek } from "../../scenes/parts/SubFrameRenderPass";
import { useNudge } from "../../scenes/parts/useNudge";
import { TIMELINE_EVENT } from "./timelineEvent";

/**
 * useFrameTimeline — drives a GSAP timeline from the Remotion frame.
 *
 * Why not `useGsapTimeline` from @remotion/gsap? As of 4.0.548 that hook only
 * accepts DOM/SVG targets and throws on plain objects, so it cannot tween
 * three.js positions, materials or effects. (It is used for the captions,
 * which are pure DOM — see ../Captions.tsx.)
 *
 * This hook follows the same contract:
 *   - the timeline is created paused and nobody else may play or seek it;
 *   - every frame it is rendered from zero up to `frame / fps`, so the result
 *     depends on the frame alone, never on which frame was rendered before
 *     (Remotion renders frames out of order across several browser tabs);
 *   - it is rebuilt when `deps` change and reverted on unmount.
 *
 * Use it INSIDE <ThreeCanvas> (via <FrameTimeline>), above the scene: the seek
 * runs in a layout effect of the same commit in which @remotion/three calls
 * `advance()`, so the canvas is always drawn with this frame's values.
 */

type Build = (timeline: gsap.core.Timeline) => void;

/**
 * Visit every tween's start in chronological order once, so each `to()` reads
 * its starting value at the right moment even when two tweens overlap on the
 * same property.
 */
const prime = (timeline: gsap.core.Timeline) => {
  const starts = timeline
    .getChildren(true, true, true)
    .map((child) => startOnOwnClock(child, timeline))
    .filter((time) => Number.isFinite(time));
  const ordered = [...new Set(starts)].sort((a, b) => a - b);
  for (const time of [...ordered, timeline.duration()]) {
    timeline.totalTime(time, true);
  }
};

const renderAt = (timeline: gsap.core.Timeline, seconds: number) => {
  timeline.totalTime(0, true);
  timeline.totalTime(Math.max(0, seconds), true);
};

export const useFrameTimeline = (build: Build, deps: readonly unknown[]): SubFrameSeek => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const seconds = frame / fps;
  const nudge = useNudge();
  /** A file being made: nobody is watching this timeline (see TIMELINE_EVENT). */
  const { isRendering } = useRemotionEnvironment();

  const timeline = useRef<gsap.core.Timeline | null>(null);
  const latest = useRef({ build, seconds, fps });
  useLayoutEffect(() => {
    latest.current = { build, seconds, fps };
  });

  useLayoutEffect(() => {
    const created = gsap.timeline({ paused: true });
    // The context records every tween created by `build`, so one revert()
    // undoes them all (inline styles included) on rebuild or unmount.
    const context = gsap.context(() => {
      latest.current.build(created);
    });
    prime(created);
    renderAt(created, latest.current.seconds);
    timeline.current = created;
    nudge();
    if (!isRendering) window.dispatchEvent(new CustomEvent(TIMELINE_EVENT, { detail: created }));
    return () => {
      timeline.current = null;
      context.revert();
      created.kill();
    };
    // The caller decides when the timeline is stale.
  }, deps);

  useLayoutEffect(() => {
    if (timeline.current) {
      renderAt(timeline.current, seconds);
      nudge();
    }
  }, [seconds, nudge]);

  // Motion blur draws each frame several times, a fraction of a frame apart:
  // this is how the composer asks for those moments. An offset of 0 is the
  // frame itself, and it is always the last one asked for.
  return useCallback((offsetInFrames: number) => {
    if (timeline.current) {
      renderAt(timeline.current, latest.current.seconds + offsetInFrames / latest.current.fps);
    }
  }, []);
};

/**
 * Component form, for use inside <ThreeCanvas>. Wrap the scene with it: a
 * parent's layout effect runs after its children's, so the scene has already
 * published its refs when `build` is called.
 */
export const FrameTimeline: React.FC<{
  build: Build;
  deps: readonly unknown[];
  children?: ReactNode;
}> = ({ build, deps, children }) => {
  const seek = useFrameTimeline(build, deps);
  return <SubFrameClock value={seek}>{children}</SubFrameClock>;
};
