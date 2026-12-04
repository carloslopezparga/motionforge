import type { FormatMeta } from "./types";

/**
 * The text «Usar este formato» copies in /galeria: a request, ready to paste
 * into Claude Code, with one line per thing the format needs to know.
 * Lines in [brackets] are for the person to fill in.
 */
export const buildPrompt = (format: FormatMeta): string => {
  const lines = [
    `Hazme un reel con el formato «${format.nombre}» de MotionForge (formato: ${format.id}).`,
    "",
    "Tema: [de qué va el vídeo y para quién es]",
    `Título: [texto grande; p. ej. «${format.ejemplo.titulo.replace(/\n/g, " ")}»]`,
    "Subtítulo: [una línea, o nada]",
    `Colores: principal [${format.colores.colorPrincipal}], secundario [${format.colores.colorSecundario}], fondo [${format.colores.fondo}] — o «sácalos de references/».`,
  ];

  if (format.parametros.length > 0) {
    lines.push("", "Parámetros del formato:");
    for (const parametro of format.parametros) {
      lines.push(`- ${parametro.nombre}: [${parametro.ejemplo}] — ${parametro.que}`);
    }
  }

  lines.push(
    "",
    `Guion: [lo que dice la voz, o «escríbelo tú»]. Narrador: ${format.narradorSugerido}.`,
    `Marcas del guion, en este orden: ${format.marcas.map((marca) => `[[${marca.nombre}]]`).join(" ")}.`,
    "",
    "Sigue la skill motion-3d: guion, voz, fotogramas de revisión, y enséñame el still principal antes del render final.",
  );

  return lines.join("\n");
};
