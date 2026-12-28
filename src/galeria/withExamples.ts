import type { FormatId, FormatMeta } from "../formats";
import { asHeader } from "../formats/prompt";
import { formatIn } from "../i18n/formats";
import type { Lang } from "../i18n/lang";
import { plantillasDe } from "../lib/plantillas";

/** A format in that language, with the values of its first template as its examples. */
export const withExamples = (lang: Lang, id: FormatId): FormatMeta => {
  const format = formatIn(lang, id);
  const example = plantillasDe(lang, id)[0]?.contenido;
  if (lang === "es" || !example) return format;
  return {
    ...format,
    ejemplo: { ...format.ejemplo, ...example },
    parametros: format.parametros.map((one) => ({ ...one, ejemplo: asHeader(example[one.nombre]) })),
  };
};
