import localFont from "next/font/local";

/**
 * Self-hosted fonts (SIL Open Font License, see public/fonts/LICENSES.md).
 * The same files are loaded by Remotion in src/remotion/lib/fonts.ts, so the
 * website and the videos share their typography.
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

export const mono = localFont({
  src: "../../public/fonts/IBMPlexMono-500-latin.woff2",
  variable: "--font-mf-mono",
  weight: "500",
  display: "swap",
  fallback: ["ui-monospace", "Cascadia Mono", "monospace"],
});
