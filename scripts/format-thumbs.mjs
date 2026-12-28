#!/usr/bin/env node
/**
 * Renders what /galeria and the skill show of every format in src/formats:
 *
 *   public/formatos/<id>.jpg        16:9 poster (last frame of the wide video)
 *   public/formatos/<id>-reel.jpg   9:16 poster (last frame of the reel)
 *   public/formatos/<id>-final.webp 9:16 frame of the final video, to lay over the live one
 *                                   (which frame: src/galeria/formato/final.json)
 *   public/formatos/<id>.mp4        16:9 preview that plays on hover
 *   public/formatos/en/…            the same four with the texts in English
 *                                   (/gallery), from the script in guiones/en/
 *
 * Posters are drawn at final quality (2×) and reduced with Lanczos, like the
 * delivered video. The preview is drawn at 1080 px and reduced to 540 px: a
 * light MP4 without grain (grain is what makes a video file heavy).
 *
 * Nothing is rendered below 1080 px: bloom, blur and grain are measured in
 * composition pixels and would not look like the real thing.
 *
 *   npm run formatos:thumbs               every format
 *   npm run formatos:thumbs -- producto   only one
 *   npm run formatos:thumbs -- --sin-video   posters only (much faster)
 *   npm run formatos:thumbs -- --idioma=en   only the English ones (or es)
 *   npm run formatos:thumbs -- --solo-final   only the frame to compare
 *
 * It ends by running scripts/sync-skill.mjs, so the skill gets the new images.
 */
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import {
  MASTER_SCALE,
  bundle,
  bundleDir,
  compositionId,
  ffmpeg,
  formatIds,
  positional,
  readFlag,
  root,
  run,
  writeProps,
} from "./lib/cli.mjs";
import { propsFromGuion, readGuion } from "./lib/guion.mjs";

const LANCZOS = "lanczos+accurate_rnd+full_chroma_int";

const wanted = positional();
const ids = formatIds().filter((id) => wanted.length === 0 || wanted.includes(id));
if (ids.length === 0) {
  console.error(`No hay ningún formato llamado así. Formatos: ${formatIds().join(", ")}`);
  process.exit(1);
}

const only = readFlag("idioma");
const LANGS = ["es", "en"].filter((lang) => typeof only !== "string" || lang === only);

const work = path.join(root, "node_modules", ".cache", "motionforge", "thumbs");
mkdirSync(work, { recursive: true });

/** The texts of the example. In Spanish they are the defaults of the composition. */
const example = (id, lang) => {
  if (lang === "es") return {};
  const name = `en/${id === "revelado" ? "demo" : id}`;
  const guion = readGuion(name);
  if (!guion) throw new Error(`No existe guiones/${name}.md`);
  return propsFromGuion(name, guion).props;
};

const FINAL_FRAME = JSON.parse(readFileSync(path.join(root, "src", "galeria", "formato", "final.json"), "utf8"));

bundle();

for (const [id, lang] of ids.flatMap((id) => LANGS.map((lang) => [id, lang]))) {
  const folder = lang === "es" ? "formatos" : `formatos/${lang}`;
  const outDir = path.join(root, "public", folder);
  mkdirSync(outDir, { recursive: true });

  // An empty `guion` keeps voice and captions out of the thumbnail.
  const texts = { ...example(id, lang), guion: "" };
  const still = writeProps(`thumb-${id}-${lang}`, texts);
  const video = writeProps(`thumb-${id}-${lang}-video`, {
    ...texts,
    ajustes: { post: { grain: 0 } },
  });

  const posters = [
    { composition: compositionId(id, true), file: `${id}.jpg`, size: "1280:720", frame: -1 },
    { composition: compositionId(id), file: `${id}-reel.jpg`, size: "720:1280", frame: -1 },
    { composition: compositionId(id), file: `${id}-final.webp`, size: "1080:1920", frame: FINAL_FRAME[id] },
  ].filter(({ file }) => !readFlag("solo-final") || file.endsWith("-final.webp"));
  for (const { composition, file, size, frame } of posters) {
    const full = path.join(work, `${composition}.png`);
    run("npx", [
      "remotion",
      "still",
      bundleDir,
      composition,
      full,
      `--frame=${frame}`,
      `--scale=${MASTER_SCALE}`,
      "--image-format=png",
      `--props=${still}`,
      "--log=error",
    ]);
    ffmpeg([
      "-y",
      "-i",
      full,
      "-vf",
      `scale=${size}:flags=${LANCZOS}`,
      ...(file.endsWith(".webp") ? ["-quality", "76"] : ["-q:v", "3"]),
      path.join(outDir, file),
    ]);
    console.log(`  public/${folder}/${file}`);
  }

  if (!readFlag("sin-video") && !readFlag("solo-final")) {
    const full = path.join(work, `${id}.mp4`);
    run("npx", [
      "remotion",
      "render",
      bundleDir,
      compositionId(id, true),
      full,
      "--image-format=png",
      "--codec=h264",
      "--crf=10",
      "--muted",
      `--props=${video}`,
      "--log=error",
    ]);
    ffmpeg([
      "-y",
      "-i",
      full,
      "-vf",
      `scale=960:540:flags=${LANCZOS}`,
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "slow",
      "-crf",
      "25",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      path.join(outDir, `${id}.mp4`),
    ]);
    console.log(`  public/${folder}/${id}.mp4`);
  }
}

rmSync(work, { recursive: true, force: true });

// The skill keeps a copy of the posters and a row per format.
run("node", [path.join("scripts", "sync-skill.mjs")]);
