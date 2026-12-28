/**
 * Parses the text of a script (guiones/<name>.md). Pure: no files, no paths.
 * The scripts read it through ./guion.mjs; the website (gallery templates)
 * imports it directly, so both read a header the same way.
 *
 * The format is documented in guiones/README.md.
 */

/** The text without its <!-- comments -->. One that is never closed runs to the end. */
const withoutComments = (text) =>
  text
    .split("<!--")
    .map((piece, i) => (i === 0 ? piece : piece.split("-->").slice(1).join("-->")))
    .join("");

/**
 * @typedef {{ marca: string } | { texto: string }} Segment
 * @returns {{
 *   meta: Record<string, string>,
 *   paragraphs: string[],            // what the voice reads, one entry per paragraph
 *   words: string[],                 // every spoken word, punctuation attached
 *   cues: Record<string, number>,    // [[marca]] -> index of the next spoken word
 *   blocks: Segment[][],             // each paragraph with its [[marcas]] in place
 * }}
 */
export const parseGuion = (text) => {
  let body = text.replace(/\r\n/g, "\n");
  // Notepad likes to start files with an invisible byte-order mark.
  if (body.charCodeAt(0) === 0xfeff) body = body.slice(1);
  const meta = {};

  const frontmatter = body.match(/^---\n([\s\S]*?)\n---\n?/);
  if (frontmatter) {
    for (const line of frontmatter[1].split("\n")) {
      const match = line.match(/^([A-Za-z_]\w*)\s*:\s*(.*)$/);
      if (!match) continue;
      meta[match[1]] = match[2]
        .trim()
        .replace(/^(["'])(.*)\1$/, "$2")
        .replace(/\\n/g, "\n");
    }
    body = body.slice(frontmatter[0].length);
  }

  body = withoutComments(body)
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");

  const words = [];
  const cues = {};
  const paragraphs = [];
  const blocks = [];
  // A [[marca]] or a run of non-space characters that is not the start of one.
  const token = /\[\[([\w-]+)\]\]|((?:(?!\[\[)\S)+)/g;

  for (const block of body.split(/\n\s*\n/)) {
    const spoken = [];
    const segments = [];
    for (const match of block.matchAll(token)) {
      if (match[1]) {
        cues[match[1]] = words.length + spoken.length;
        segments.push({ marca: match[1] });
      } else {
        spoken.push(match[2]);
        const last = segments.at(-1);
        if (last && "texto" in last) last.texto += ` ${match[2]}`;
        else segments.push({ texto: match[2] });
      }
    }
    if (spoken.length === 0) continue;
    words.push(...spoken);
    paragraphs.push(spoken.join(" "));
    blocks.push(segments);
  }

  return { meta, paragraphs, words, cues, blocks };
};

/**
 * Header fields that are not props of the video: `formato` picks the
 * composition; `plantilla` is the name the gallery shows for a ready-made
 * script (guiones/README.md, «Plantillas»).
 */
const NOT_PROPS = new Set(["formato", "plantilla"]);

const parseValue = (value) => {
  const text = value.trim();
  if (/^[[{]/.test(text)) {
    try {
      return JSON.parse(text);
    } catch {
      return value;
    }
  }
  if (text === "true") return true;
  if (text === "false") return false;
  if (text !== "" && /^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  return value;
};

/** Fields the formats always expect as text, even when they look like a number. */
const TEXT = new Set([
  "titulo",
  "subtitulo",
  "narrador",
  "producto",
  "nombre",
  "eslogan",
  "detalle",
  "logo",
  "pantalla",
  "unidad",
]);

/** Lists of texts: `etiquetas: [2021, 2022]` means "2021", "2022". */
const TEXT_LISTS = new Set(["etiquetas"]);

/** A value written as text (script header, command line) with its real type. */
export const propValue = (key, value) => {
  if (TEXT.has(key)) return value;
  const parsed = parseValue(value);
  return TEXT_LISTS.has(key) && Array.isArray(parsed) ? parsed.map(String) : parsed;
};

/**
 * Turns a script header into the input props of its video:
 *
 *   formato: producto          -> which composition (default "revelado")
 *   titulo: Hola               -> props.titulo
 *   datos: [1, 2.5, 10]        -> lists and objects are written as JSON
 *   contador: 10               -> numbers and true/false keep their type
 *
 * Text fields the formats always expect as text stay text even when they
 * look like a number.
 */
export const propsFromMeta = (meta) => {
  const props = {};
  for (const [key, value] of Object.entries(meta)) {
    if (NOT_PROPS.has(key)) continue;
    props[key] = propValue(key, value);
  }
  return { formato: meta.formato || "revelado", props };
};
