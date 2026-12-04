/** Reads guiones/<name>.md. The format is documented in guiones/README.md. */
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { root } from "./cli.mjs";

export const guionPath = (name) => path.join(root, "guiones", `${name}.md`);

/**
 * @returns {{
 *   meta: Record<string, string>,
 *   paragraphs: string[],            // what the voice reads, one entry per paragraph
 *   words: string[],                 // every spoken word, punctuation attached
 *   cues: Record<string, number>,    // [[marca]] -> index of the next spoken word
 * } | null}
 */
export const readGuion = (name) => {
  const file = guionPath(name);
  if (!existsSync(file)) return null;

  let body = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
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

  body = body
    .replace(/<!--[\s\S]*?-->/g, "")
    .split("\n")
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n");

  const words = [];
  const cues = {};
  const paragraphs = [];
  // A [[marca]] or a run of non-space characters that is not the start of one.
  const token = /\[\[([\w-]+)\]\]|((?:(?!\[\[)\S)+)/g;

  for (const block of body.split(/\n\s*\n/)) {
    const spoken = [];
    for (const match of block.matchAll(token)) {
      if (match[1]) cues[match[1]] = words.length + spoken.length;
      else spoken.push(match[2]);
    }
    if (spoken.length === 0) continue;
    words.push(...spoken);
    paragraphs.push(spoken.join(" "));
  }

  return { meta, paragraphs, words, cues };
};
