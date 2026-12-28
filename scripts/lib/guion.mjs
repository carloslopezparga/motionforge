/**
 * Reads guiones/<name>.md. The format is documented in guiones/README.md; the
 * parsing itself lives in ./guion-text.mjs, which the website shares.
 */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { root } from "./cli.mjs";
import { parseGuion, propValue, propsFromMeta } from "./guion-text.mjs";

export const guionPath = (name) => path.join(root, "guiones", `${name}.md`);

/**
 * @returns {ReturnType<typeof parseGuion> | null}
 *   meta, paragraphs (what the voice reads), words (every spoken word),
 *   cues ([[marca]] -> index of the next spoken word) and blocks.
 */
export const readGuion = (name) => {
  const file = guionPath(name);
  if (!existsSync(file)) return null;
  return parseGuion(readFileSync(file, "utf8"));
};

/** `--prop.titulo="Hola\nmundo"`: one field of the video changed without touching the script (`\n` breaks the line). */
export const propsFromFlags = (args = process.argv.slice(2)) =>
  Object.fromEntries(
    args.flatMap((arg) => {
      const match = arg.match(/^--prop\.([\w-]+)=([\s\S]*)$/);
      return match ? [[match[1], propValue(match[1], match[2].replaceAll("\\n", "\n"))]] : [];
    }),
  );

/**
 * Turns a script header into the input props of its video (see
 * propsFromMeta) and remembers which script it was, for the voice.
 */
export const propsFromGuion = (name, guion) => {
  const { formato, props } = propsFromMeta(guion.meta);
  return { formato, props: { guion: name, ...props } };
};
