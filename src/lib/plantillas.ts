import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
// The same parser the render scripts use, so a header means the same here.
import { parseGuion, propsFromMeta } from "../../scripts/lib/guion-text.mjs";
import { FORMATS, isFormatId, type Colors, type FormatId } from "../formats";

/** A [[marca]] or a run of spoken words, in reading order. */
export type GuionSegment = { marca: string } | { texto: string };

/**
 * A TEMPLATE is a ready-made script in guiones/: a whole reel (texts, colours,
 * the format's parameters and what the voice says) that only needs its own
 * brand. Its header carries `plantilla: <name>`; scripts without one are the
 * user's own videos and stay out of the gallery.
 */
export type Plantilla = {
  /** File name without ".md": what `npm run reel -- <id>` takes. */
  id: string;
  nombre: string;
  formato: FormatId;
  colores: Colors;
  /** Input props of the video, besides the colours (titulo, subtitulo, parameters). */
  contenido: Record<string, unknown>;
  narrador: string;
  /** What the voice says, paragraph by paragraph, with its [[marcas]]. */
  guion: GuionSegment[][];
};

// Read at build time (every gallery page is static), from the project root.
const GUIONES = path.join(process.cwd(), "guiones");

let cache: Plantilla[] | null = null;

/** Every template, read once per build. The format's own example goes first. */
export const allPlantillas = (): Plantilla[] => {
  if (cache) return cache;

  const found: Plantilla[] = [];
  for (const file of readdirSync(GUIONES)) {
    if (!file.endsWith(".md") || file === "README.md") continue;
    const id = file.slice(0, -3);
    const parsed = parseGuion(readFileSync(path.join(GUIONES, file), "utf8"));
    const nombre = parsed.meta.plantilla?.trim();
    const { formato, props } = propsFromMeta(parsed.meta);
    if (!nombre || !isFormatId(formato)) continue;

    const format = FORMATS[formato];
    const { colorPrincipal, colorSecundario, fondo, narrador, ...contenido } = props as Record<
      string,
      unknown
    >;
    const color = (value: unknown, fallback: string) =>
      typeof value === "string" && value !== "" ? value : fallback;

    found.push({
      id,
      nombre,
      formato,
      colores: {
        colorPrincipal: color(colorPrincipal, format.colores.colorPrincipal),
        colorSecundario: color(colorSecundario, format.colores.colorSecundario),
        fondo: color(fondo, format.colores.fondo),
      },
      contenido,
      narrador: typeof narrador === "string" ? narrador : format.narradorSugerido,
      guion: parsed.blocks,
    });
  }

  // The script named after the format (or `demo`, the first one) is its example.
  const first = (plantilla: Plantilla) =>
    plantilla.id === plantilla.formato || plantilla.id === "demo" ? 0 : 1;
  found.sort((a, b) => first(a) - first(b) || a.id.localeCompare(b.id, "es"));

  cache = found;
  return found;
};

export const plantillasDe = (formato: FormatId): Plantilla[] =>
  allPlantillas().filter((plantilla) => plantilla.formato === formato);
