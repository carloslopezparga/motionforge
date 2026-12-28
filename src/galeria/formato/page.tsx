import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "../../app/_components/SiteFooter";
import { SiteHeader } from "../../app/_components/SiteHeader";
import { FORMAT_IDS, isFormatId } from "../../formats";
import { formatIn } from "../../i18n/formats";
import { alternates, LOCALE, mediaOf, OTHER, pathOf, type Lang } from "../../i18n/lang";
import { plantillasDe } from "../../lib/plantillas";
import { withExamples } from "../withExamples";
import { WORDS } from "../words";
import { SILENT_CUES } from "./cues";
import { FormatLive } from "./FormatLive";

/**
 * The page of a format, written once for both languages: /galeria/<id> and
 * /gallery/<id>. Apart from the gallery, which would otherwise make everybody
 * download the player.
 */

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
