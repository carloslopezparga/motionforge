import type { RefObject } from "react";
import type { Look, Palette } from "../formats/types";
import type { Quality } from "./parts/PostFX";

/**
 * Props every scene component accepts. A scene is DECLARATIVE: it draws its
 * finished, resting pose and contains no animation. Movement comes from its
 * `buildX(tl, refs)` in src/timelines, which tweens the objects published
 * through `refs`. Never add useFrame() to a scene.
 */
export type SceneProps<Three, Params = undefined> = {
  /** The video's three colours, with the text colours worked out. */
  palette: Palette;
  /** Lighting, post-processing and motion feel of the format. */
  look: Look;
  /** Filled with the animatable objects once the scene is mounted. */
  refs: RefObject<Three | null>;
  /** Called when `refs` is (re)filled — the web uses it to build the timeline. */
  onReady?: () => void;
  /** Where the subject sits on screen ([-1, 1] on each axis, [0, 0] = centre). */
  placement?: [number, number];
  /** Fraction of the view width / height the subject may fill. */
  fill?: [number, number];
  quality?: Quality;
  /** Web only: the subject leans gently towards the pointer. Off by default. */
  interactive?: boolean;
  /** Turns "models/x.glb" into a URL (differs between Next.js and Remotion). */
  resolveAsset?: (path: string) => string;
  /**
   * The DOM layer drawn over the canvas. Scenes with labels pinned to 3D
   * points (<Anchor>) move its `data-mf-anchor` elements; the rest ignore it.
   */
  anchors?: RefObject<HTMLElement | null>;
} & (Params extends undefined ? { params?: undefined } : { params: Params });

export const defaultResolveAsset = (path: string) => `/${path}`;
