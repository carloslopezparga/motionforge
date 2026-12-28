/**
 * Brings machines into the workshop (public/taller).
 *
 *   npm run taller -- ../carloslopezparga/out/web            every machine of that folder
 *   npm run taller -- ../carloslopezparga/out/web kiln        only this one
 *
 * The folder is what `scripts/blender/web.py` writes: <id>.glb, <id>.json and
 * <id>-base.webp. The GLB is compressed with gltfpack keeping the names of its
 * nodes and materials: the JSON refers to them.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const [folder, ...only] = process.argv.slice(2);
if (!folder || !fs.existsSync(folder)) {
  console.error("Uso: npm run taller -- <carpeta con los .glb> [máquina…]");
  process.exit(1);
}

const gltfpack = createRequire(import.meta.url).resolve("gltfpack/cli.js");
const target = path.resolve("public/taller");
fs.mkdirSync(target, { recursive: true });

const ids = fs
  .readdirSync(folder)
  .filter((file) => file.endsWith(".glb"))
  .map((file) => file.slice(0, -4))
  .filter((id) => only.length === 0 || only.includes(id));

for (const id of ids) {
  const from = path.join(folder, `${id}.glb`);
  const to = path.join(target, `${id}.glb`);
  // Meshopt compression; 14 bits per position and 8 for the shade keep it invisible.
  const flags = ["-cc", "-kn", "-km", "-vp", "14", "-vn", "10", "-vc", "8"];
  const result = spawnSync(process.execPath, [gltfpack, "-i", from, "-o", to, ...flags], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
  for (const file of [`${id}.json`, `${id}-base.webp`]) {
    fs.copyFileSync(path.join(folder, file), path.join(target, file));
  }
  const kb = (file) => Math.round(fs.statSync(file).size / 1000);
  console.log(`${id}: ${kb(from)} kB → ${kb(to)} kB`);
}
if (ids.length === 0) console.error("No hay ningún .glb con ese nombre en la carpeta.");
