import localFont from "next/font/local";

/**
 * The two faces of the scene text, for the scene of the home page. They are
 * the same files the videos load (src/remotion/lib/fonts.ts), so the web and
 * the render match. Here and not in the layout, because what the layout uses
 * is downloaded first on every page.
 */
export const display = localFont({
  src: "../../public/fonts/BigShouldersDisplay-latin.woff2",
  variable: "--font-mf-display",
  weight: "100 900",
  display: "swap",
  fallback: ["Arial Narrow", "Helvetica Neue", "sans-serif"],
});

export const sans = localFont({
  src: "../../public/fonts/IBMPlexSans-latin.woff2",
  variable: "--font-mf-sans",
  weight: "100 700",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "sans-serif"],
});
