import { ThreeCanvas } from "@remotion/three";
import { useCallback, useMemo, useRef } from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { z } from "zod";
import { patchLook, resolvePalette } from "../formats/palette";
import { revelado } from "../formats/revelado";
import { ObjectReveal } from "../scenes/ObjectReveal";
import { pickWebFraming } from "../scenes/framing";
import {
  OBJECT_REVEAL_WEB_CUES,
  buildObjectReveal,
  type ObjectRevealThree,
} from "../timelines/objectReveal";
import { collectSceneDom } from "../timelines/shared";
import { resolveAsset, useRenderScale } from "./lib/ReelShell";
import { FrameTimeline } from "./lib/useFrameTimeline";

export const backdropSchema = z.object({
  /** Film grain. Off for the MP4: noise is what makes a video file heavy. */
  grano: z.boolean(),
});

/**
 * The home page's scene on its own, without text, with the website's timing
 * and framing. Rendered to public/fallback/ as the poster and the MP4 that
 * slow phones get instead of the live canvas (`npm run web:fallback`).
 */
export const SceneBackdrop: React.FC<z.infer<typeof backdropSchema>> = ({ grano }) => {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const scale = useRenderScale();
  const palette = useMemo(() => resolvePalette({}, revelado.colores), []);
  const look = useMemo(
    () => (grano ? revelado.look : patchLook(revelado.look, { post: { grain: 0 } })),
    [grano],
  );
  const three = useRef<ObjectRevealThree | null>(null);
  const duration = durationInFrames / fps;
  const framing = pickWebFraming(width, height);

  const build = useCallback(
    (timeline: gsap.core.Timeline) => {
      buildObjectReveal(
        timeline,
        { three: three.current, dom: collectSceneDom(null) },
        { palette, look, cues: OBJECT_REVEAL_WEB_CUES, duration },
      );
    },
    [palette, look, duration],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: palette.background }}>
      <ThreeCanvas
        width={width}
        height={height}
        dpr={scale}
        gl={{ antialias: false, powerPreference: "high-performance" }}
      >
        <FrameTimeline build={build} deps={[build]}>
          <ObjectReveal
            palette={palette}
            look={look}
            refs={three}
            placement={framing.placement}
            fill={framing.fill}
            quality="max"
            resolveAsset={resolveAsset}
          />
        </FrameTimeline>
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
