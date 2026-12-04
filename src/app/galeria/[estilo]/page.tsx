import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STYLES, STYLE_IDS, isStyleId } from "../../../styles";
import { StylePreview } from "./StylePreview";

type Params = { params: Promise<{ estilo: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return STYLE_IDS.map((estilo) => ({ estilo }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { estilo } = await params;
  if (!isStyleId(estilo)) return {};
  const style = STYLES[estilo];
  return { title: `Estilo ${style.nombre}`, description: style.descripcion };
}

export default async function EstiloPage({ params }: Params) {
  const { estilo } = await params;
  if (!isStyleId(estilo)) notFound();
  return <StylePreview styleId={estilo} />;
}
