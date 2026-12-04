import { ThreeCanvas } from "@remotion/three";
import { useCallback, useMemo, useRef } from "react";
import { AbsoluteFill, staticFile, useVideoConfig } from "remotion";
import { z } from "zod";
import { ObjectReveal } from "../scenes/ObjectReveal";
import { STYLE_IDS, resolveStyle } from "../styles";
import {
  OBJECT_REVEAL_WEB_CUES,
  buildObjectReveal,
  collectObjectRevealDom,
  type ObjectRevealThree,
} from "../timelines/objectReveal";
import { FrameTimeline } from "./lib/useFrameTimeline";

export const backdropSchema = z.object({
  estilo: z.enum(STYLE_IDS),
});

const resolveAsset = (path: string) => staticFile(path);
const TALL: { placement: [number, number]; fill: [number, number] } = {
  placement: [0, 0.3],
  fill: [0.78, 0.36],
};
const WIDE: { placement: [number, number]; fill: [number, number] } = {
  placement: [0.42, 0.03],
  fill: [0.4, 0.62],
};

/**
 * The scene on its own, without text, with the website's timing and framing.
 * Rendered to public/fallback/ as the poster and the MP4 that slow phones get
 * instead of the live canvas (`npm run web:fallback`).
 */
export const SceneBackdrop: React.FC<z.infer<typeof backdropSchema>> = ({ estilo }) => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const style = useMemo(() => resolveStyle(estilo), [estilo]);
  const three = useRef<ObjectRevealThree | null>(null);
  const duration = durationInFrames / fps;
  const framing = height > width ? TALL : WIDE;

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildObjectReveal(
        timeline,
        { three: three.current, dom: collectObjectRevealDom(null) },
        { style, cues: OBJECT_REVEAL_WEB_CUES, duration },
      );
    },
    [style, duration],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: style.palette.background }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={1}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <FrameTimeline build={build} deps={[build]}>
          <ObjectReveal
            style={style}
            refs={three}
            placement={framing.placement}
            fill={framing.fill}
            quality="high"
            resolveAsset={resolveAsset}
          />
        </FrameTimeline>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
