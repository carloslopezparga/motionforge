import type { Lang } from "../i18n/lang";
import type { Colors, FormatMeta } from "./types";

/** What the prompt needs from a ready-made script (src/lib/plantillas.ts). */
export type PromptPlantilla = {
  archivo: string;
  nombre: string;
  colores: Colors;
  contenido: Record<string, unknown>;
};

/** A parameter value as it is written in a script header. */
export const asHeader = (value: unknown): string => {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value.replace(/\n/g, " ");
  return JSON.stringify(value);
};

const WORDS = {
  es: {
    hazme: (name: string, id: string) =>
      `Hazme un reel con el formato «${name}» de MotionForge (formato: ${id})`,
    partiendo: (name: string, file: string) => `, partiendo de la plantilla «${name}» (guiones/${file}.md).`,
    cambia:
      "Cambia lo que va entre corchetes por lo de mi marca; lo que no toque, déjalo como en la plantilla.",
    tema: "Tema: [de qué va el vídeo y para quién es]",
    titulo: (text: string) => `Título: [${text}]`,
    tituloLibre: (text: string) => `Título: [texto grande; p. ej. «${text}»]`,
    subtitulo: (text: string) => `Subtítulo: [${text}]`,
    subtituloLibre: "Subtítulo: [una línea, o nada]",
    colores: ({ colorPrincipal, colorSecundario, fondo }: Colors) =>
      `Colores: principal [${colorPrincipal}], secundario [${colorSecundario}], fondo [${fondo}] — o «sácalos de references/».`,
    parametros: "Parámetros del formato:",
    guion: "Guion: [el de la plantilla adaptado a mi marca, o el mío].",
    guionLibre: "Guion: [lo que dice la voz, o «escríbelo tú»].",
    narrador: (name: string) => ` Narrador: ${name}.`,
    marcas: (names: string) => `Marcas del guion, en este orden: ${names}.`,
    sigue:
      "Sigue la skill motion-3d: guion, voz, fotogramas de revisión, y enséñame el still principal antes del render final.",
  },
  en: {
    hazme: (name: string, id: string) =>
      `Make me a reel with the “${name}” format of MotionForge (formato: ${id})`,
    partiendo: (name: string, file: string) => `, starting from the template “${name}” (guiones/${file}.md).`,
    cambia: "Change what is in brackets for my brand; leave the rest as it is in the template.",
    tema: "Topic: [what the video is about and who it is for]",
    titulo: (text: string) => `Title: [${text}]`,
    tituloLibre: (text: string) => `Title: [big text; e.g. “${text}”]`,
    subtitulo: (text: string) => `Subtitle: [${text}]`,
    subtituloLibre: "Subtitle: [one line, or nothing]",
    colores: ({ colorPrincipal, colorSecundario, fondo }: Colors) =>
      `Colours: main [${colorPrincipal}], secondary [${colorSecundario}], background [${fondo}] — or “take them from references/”.`,
    parametros: "Parameters of the format:",
    guion: "Script: [the one of the template adapted to my brand, or my own].",
    guionLibre: "Script: [what the voice says, or “you write it”].",
    narrador: (name: string) => ` Narrator: ${name}.`,
    marcas: (names: string) => `Marks of the script, in this order: ${names}.`,
    sigue:
      "Follow the motion-3d skill: script, voice, review frames, and show me the main still before the final render.",
  },
} satisfies Record<Lang, unknown>;

/**
 * The text «Usar este formato» copies in the gallery: a request, ready to paste
 * into Claude Code, with one line per thing the format needs to know.
 * Lines in [brackets] are for the person to fill in. With a template, the
 * brackets already hold its values and the request starts from its script.
 */
export const buildPrompt = (
  format: FormatMeta,
  plantilla?: PromptPlantilla,
  lang: Lang = "es",
): string => {
  const words = WORDS[lang];
  const content: Record<string, unknown> = plantilla?.contenido ?? format.ejemplo;
  const titulo = asHeader(content.titulo ?? format.ejemplo.titulo);
  const hazme = words.hazme(format.nombre, format.id);

  const lines = plantilla
    ? [
        `${hazme}${words.partiendo(plantilla.nombre, plantilla.archivo)}`,
        words.cambia,
        "",
        words.tema,
        words.titulo(titulo),
        words.subtitulo(asHeader(content.subtitulo)),
      ]
    : [`${hazme}.`, "", words.tema, words.tituloLibre(titulo), words.subtituloLibre];

  lines.push(words.colores(plantilla?.colores ?? format.colores));

  if (format.parametros.length > 0) {
    lines.push("", words.parametros);
    for (const parametro of format.parametros) {
      const value = plantilla ? asHeader(content[parametro.nombre]) : parametro.ejemplo;
      lines.push(`- ${parametro.nombre}: [${value}] — ${parametro.que}`);
    }
  }

  lines.push(
    "",
    `${plantilla ? words.guion : words.guionLibre}${words.narrador(format.narradorSugerido)}`,
    words.marcas(format.marcas.map((marca) => `[[${marca.nombre}]]`).join(" ")),
    "",
    words.sigue,
  );

  return lines.join("\n");
};
