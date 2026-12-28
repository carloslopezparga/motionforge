import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FORMATS, FORMAT_IDS, isFormatId } from "../../../formats";
import { plantillasDe } from "../../../lib/plantillas";
import { SILENT_CUES } from "./cues";
import { FormatLive } from "./FormatLive";

type Params = { params: Promise<{ formato: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return FORMAT_IDS.map((formato) => ({ formato }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { formato } = await params;
  if (!isFormatId(formato)) return {};
  const format = FORMATS[formato];
  return {
    title: `Formato ${format.nombre}`,
    description: format.descripcion,
    openGraph: {
      images: [{ url: `/formatos/${formato}.jpg`, width: 1280, height: 720 }],
    },
  };
}

export default async function FormatoPage({ params }: Params) {
  const { formato } = await params;
  if (!isFormatId(formato)) notFound();
  // Read from guiones/ at build time: the page is static.
  return (
    <FormatLive
      formatId={formato}
      plantillas={plantillasDe(formato)}
      cues={SILENT_CUES[formato]}
    />
  );
}
