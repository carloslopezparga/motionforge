import type { ComponentType, RefObject } from "react";
import type { Colors, Palette } from "../../formats/types";
import type { Clock } from "../parts/Field";
import type { PerfilSet } from "../../perfil/look";
import type { StageTube } from "./Stage";

/**
 * A profile card's 3D: one small subject on the shared <Stage>, filmed by a
 * locked-off camera, alive through the loop's clock alone.
 */
export type SubjectProps = {
  palette: Palette;
  /** The studio it is shot in (dark or light), for subjects that adapt to it. */
  set: PerfilSet;
  clock: Clock;
  /** The DOM layer, for the labels pinned to the subject (<Anchor>). */
  anchors: RefObject<HTMLElement | null> | undefined;
  loop: number;
  /** Turns "formatos/x.jpg" into a URL (differs between Next.js and Remotion). */
  resolveAsset: (path: string) => string;
};

export type SubjectLabel = {
  /** Matches the <Anchor name> the subject places. */
  name: string;
  text: string;
  /** A second, smaller line under the text. */
  sub?: string;
  /** Which side of the point the text sits on. */
  side: "left" | "right" | "above" | "below" | "center";
  /** Draw it in the main colour instead of grey. */
  accent?: boolean;
};

export type CardSubject = {
  /** Length of the loop in seconds. */
  loop: number;
  /** Size of the composition in CSS pixels of the card. Default 600×236 (a project card's picture). */
  size?: [number, number];
  /** The card's own two colours (the background is the page's). */
  colors: Pick<Colors, "colorPrincipal" | "colorSecundario">;
  /** Deeper versions for the light studio, where pale glows would vanish. Default: derived. */
  lightColors?: Pick<Colors, "colorPrincipal" | "colorSecundario">;
  /** How the camera breathes over the loop (see buildPerfilLoop). Default: a gentle sway. */
  motion?: { sway?: number; tilt?: number; push?: number };
  camera: {
    fov: number;
    bounds: number | [number, number];
    target: [number, number, number];
    /** [elevation, azimuth] in radians. */
    angle: [number, number];
    placement: [number, number];
    fill: [number, number];
  };
  focus: [number, number, number];
  aim: [number, number, number];
  tubes: readonly StageTube[];
  shadow?: [number, number];
  shadowAt?: [number, number, number];
  halo?: {
    color: "principal" | "secundario";
    glow: number;
    size: [number, number];
    offset: [number, number];
  } | null;
  air?: [number, number, number];
  /** How many motes hang in the air (the set's default otherwise). */
  motes?: number;
  /** Shallower or deeper lens than the set's default. */
  bokeh?: number;
  labels: SubjectLabel[];
  /** The labels sit on a dark screen inside the scene: light ink in both themes. */
  panelLabels?: boolean;
  Subject: ComponentType<SubjectProps>;
};
