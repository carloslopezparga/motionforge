import type { ComponentType, RefObject } from "react";
import type { Colors, Palette } from "../../formats/types";
import type { Clock } from "../parts/Field";
import type { StageTube } from "./Stage";

/**
 * A profile card's 3D: one small subject on the shared <Stage>, filmed by a
 * locked-off camera, alive through the loop's clock alone.
 */
export type SubjectProps = {
  palette: Palette;
  clock: Clock;
  /** The DOM layer, for the labels pinned to the subject (<Anchor>). */
  anchors: RefObject<HTMLElement | null> | undefined;
  loop: number;
};

export type SubjectLabel = {
  /** Matches the <Anchor name> the subject places. */
  name: string;
  text: string;
  /** Which side of the point the text sits on. */
  side: "left" | "right" | "above" | "below";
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
  Subject: ComponentType<SubjectProps>;
};
