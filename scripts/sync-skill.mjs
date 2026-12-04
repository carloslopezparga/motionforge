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
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { compositionId, formatIds, root } from "./lib/cli.mjs";

const skill = path.join(root, ".claude", "skills", "motion-3d");
const dir = path.join(skill, "formatos");
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });

/** Reads `name: "…"` (possibly on the next line) from a format file. */
const field = (source, name) =>
  source.match(new RegExp(`\\b${name}:\\s*\\n?\\s*"((?:[^"\\\\]|\\\\.)*)"`))?.[1] ?? "";

/** Reads the `{ nombre: "…", que: "…", ejemplo?: "…" }` rows of a list field. */
const rows = (source, name) => {
  const block = source.match(new RegExp(`\\b${name}:\\s*\\[([\\s\\S]*?)\\n  \\]`))?.[1] ?? "";
  return [...block.matchAll(/\{([\s\S]*?)\}/g)].map((match) => ({
    nombre: field(match[1], "nombre"),
    que: field(match[1], "que"),
    ejemplo: field(match[1], "ejemplo"),
  }));
};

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
