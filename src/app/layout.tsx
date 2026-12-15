import type { Metadata, Viewport } from "next";
import { display, mono, sans, uiDisplay, uiText } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MotionForge — una timeline, web y vídeo",
    template: "%s — MotionForge",
  },
  description:
    "Plantilla de motion graphics 3D: cada escena se anima con una única timeline de GSAP que se reproduce igual en la web (Next.js) y en vídeo (Remotion).",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0b0b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${display.variable} ${sans.variable} ${mono.variable} ${uiDisplay.variable} ${uiText.variable}`}
    >
      <body>
        {/* Without JavaScript nothing removes the "pending" state: show the text. */}
        <noscript>
          <style>{`[data-mf-pending] [data-mf]{visibility:visible!important}`}</style>
        </noscript>
        {children}
      </body>
    </html>
  );
}
