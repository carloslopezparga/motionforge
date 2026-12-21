import type { Metadata, Viewport } from "next";
import { display, mono, sans, uiDisplay, uiText } from "./fonts";
import "./globals.css";

/** Absolute base for social previews: Vercel's production domain, or the repo's homepage. */
const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://motionforge-gamma.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "MotionForge — una timeline, web y vídeo",
    template: "%s — MotionForge",
  },
  description:
    "Plantilla de motion graphics 3D: cada escena se anima con una única timeline de GSAP que se reproduce igual en la web (Next.js) y en vídeo (Remotion).",
  openGraph: {
    type: "website",
    locale: "es_ES",
    siteName: "MotionForge",
    images: [{ url: "/formatos/revelado.jpg", width: 1280, height: 720 }],
  },
  twitter: { card: "summary_large_image" },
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
