import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { pathOf, type Lang } from "../i18n/lang";
import { Document } from "./_components/Document";
import { SiteFooter } from "./_components/SiteFooter";
import { SiteHeader } from "./_components/SiteHeader";
import { siteViewport } from "./site";

const WORDS = {
  es: {
    titulo: "Este fotograma no existe",
    texto: "La página que buscas no está, o ha cambiado de sitio. Los formatos siguen en la galería.",
    galeria: "Ir a la galería",
    inicio: "Volver al inicio",
  },
  en: {
    titulo: "This frame does not exist",
    texto: "The page you are looking for is not here, or it has moved. The formats are still in the gallery.",
    galeria: "Go to the gallery",
    inicio: "Back to the start",
  },
} satisfies Record<Lang, unknown>;

export const metadata: Metadata = { title: "Error 404 — MotionForge", robots: { index: false } };
export const viewport = siteViewport;

/** For any address that is not there, whatever its language: it speaks both. */
export default function NotFound() {
  return (
    <Document lang="es">
      <SiteHeader lang="es" other={pathOf("inicio", "en")} />
      <main
        id="contenido"
        className="grid min-h-[60svh] content-center gap-x-12 gap-y-14 px-[var(--mf-gutter)] py-20 md:grid-cols-2"
      >
        <p className="m-0 font-mono text-sm text-ash md:col-span-2">Error 404</p>
        {(["es", "en"] as const).map((lang) => {
          const words = WORDS[lang];
          const Title = lang === "es" ? "h1" : "h2";
          return (
            <div key={lang} lang={lang} className="grid content-start gap-6">
              <Title className="m-0 max-w-[12ch] font-display text-5xl leading-[0.95] font-extrabold lg:text-7xl">
                {words.titulo}
              </Title>
              <p className="m-0 max-w-[30rem] text-lg leading-relaxed text-ash">{words.texto}</p>
              <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
                <Link href={pathOf("galeria", lang)} className="mf-button">
                  {words.galeria}
                </Link>
                <Link href={pathOf("inicio", lang)} className="mf-link">
                  {words.inicio}
                </Link>
              </div>
            </div>
          );
        })}
      </main>
      <SiteFooter lang="es" />
    </Document>
  );
}
