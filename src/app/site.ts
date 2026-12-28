import type { Metadata, Viewport } from "next";
import { LOCALE, mediaOf, type Lang } from "../i18n/lang";

/** Absolute base for social previews and the sitemap: Vercel's production domain, or the repo's homepage. */
export const SITE_URL = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "https://motionforge-gamma.vercel.app";

const WORDS = {
  es: {
    title: "MotionForge — una timeline, web y vídeo",
    description:
      "Plantilla de motion graphics 3D: cada escena se anima con una única timeline de GSAP que se reproduce igual en la web (Next.js) y en vídeo (Remotion).",
  },
  en: {
    title: "MotionForge — one timeline, web and video",
    description:
      "A template for 3D motion graphics: every scene is animated with a single GSAP timeline that plays the same on the web (Next.js) and in video (Remotion).",
  },
} satisfies Record<Lang, unknown>;

export const siteMetadata = (lang: Lang): Metadata => ({
  metadataBase: new URL(SITE_URL),
  title: { default: WORDS[lang].title, template: "%s — MotionForge" },
  description: WORDS[lang].description,
  openGraph: {
    type: "website",
    locale: LOCALE[lang],
    siteName: "MotionForge",
    images: [{ url: mediaOf(lang, "revelado.jpg"), width: 1280, height: 720 }],
  },
  twitter: { card: "summary_large_image" },
});

export const siteViewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0b0b",
};
