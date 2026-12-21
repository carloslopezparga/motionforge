import type { Colors, FormatMeta } from "./types";

/** What the prompt needs from a ready-made script (src/lib/plantillas.ts). */
export type PromptPlantilla = {
  id: string;
  nombre: string;
  colores: Colors;
  contenido: Record<string, unknown>;
};

/** A parameter value as it is written in a script header. */
const asHeader = (value: unknown): string => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value.replace(/\n/g, " ");
  return JSON.stringify(value);
};

/**
 * The text «Usar este formato» copies in /galeria: a request, ready to paste
 * into Claude Code, with one line per thing the format needs to know.
 * Lines in [brackets] are for the person to fill in. With a template, the
 * brackets already hold its values and the request starts from its script.
 */
export const buildPrompt = (format: FormatMeta, plantilla?: PromptPlantilla): string => {
  const content: Record<string, unknown> = plantilla?.contenido ?? format.ejemplo;
  const colores = plantilla?.colores ?? format.colores;
  const titulo = asHeader(content.titulo ?? format.ejemplo.titulo);
  const subtitulo = asHeader(content.subtitulo);

  const lines = plantilla
    ? [
        `Hazme un reel con el formato «${format.nombre}» de MotionForge (formato: ${format.id}), partiendo de la plantilla «${plantilla.nombre}» (guiones/${plantilla.id}.md).`,
        "Cambia lo que va entre corchetes por lo de mi marca; lo que no toque, déjalo como en la plantilla.",
        "",
        "Tema: [de qué va el vídeo y para quién es]",
        `Título: [${titulo}]`,
        `Subtítulo: [${subtitulo}]`,
      ]
    : [
        `Hazme un reel con el formato «${format.nombre}» de MotionForge (formato: ${format.id}).`,
        "",
        "Tema: [de qué va el vídeo y para quién es]",
        `Título: [texto grande; p. ej. «${titulo}»]`,
        "Subtítulo: [una línea, o nada]",
      ];

  lines.push(
    `Colores: principal [${colores.colorPrincipal}], secundario [${colores.colorSecundario}], fondo [${colores.fondo}] — o «sácalos de references/».`,
  );

  if (format.parametros.length > 0) {
    lines.push("", "Parámetros del formato:");
    for (const parametro of format.parametros) {
      const value = plantilla ? asHeader(content[parametro.nombre]) : parametro.ejemplo;
      lines.push(`- ${parametro.nombre}: [${value}] — ${parametro.que}`);
    }
  }

  lines.push(
    "",
    plantilla
      ? `Guion: [el de la plantilla adaptado a mi marca, o el mío]. Narrador: ${format.narradorSugerido}.`
      : `Guion: [lo que dice la voz, o «escríbelo tú»]. Narrador: ${format.narradorSugerido}.`,
    `Marcas del guion, en este orden: ${format.marcas.map((marca) => `[[${marca.nombre}]]`).join(" ")}.`,
    "",
    "Sigue la skill motion-3d: guion, voz, fotogramas de revisión, y enséñame el still principal antes del render final.",
  );

  return lines.join("\n");
};
