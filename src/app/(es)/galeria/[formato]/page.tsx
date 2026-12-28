import { FormatPage, formatMetadata, formatParams } from "../../../../galeria/formato/page";

type Params = { params: Promise<{ formato: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => formatParams().map(({ id }) => ({ formato: id }));

export async function generateMetadata({ params }: Params) {
  return formatMetadata("es", (await params).formato);
}

export default async function Formato({ params }: Params) {
  return <FormatPage lang="es" id={(await params).formato} />;
}
