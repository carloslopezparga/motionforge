import { FormatPage, formatMetadata, formatParams } from "../../../../galeria/formato/page";

type Params = { params: Promise<{ format: string }> };

export const dynamicParams = false;

export const generateStaticParams = () => formatParams().map(({ id }) => ({ format: id }));

export async function generateMetadata({ params }: Params) {
  return formatMetadata("en", (await params).format);
}

export default async function Format({ params }: Params) {
  return <FormatPage lang="en" id={(await params).format} />;
}
