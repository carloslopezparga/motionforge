#!/usr/bin/env node
/**
 * Prepares a 3D model for the web and for video:
 *
 *   1. gltfpack  compresses the geometry (meshopt) -> public/models/<name>.glb
 *   2. gltfjsx   writes a typed React component    -> src/scenes/models/<Name>.tsx
 *
 *   npm run optimize:model -- descargas/robot.glb
 *   npm run optimize:model -- descargas/robot.gltf --nombre=mascota
 *   npm run optimize:model -- descargas/robot.glb --simplificar=0.5   (half the triangles)
 *
 * Only use models you may redistribute (CC0 or your own) and write down where
 * each one comes from in public/models/README.md.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { positional, readFlag, root, run } from "./lib/cli.mjs";

const [input] = positional();
if (!input) {
  console.error("Uso:  npm run optimize:model -- <modelo.glb|.gltf> [--nombre=x] [--simplificar=0.5]");
  process.exit(1);
}

const source = path.resolve(root, input);
if (!existsSync(source)) {
  console.error(`No existe ${input}`);
  process.exit(1);
}

const flagName = readFlag("nombre");
const slug = (typeof flagName === "string" ? flagName : path.parse(source).name)
  .toLowerCase()
  .normalize("NFD")
  .replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");
const component = slug
  .split("-")
  .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
  .join("");

const modelsDir = path.join(root, "public", "models");
const componentsDir = path.join(root, "src", "scenes", "models");
mkdirSync(modelsDir, { recursive: true });
mkdirSync(componentsDir, { recursive: true });

const packed = path.join(modelsDir, `${slug}.glb`);
const componentFile = path.join(componentsDir, `${component}.tsx`);

// 1. Compress. -cc = meshopt compression, -kn/-km keep node and material names
//    so the generated component stays readable.
const packArgs = ["gltfpack", "-i", source, "-o", packed, "-cc", "-kn", "-km"];
const simplify = readFlag("simplificar");
if (typeof simplify === "string") packArgs.push("-si", simplify);
run("npx", packArgs);

// 2. Component.
// --precision 8: gltfpack stores vertices as integers and un-scales them with a
// tiny node scale; gltfjsx's default rounding would turn that scale into 0.
run("npx", [
  "gltfjsx",
  packed,
  "--types",
  "--keepnames",
  "--precision",
  "8",
  "--output",
  componentFile,
]);

// 3. gltfjsx hard-codes a "/file.glb" URL. Videos load assets through
//    Remotion's staticFile(), so turn the URL into a prop.
const webUrl = `/models/${slug}.glb`;
let code = readFileSync(componentFile, "utf8");
// gltfjsx still writes pre-React-19 types: bring them up to date.
if (!/type GLTFAction\b/.test(code)) {
  code = code.replace(/^\s*animations: GLTFAction\[\]\s*\n/m, "");
}
code = code
  .replace("import { GLTF } from 'three-stdlib'", "import type { GLTF } from 'three-stdlib'")
  .replace(/(?<!React\.)JSX\.IntrinsicElements/g, "React.JSX.IntrinsicElements")
  .replace(/\) as GLTFResult/g, ") as unknown as GLTFResult")
  .replace(/useGLTF\.preload\([^)]*\)\s*;?\s*/g, "")
  .replace(/useGLTF\((['"`])[^'"`]+\1\)/g, "useGLTF(url)")
  .replace(
    /export function Model\(props(: [^)]+)?\)/,
    (_, type) =>
      `export function ${component}({ url = "${webUrl}", ...props }${
        type ? `${type} & { url?: string }` : ""
      })`,
  );
writeFileSync(
  componentFile,
  `"use client";\n\n// Web: <${component} />   ·   Remotion: <${component} url={staticFile("models/${slug}.glb")} />\n${code}`,
  "utf8",
);

const kb = (file) => `${(statSync(file).size / 1024).toFixed(0)} kB`;
console.log(`\nModelo:      public/models/${slug}.glb  (${kb(source)} → ${kb(packed)})`);
console.log(`Componente:  src/scenes/models/${component}.tsx`);
console.log("Apunta el origen y la licencia del modelo en public/models/README.md");
