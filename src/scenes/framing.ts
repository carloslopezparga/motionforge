/** Where the object sits on screen and how much of the view it may fill. */
export type Framing = {
  /** [-1, 1] on each axis; [0, 0] is the centre. */
  placement: [number, number];
  /** Fraction of the view width / height. */
  fill: [number, number];
};

/**
 * Framing of the example scene on the website.
 *
 * Shared by the live canvas (src/app/_components/SceneCanvas.tsx) and by the
 * fallback videos (src/remotion/SceneBackdrop.tsx), so a phone that gets the
 * MP4 sees the same picture as a laptop that gets the real thing.
 */
export const WEB_FRAMING: { wide: Framing; tall: Framing } = {
  // Text bottom-left, object to the right.
  wide: { placement: [0.42, 0.06], fill: [0.42, 0.66] },
  // Object on top, text underneath.
  tall: { placement: [0, 0.42], fill: [0.76, 0.34] },
};

export const pickWebFraming = (width: number, height: number): Framing =>
  height > width ? WEB_FRAMING.tall : WEB_FRAMING.wide;
