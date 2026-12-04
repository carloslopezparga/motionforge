import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FORMATS, FORMAT_IDS, isFormatId } from "../../../formats";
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
  return { title: `Formato ${format.nombre}`, description: format.descripcion };
}

export default async function FormatoPage({ params }: Params) {
  const { formato } = await params;
  if (!isFormatId(formato)) notFound();
  return <FormatLive formatId={formato} />;
}
