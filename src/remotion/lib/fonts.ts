import { loadFont } from "@remotion/fonts";
import { cancelRender, continueRender, delayRender, staticFile } from "remotion";

/**
 * The same three font files the website uses (public/fonts, SIL OFL).
 * The family names match the CSS variables of globals.css and ../remotion.css,
 * so shared components can simply use `font-family: var(--font-mf-display)`.
 */
const FONTS = [
  { family: "MF Display", file: "BigShouldersDisplay-latin.woff2", weight: "100 900" },
  { family: "MF Sans", file: "IBMPlexSans-latin.woff2", weight: "100 700" },
  { family: "MF Mono", file: "IBMPlexMono-500-latin.woff2", weight: "500" },
] as const;

let loading: Promise<unknown> | null = null;

/** Blocks rendering until the fonts are ready. Safe to call more than once. */
export const loadFonts = () => {
  if (loading || typeof document === "undefined") return;
  const handle = delayRender("Loading MotionForge fonts");
  loading = Promise.all(
    FONTS.map((font) =>
      loadFont({
        family: font.family,
        url: staticFile(`fonts/${font.file}`),
        weight: font.weight,
      }),
    ),
  )
    .then(() => continueRender(handle))
    .catch((error) => cancelRender(error));
};

/** Settles when the faces can be measured, and at once if nobody asked for them. */
export const fontsReady = (): Promise<unknown> => loading ?? Promise.resolve();
