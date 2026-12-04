#!/usr/bin/env node
/**
 * Keeps the motion-3d skill in step with the code:
 *
 *   src/styles/<id>.ts            -> .claude/skills/motion-3d/styles/<id>/style.ts
 *   public/styles/<id>[-reel].jpg -> .claude/skills/motion-3d/styles/<id>/miniatura[-reel].jpg
 *   (+ a small README per style)
 *
 * and mirrors the whole skill to .agents/skills/motion-3d for other agents.
 *
 *   npm run skills:sync
 *
 * `npm run styles:thumbs` calls it automatically.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { root, styleIds } from "./lib/cli.mjs";

const skill = path.join(root, ".claude", "skills", "motion-3d");
const stylesDir = path.join(skill, "styles");
mkdirSync(stylesDir, { recursive: true });

const field = (source, name) => source.match(new RegExp(`${name}:\\s*\\n?\\s*"([^"]+)"`))?.[1] ?? "";

for (const id of styleIds()) {
  const source = readFileSync(path.join(root, "src", "styles", `${id}.ts`), "utf8");
  const dir = path.join(stylesDir, id);
  mkdirSync(dir, { recursive: true });

  writeFileSync(
    path.join(dir, "style.ts"),
    `// Copy of src/styles/${id}.ts — do not edit here. Edit the original and run \`npm run skills:sync\`.\n${source}`,
    "utf8",
  );

  const thumbs = [
    [`${id}.jpg`, "miniatura.jpg"],
    [`${id}-reel.jpg`, "miniatura-reel.jpg"],
  ];
  for (const [from, to] of thumbs) {
    const file = path.join(root, "public", "styles", from);
    if (existsSync(file)) cpSync(file, path.join(dir, to));
  }

  writeFileSync(
    path.join(dir, "README.md"),
    [
      `# ${field(source, "nombre") || id}`,
      "",
      field(source, "descripcion"),
      "",
      `- **id:** \`${id}\` (campo \`estilo\` del reel y de la cabecera del guion)`,
      `- **Narrador sugerido:** ${field(source, "narradorSugerido")}`,
      `- **Código:** [style.ts](style.ts) (copia de \`src/styles/${id}.ts\`)`,
      `- **En directo:** \`/galeria/${id}\` · con ajustes: \`/galeria/${id}?ajustes=1\``,
      "",
      "![16:9](miniatura.jpg)",
      "",
      "![9:16](miniatura-reel.jpg)",
      "",
    ].join("\n"),
    "utf8",
  );
  console.log(`  styles/${id}`);
}

const mirror = path.join(root, ".agents", "skills", "motion-3d");
rmSync(mirror, { recursive: true, force: true });
cpSync(skill, mirror, { recursive: true });
console.log("Skill sincronizada: .claude/skills/motion-3d → .agents/skills/motion-3d");
