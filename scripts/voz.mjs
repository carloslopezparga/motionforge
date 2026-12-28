#!/usr/bin/env node
/**
 * Voice. Wraps the Modal app in voz/modal_app.py so nobody has to remember
 * Python commands.
 *
 *   npm run voz:setup              install the Modal client (once)
 *   npm run voz:login              connect your Modal account (once; opens the browser)
 *   npm run voz:voces              create the narrators (once; ~3 min the first time)
 *   npm run voz:voces -- epico --forzar     re-create one of them
 *
 *   npm run voz -- demo            guiones/demo.md -> public/audio/demo.wav + demo.json
 *   npm run voz -- demo --narrador=cercano
 *   npm run voz -- demo --prueba   Windows' built-in voice: test without Modal
 *   npm run voz -- demo --sin-subtitulos
 *   npm run voz -- demo --audio=C:\ruta\locucion.mp3
 *                                  a narration made elsewhere (another TTS, a
 *                                  recording): copied in and timed, no Modal
 *   npm run voz -- demo --audio=… --ritmo=0.85
 *                                  the same, played 15% slower at the same pitch
 *
 * Add --cpu to any of them to run without a GPU (slower, but Modal only rents
 * GPUs to accounts with a payment method):  npm run voz:voces -- --cpu
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { flatName, positional, readFlag, root, run } from "./lib/cli.mjs";
import { guionPath, readGuion } from "./lib/guion.mjs";

const windows = process.platform === "win32";
const venv = path.join(root, ".venv");
const python = path.join(venv, windows ? "Scripts" : "bin", windows ? "python.exe" : "python");
const pythonEnv = { ...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8" };
if (readFlag("cpu")) pythonEnv.MF_VOZ_GPU = "cpu";

const [command, ...rest] = positional();

const fail = (message) => {
  console.error(`\n${message}\n`);
  process.exit(1);
};

const modal = (args) => run(python, ["-m", "modal", ...args], { env: pythonEnv });

const requireClient = () => {
  if (!existsSync(python)) {
    fail("Falta el cliente de Modal. Instálalo con:  npm run voz:setup");
  }
};

const requireLogin = () => {
  requireClient();
  const check = spawnSync(python, ["-m", "modal", "token", "info"], {
    cwd: root,
    env: pythonEnv,
    stdio: "ignore",
  });
  if (check.status !== 0) {
    fail(
      [
        "Modal no está conectado todavía.",
        "  1. Ejecuta:  npm run voz:login",
        "  2. Se abre el navegador: inicia sesión en modal.com y, en la pantalla",
        "     «Create token», pulsa «Authorize» (caduca a los 20 minutos).",
        "  3. Vuelve a lanzar este comando.",
        "Para probar sin Modal:  npm run voz -- <guion> --prueba",
      ].join("\n"),
    );
  }
};

if (!command) {
  fail("Uso:  npm run voz -- <guion>   (por ejemplo: npm run voz -- demo)");
}

if (command === "setup") {
  if (!existsSync(python)) run(windows ? "python" : "python3", ["-m", "venv", venv]);
  run(python, ["-m", "pip", "install", "--quiet", "--upgrade", "pip", "modal"]);
  console.log("\nCliente de Modal instalado. Siguiente paso:  npm run voz:login");
  process.exit(0);
}

if (command === "login") {
  requireClient();
  modal(["token", "new"]);
  process.exit(0);
}

if (command === "voces") {
  requireLogin();
  const args = ["run", "voz/modal_app.py::crear_voces"];
  if (rest[0]) args.push("--solo", rest[0]);
  if (readFlag("forzar")) args.push("--forzar");
  modal(args);
  process.exit(0);
}

// --- guion -> wav ------------------------------------------------------------
const name = command;
const guion = readGuion(name);
if (!guion) fail(`No existe ${path.relative(root, guionPath(name))}`);
if (guion.words.length === 0) fail("El guion no tiene texto que leer.");

const flagNarrador = readFlag("narrador");
const narrador = typeof flagNarrador === "string" ? flagNarrador : guion.meta.narrador || "epico";

const cacheDir = path.join(root, "node_modules", ".cache", "motionforge");
mkdirSync(cacheDir, { recursive: true });
const textFile = path.join(cacheDir, `guion-${flatName(name)}.txt`);
writeFileSync(textFile, guion.paragraphs.join("\n\n"), "utf8");

const output = path.join(root, "public", "audio", `${name}.wav`);
mkdirSync(path.dirname(output), { recursive: true });

const flagAudio = readFlag("audio");
if (guion.meta.idioma === "en" && flagAudio === undefined) {
  fail(
    `Los narradores hablan español. Un guion en inglés va con una locución tuya:\n  npm run voz -- ${name} --audio=C:\\ruta\\locucion.mp3`,
  );
}

// --ritmo=0.85 plays an imported narration 15% slower (above 1, faster)
// without changing its pitch: the same take and intonation at another pace.
const flagRitmo = readFlag("ritmo");
let tempo = 1;
if (flagRitmo !== undefined) {
  if (flagAudio === undefined) fail("--ritmo solo se aplica a una locución importada con --audio.");
  tempo = Number.parseFloat(String(flagRitmo).replace(",", "."));
  if (!(tempo >= 0.7 && tempo <= 1.3)) {
    fail("--ritmo va de 0.7 (más lento) a 1.3 (más rápido). Por ejemplo:  --ritmo=0.85");
  }
}

let voice = narrador;
if (flagAudio !== undefined) {
  // A narration made elsewhere: any format ffmpeg reads. It must say the
  // script's text, because the captions still show the words you wrote.
  if (typeof flagAudio !== "string") {
    fail(`Indica el archivo:  npm run voz -- ${name} --audio=C:\\ruta\\locucion.mp3`);
  }
  const source = path.resolve(flagAudio);
  if (!existsSync(source)) fail(`No existe el archivo de audio: ${source}`);
  voice = typeof flagNarrador === "string" ? flagNarrador : "externa";
  run("ffmpeg", [
    "-y",
    "-loglevel",
    "error",
    "-i",
    source,
    ...(tempo === 1 ? [] : ["-af", `atempo=${tempo}`]),
    "-ac",
    "1",
    "-ar",
    "48000",
    "-c:a",
    "pcm_s16le",
    output,
  ]);
} else if (readFlag("prueba")) {
  if (!windows) fail("--prueba usa la voz de Windows; en otros sistemas conecta Modal.");
  voice = "prueba";
  run("powershell", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-File",
    path.join(root, "scripts", "lib", "voz-prueba.ps1"),
    "-Texto",
    textFile,
    "-Salida",
    output,
  ]);
} else {
  requireLogin();
  if (!existsSync(path.join(root, "voz", "voces", narrador, "referencia.wav"))) {
    console.log(`La voz «${narrador}» no existe todavía: la creo primero.`);
    modal(["run", "voz/modal_app.py::crear_voces", "--solo", narrador]);
  }
  modal([
    "run",
    "voz/modal_app.py::narrar",
    "--texto",
    textFile,
    "--narrador",
    narrador,
    "--salida",
    output,
  ]);
}

console.log(`\nVoz lista: public/audio/${name}.wav`);

if (!readFlag("sin-subtitulos")) {
  run("node", [path.join("scripts", "subtitulos.mjs"), name, `--narrador=${voice}`]);
}
