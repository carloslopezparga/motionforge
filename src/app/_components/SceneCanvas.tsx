"use client";

import { AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, type RefObject } from "react";
import { isSlideshow } from "../../lib/keepUp";
import { ObjectReveal } from "../../scenes/ObjectReveal";
import { pickWebFraming } from "../../scenes/framing";
import type { Look, Palette } from "../../formats/types";
import type { Quality } from "../../scenes/parts/PostFX";
import type { ObjectRevealThree } from "../../timelines/objectReveal";

/**
 * The WebGL half of the web player. Everything that imports three.js lives
 * behind this file, and SceneStage loads it with next/dynamic, so the page's
 * text is interactive long before the 3D code has even been downloaded.
 */

export type CanvasApi = {
  /** Temporarily lowers the pixel ratio (used while scroll-scrubbing). */
  regress: () => void;
};

type SceneProps = {
  palette: Palette;
  look: Look;
  refs: RefObject<ObjectRevealThree | null>;
  onReady: () => void;
  quality: Quality;
  interactive: boolean;
  api: RefObject<CanvasApi | null>;
};

export type SceneCanvasProps = SceneProps & {
  /** false pauses rendering completely (section off screen, tab hidden). */
  active: boolean;
  /** The frame rate stayed under target: the caller lowers `quality`. */
  onDecline: () => void;
  /** It is drawn so slowly that no lower quality would save it. */
  onSlideshow: () => void;
};

/** Sharper is not better past this point: the post-processing is fill-rate bound. */
const MAX_DPR: Record<Quality, number> = { max: 2, high: 1.5, medium: 1.25, low: 1 };

function Scene({ palette, look, refs, onReady, quality, interactive, api }: SceneProps) {
  const size = useThree((state) => state.size);
  const regress = useThree((state) => state.performance.regress);

  useEffect(() => {
    api.current = { regress };
    return () => {
      api.current = null;
    };
  }, [api, regress]);

  const framing = pickWebFraming(size.width, size.height);

  return (
    <ObjectReveal
      palette={palette}
      look={look}
      refs={refs}
      onReady={onReady}
      placement={framing.placement}
      fill={framing.fill}
      quality={quality}
      interactive={interactive}
    />
  );
}

/** Looks at the clock at every frame, and moves nothing. */
function Watch({ onSlideshow }: { onSlideshow: () => void }) {
  const times = useRef<number[]>([]);
  useFrame(() => {
    const drawn = times.current;
    drawn.push(performance.now());
    if (drawn.length > 40) drawn.shift();
    if (isSlideshow(drawn)) {
      drawn.length = 0;
      onSlideshow();
    }
  });
  return null;
}

export default function SceneCanvas({ active, onDecline, onSlideshow, ...scene }: SceneCanvasProps) {
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, MAX_DPR[scene.quality]]}
      gl={{ antialias: false, alpha: false, powerPreference: "high-performance" }}
      performance={{ min: 0.6, debounce: 250 }}
    >
      {/* Measures the real frame rate; SceneStage steps the quality down. */}
      <PerformanceMonitor onDecline={onDecline} />
      <Watch onSlideshow={onSlideshow} />
      {/* Drops the pixel ratio while `regress()` is being called. */}
      <AdaptiveDpr pixelated />
      <Scene {...scene} />
    </Canvas>
  );
}
