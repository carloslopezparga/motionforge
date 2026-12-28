import localFont from "next/font/local";

/**
 * Self-hosted fonts (SIL Open Font License, see public/fonts/LICENSES.md), for
 * every page. The two faces of the scene text are not here: they are only for
 * the home page (src/portada/fonts.ts) and for the videos, which bring their
 * own (src/remotion/lib/fonts.ts).
 */
export const mono = localFont({
  src: "../../public/fonts/IBMPlexMono-500-latin.woff2",
  variable: "--font-mf-mono",
  weight: "500",
  display: "swap",
  fallback: ["ui-monospace", "Cascadia Mono", "monospace"],
});

/**
 * Website-only faces of the shared design system (.design/DESIGN.md): Syne for
 * headings, Instrument Sans for text. Videos never load them, and scene text
 * keeps the three faces above so the web and the render still match.
 */
export const uiDisplay = localFont({
  src: "../../public/fonts/Syne-latin.woff2",
  variable: "--font-ui-display",
  weight: "400 800",
  display: "swap",
  fallback: ["Arial", "Helvetica Neue", "sans-serif"],
});

export const uiText = localFont({
  src: "../../public/fonts/InstrumentSans-latin.woff2",
  variable: "--font-ui-text",
  weight: "400 700",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});
