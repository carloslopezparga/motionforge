import { estudio } from "./estudio";
import { forja } from "./forja";
import { pulso } from "./pulso";
import type { SceneStyle } from "./types";

export type { SceneStyle, Lightformer } from "./types";

/** Register new styles here. The order is the order shown in /galeria. */
export const STYLES = { forja, estudio, pulso } as const satisfies Record<
  string,
  SceneStyle
>;

export type StyleId = keyof typeof STYLES;

export const STYLE_IDS = Object.keys(STYLES) as [StyleId, ...StyleId[]];

export const DEFAULT_STYLE: StyleId = "forja";

export const isStyleId = (value: string): value is StyleId => value in STYLES;

/**
 * Returns the style, optionally re-tinted with a custom main colour.
 * The accent drives the core glow, the sparks and the active caption word.
 */
export const resolveStyle = (
  id: StyleId,
  colorPrincipal?: string | null,
): SceneStyle => {
  const base: SceneStyle = STYLES[id];
  if (!colorPrincipal || colorPrincipal === base.palette.accent) {
    return base;
  }
  const lacquered = base.material.core.color === base.palette.accent;
  return {
    ...base,
    palette: { ...base.palette, accent: colorPrincipal },
    material: {
      ...base.material,
      core: lacquered
        ? { ...base.material.core, color: colorPrincipal }
        : base.material.core,
    },
  };
};
