import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FORMAT_IDS, isFormatId, type FormatId } from "../formats";
import type { FormatMeta } from "../formats";
import { asHeader, buildPrompt } from "../formats/prompt";
import { formatIn } from "../i18n/formats";
import { alternates, LOCALE, mediaOf, OTHER, pathOf, type Lang } from "../i18n/lang";
import { allPlantillas, plantillasDe } from "../lib/plantillas";
import { SiteFooter } from "../app/_components/SiteFooter";
import { SiteHeader } from "../app/_components/SiteHeader";
import { SILENT_CUES } from "./formato/cues";
import { FormatLive } from "./formato/FormatLive";
import { FormatCard } from "./FormatCard";
import { Inside } from "./Inside";
import { WORDS } from "./words";

/**
 * The gallery and the page of a format, written once for both languages:
 * /galeria in Spanish and /gallery in English.
 */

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

export const formatMetadata = (lang: Lang, id: string): Metadata => {
  if (!isFormatId(id)) return {};
  const format = formatIn(lang, id);
  return {
    title: WORDS[lang].formato(format.nombre),
    description: format.descripcion,
    alternates: alternates("galeria", lang, id),
    openGraph: {
      type: "website",
      locale: LOCALE[lang],
      siteName: "MotionForge",
      images: [{ url: mediaOf(lang, `${id}.jpg`), width: 1280, height: 720 }],
    },
  };
};

export const formatParams = () => FORMAT_IDS.map((id) => ({ id }));

/** A format in that language, with the values of its first template as its examples. */
const withExamples = (lang: Lang, id: FormatId): FormatMeta => {
  const format = formatIn(lang, id);
  const example = plantillasDe(lang, id)[0]?.contenido;
  if (lang === "es" || !example) return format;
  return {
    ...format,
    ejemplo: { ...format.ejemplo, ...example },
    parametros: format.parametros.map((one) => ({ ...one, ejemplo: asHeader(example[one.nombre]) })),
  };
};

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

export function FormatPage({ lang, id }: { lang: Lang; id: string }) {
  if (!isFormatId(id)) notFound();
  const index = FORMAT_IDS.indexOf(id);
  const count = FORMAT_IDS.length;
  const neighbour = (step: number) => {
    const other = FORMAT_IDS[(index + step + count) % count];
    return { id: other, nombre: formatIn(lang, other).nombre };
  };
  // Read from guiones/ at build time: the page is static.
  return (
    <>
      <SiteHeader current="galeria" lang={lang} other={pathOf("galeria", OTHER[lang], id)} />
      <FormatLive
        lang={lang}
        format={withExamples(lang, id)}
        place={{ index, count, previous: neighbour(-1), next: neighbour(1) }}
        plantillas={plantillasDe(lang, id)}
        cues={SILENT_CUES[id]}
      />
      <SiteFooter lang={lang} />
    </>
  );
}
