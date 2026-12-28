import type { Metadata } from "next";
import { SiteFooter } from "../app/_components/SiteFooter";
import { SiteHeader } from "../app/_components/SiteHeader";
import { FORMAT_IDS } from "../formats";
import { buildPrompt } from "../formats/prompt";
import { alternates, LOCALE, mediaOf, OTHER, pathOf, type Lang } from "../i18n/lang";
import { allPlantillas, plantillasDe } from "../lib/plantillas";
import { FormatCard } from "./FormatCard";
import { Inside } from "./Inside";
import { WORDS } from "./words";
import { withExamples } from "./withExamples";

/** The gallery, written once for both languages: /galeria in Spanish and /gallery in English. */

const pad = (value: number) => String(value).padStart(2, "0");

export const galleryMetadata = (lang: Lang): Metadata => ({
  title: WORDS[lang].titulo,
  description: WORDS[lang].descripcion,
  alternates: alternates("galeria", lang),
  openGraph: {
    type: "website",
    locale: LOCALE[lang],
    siteName: "MotionForge",
    images: [{ url: mediaOf(lang, "revelado.jpg"), width: 1280, height: 720 }],
  },
});

export function GalleryPage({ lang }: { lang: Lang }) {
  const words = WORDS[lang];
  return (
    <>
      <SiteHeader current="galeria" lang={lang} other={pathOf("galeria", OTHER[lang])} />
      <main id="contenido" className="px-[var(--mf-gutter)] pb-20 lg:pb-28">
        <div className="grid gap-8 py-14 lg:grid-cols-12 lg:py-20">
          <h1 className="m-0 font-display text-[clamp(2.75rem,15vw,3.75rem)] leading-[0.9] font-extrabold uppercase lg:col-span-6 lg:text-8xl">
            {words.titulo}
          </h1>
          <div className="flex max-w-[36rem] flex-col gap-3 text-lg leading-relaxed text-ash lg:col-span-5 lg:col-start-8 lg:self-end">
            {words.intro.map((text) => (
              <p key={text} className="m-0">
                {text}
              </p>
            ))}
            <p className="m-0 font-mono text-sm text-bone tabular-nums">
              {words.cuenta(pad(FORMAT_IDS.length), pad(allPlantillas(lang).length))}
            </p>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {FORMAT_IDS.map((id, i) => {
            const format = withExamples(lang, id);
            return (
              <FormatCard
                key={id}
                lang={lang}
                id={id}
                index={i}
                total={FORMAT_IDS.length}
                nombre={format.nombre}
                descripcion={format.descripcion}
                cuando={format.cuando}
                prompt={buildPrompt(format, undefined, lang)}
                plantillas={plantillasDe(lang, id).map(({ id: plantillaId, nombre, colores }) => ({
                  id: plantillaId,
                  nombre,
                  colores,
                }))}
                priority={i < 3}
              />
            );
          })}
          <Inside lang={lang} />
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
