"use client";

import { memo, useLayoutEffect, useMemo, useRef } from "react";
import { AdditiveBlending, Color, type MeshBasicMaterial, type Texture } from "three";
import type { Dimmer } from "./lights";

type GlowProps = {
  color: string;
  /** How bright it is when fully on: above 1 it blooms. */
  glow: number;
  level?: number;
  dimmer?: (dimmer: Dimmer | null) => void;
  /** Adds its light to what is behind instead of covering it. */
  additive?: boolean;
  /** Its shape, for a soft pool of light rather than a hard-edged panel. */
  alphaMap?: Texture | null;
  /** Unaffected by the scene's fog: a glow far away that must not fade. */
  fog?: boolean;
};

/** A material that is a light source: an LED strip, a beacon. The timeline dims it. */
export const GlowMaterial = memo(function GlowMaterial({
  color,
  glow,
  level = 1,
  dimmer,
  additive = false,
  alphaMap = null,
  fog = true,
}: GlowProps) {
  const material = useRef<MeshBasicMaterial>(null);
  const tint = useMemo(() => new Color(color), [color]);
  // One handle for the life of the material: the timeline keeps hold of it.
  const state = useRef<{ level: number; apply: (next: number) => void }>({ level, apply: () => {} });
  const handle = useMemo<Dimmer>(
    () => ({
      get level() {
        return state.current.level;
      },
      set level(next: number) {
        state.current.level = next;
        state.current.apply(next);
      },
    }),
    [],
  );

  useLayoutEffect(() => {
    state.current.apply = (next) => {
      material.current?.color.copy(tint).multiplyScalar((additive ? 0 : 0.03) + glow * next);
    };
    state.current.apply(state.current.level);
  }, [tint, glow, additive]);

  const publish = useRef(dimmer);
  publish.current = dimmer;
  useLayoutEffect(() => {
    publish.current?.(handle);
    return () => publish.current?.(null);
  }, [handle]);

  return (
    <meshBasicMaterial
      ref={material}
      toneMapped={false}
      alphaMap={alphaMap}
      fog={fog}
      transparent={additive || Boolean(alphaMap)}
      blending={additive ? AdditiveBlending : undefined}
      depthWrite={!additive && !alphaMap}
    />
  );
});
