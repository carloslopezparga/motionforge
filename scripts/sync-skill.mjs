#!/usr/bin/env node
/**
 * Keeps the motion-3d skill in step with the code:
 *
 *   src/formats/<id>.ts               -> a row in .claude/skills/motion-3d/formatos/README.md
 *   public/formatos/<id>[-reel].jpg   -> .claude/skills/motion-3d/formatos/<id>[-reel].jpg
 *
 * and mirrors the whole skill to .agents/skills/motion-3d for other agents.
 *
 *   npm run skills:sync
 *
 * `npm run formatos:thumbs` calls it automatically.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { compositionId, formatIds, root } from "./lib/cli.mjs";
import { parseGuion } from "./lib/guion-text.mjs";

const skill = path.join(root, ".claude", "skills", "motion-3d");
const dir = path.join(skill, "formatos");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

/**
 * Reads `name: "…"` (or `'…'`, possibly on the next line) from a format file.
 * Only the first match counts: a row's own field comes before any nested one.
 */
const field = (source, name) => {
  const match = source.match(
    new RegExp(`\\b${name}:\\s*\\n?\\s*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^'\\\\]|\\\\.)*)')`),
  );
  return match?.[1] ?? match?.[2] ?? "";
};

/**
 * The top-level `{ … }` objects of a list, in order. Braces inside strings
 * (a JSON example, for instance) do not count.
 */
const objects = (block) => {
  const found = [];
  let depth = 0;
  let start = -1;
  let quote = null;
  for (let i = 0; i < block.length; i++) {
    const char = block[i];
    if (quote) {
      if (char === "\\") i++;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "{") {
      if (depth === 0) start = i + 1;
      depth++;
    } else if (char === "}") {
      depth--;
      if (depth === 0) found.push(block.slice(start, i));
    }
  }
  return found;
};

/** Reads the `{ nombre: "…", que: "…", ejemplo?: "…" }` rows of a list field. */
const rows = (source, name) => {
  const block = source.match(new RegExp(`\\b${name}:\\s*\\[([\\s\\S]*?)\\n  \\]`))?.[1] ?? "";
  return objects(block).map((row) => ({
    nombre: field(row, "nombre"),
    que: field(row, "que"),
    ejemplo: field(row, "ejemplo"),
  }));
};

/** Ready-made scripts (guiones/*.md with a `plantilla:` header), by format. */
const plantillas = {};
for (const file of readdirSync(path.join(root, "guiones"))) {
  if (!file.endsWith(".md") || file === "README.md") continue;
  const { meta } = parseGuion(readFileSync(path.join(root, "guiones", file), "utf8"));
  if (!meta.plantilla) continue;
  const formato = meta.formato || "revelado";
  (plantillas[formato] ??= []).push({ id: file.slice(0, -3), nombre: meta.plantilla });
}

// The gallery order is the order of the registry, not of the file system.
const index = readFileSync(path.join(root, "src", "formats", "index.ts"), "utf8");
const registered = index.match(/export const FORMATS = \{([^}]*)\}/)?.[1] ?? "";
const order = registered
  .split(",")
  .map((name) => name.trim())
  .filter(Boolean);
const ids = [...order, ...formatIds().filter((id) => !order.includes(id))].filter((id) =>
  formatIds().includes(id),
);

const sections = [];
const table = ["| Formato | `formato:` | Cuándo usarlo | Narrador |", "| --- | --- | --- | --- |"];

for (const id of ids) {
  const source = readFileSync(path.join(root, "src", "formats", `${id}.ts`), "utf8");
  const nombre = field(source, "nombre") || id;

  for (const suffix of ["", "-reel"]) {
    const file = path.join(root, "public", "formatos", `${id}${suffix}.jpg`);
    if (existsSync(file)) cpSync(file, path.join(dir, `${id}${suffix}.jpg`));
  }

  table.push(
    `| **${nombre}** | \`${id}\` | ${field(source, "cuando")} | ${field(source, "narradorSugerido")} |`,
  );

  const parametros = rows(source, "parametros");
  const marcas = rows(source, "marcas");
  sections.push(
    [
      `## ${nombre} (\`${id}\`)`,
      "",
      field(source, "descripcion"),
      "",
      `- **Composiciones:** \`${compositionId(id)}\` (9:16) y \`${compositionId(id, true)}\` (16:9)`,
      `- **Datos y aspecto por defecto:** \`src/formats/${id}.ts\``,
      `- **En directo:** \`/galeria/${id}\` · con ajustes: \`/galeria/${id}?ajustes=1\``,
      `- **Marcas del guion:** ${marcas.map((marca) => `\`[[${marca.nombre}]]\` ${marca.que}`).join(" · ") || "—"}`,
      parametros.length
        ? `- **Parámetros propios:**\n${parametros
            .map((p) => `  - \`${p.nombre}\`: ${p.que} Ejemplo: \`${p.ejemplo}\``)
            .join("\n")}`
        : "- **Parámetros propios:** ninguno (solo textos y colores).",
      `- **Plantillas listas:** ${
        (plantillas[id] ?? [])
          .map((plantilla) => `\`guiones/${plantilla.id}.md\` (${plantilla.nombre})`)
          .join(" · ") || "ninguna todavía"
      }. Se renderizan tal cual con \`npm run reel -- <nombre>\`; para un vídeo nuevo, copia la que más se parezca y cambia marca, textos y colores.`,
      "",
      existsSync(path.join(dir, `${id}.jpg`)) ? `![16:9](${id}.jpg)` : "",
      "",
    ].join("\n"),
  );
  console.log(`  formatos/${id}`);
}

writeFileSync(
  path.join(dir, "README.md"),
  [
    "# Formatos",
    "",
    "Generado por `npm run skills:sync` a partir de `src/formats/`. **No edites aquí.**",
    "",
    "Un formato es una escena entera (objeto, cámara, timeline, luz y postprocesado).",
    "Todos aceptan `titulo`, `subtitulo`, `colorPrincipal`, `colorSecundario` y `fondo`.",
    "",
    ...table,
    "",
    ...sections,
  ].join("\n"),
  "utf8",
);

// The old per-style folders are gone for good.
rmSync(path.join(skill, "styles"), { recursive: true, force: true });

const mirror = path.join(root, ".agents", "skills", "motion-3d");
rmSync(mirror, { recursive: true, force: true });
cpSync(skill, mirror, { recursive: true });
console.log("Skill sincronizada: .claude/skills/motion-3d → .agents/skills/motion-3d");
