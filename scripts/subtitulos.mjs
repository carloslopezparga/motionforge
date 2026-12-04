#!/usr/bin/env node
/**
 * Captions and timing. Listens to public/audio/<guion>.wav with Whisper and
 * writes public/audio/<guion>.json: when every word is spoken, plus the time
 * of each [[marca]] of the script. The video reads that file.
 *
 *   npm run subtitulos -- demo
 *   npm run subtitulos -- demo --modelo=medium   (more accurate, 1.5 GB)
 *
 * The first run downloads whisper.cpp and the model into ./whisper.cpp
 * (ignored by git). Needs ffmpeg in the PATH.
 *
 * Whisper only supplies the TIMES. The words shown on screen are the ones you
 * wrote in the script, so names and spelling are always right.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  downloadWhisperModel,
  installWhisperCpp,
  toCaptions,
  transcribe,
} from "@remotion/install-whisper-cpp";
import { positional, readFlag, root } from "./lib/cli.mjs";
import { readGuion } from "./lib/guion.mjs";

const WHISPER_VERSION = "1.5.5";
const whisperPath = path.join(root, "whisper.cpp");

const [name] = positional();
if (!name) {
  console.error("Uso:  npm run subtitulos -- <guion>   (por ejemplo: npm run subtitulos -- demo)");
  process.exit(1);
}

const audio = path.join(root, "public", "audio", `${name}.wav`);
if (!existsSync(audio)) {
  console.error(`No existe public/audio/${name}.wav. Créalo con:  npm run voz -- ${name}`);
  process.exit(1);
}

const model = typeof readFlag("modelo") === "string" ? readFlag("modelo") : "small";
const narrador = typeof readFlag("narrador") === "string" ? readFlag("narrador") : null;

const ffmpeg = (args) => {
  const result = spawnSync("ffmpeg", args, { stdio: ["ignore", "ignore", "pipe"] });
  if (result.status !== 0) {
    console.error(result.stderr?.toString() || "ffmpeg no está instalado o falló.");
    process.exit(1);
  }
};

// 1. Tools --------------------------------------------------------------------
console.log("Preparando Whisper (la primera vez descarga el programa y el modelo)…");
await installWhisperCpp({ to: whisperPath, version: WHISPER_VERSION, printOutput: false });

// The model is a big download (small = 466 MB): survive a dropped connection.
for (let attempt = 1; ; attempt++) {
  try {
    await downloadWhisperModel({ model, folder: whisperPath, printOutput: false });
    break;
  } catch (error) {
    rmSync(path.join(whisperPath, `ggml-${model}.bin`), { force: true });
    if (attempt >= 4) {
      console.error(`No se pudo descargar el modelo de Whisper: ${error?.cause?.code ?? error}`);
      console.error("Comprueba la conexión y vuelve a lanzar el comando.");
      process.exit(1);
    }
    console.log(`  la descarga se cortó; reintento ${attempt} de 3…`);
  }
}

// 2. Whisper wants 16 kHz mono -------------------------------------------------
const cacheDir = path.join(root, "node_modules", ".cache", "motionforge");
mkdirSync(cacheDir, { recursive: true });
const wav16k = path.join(cacheDir, `${name}-16k.wav`);
ffmpeg(["-y", "-i", audio, "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", wav16k]);

const probe = spawnSync(
  "ffprobe",
  ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio],
  { encoding: "utf8" },
);
const duracionMs = Math.round(Number.parseFloat(probe.stdout) * 1000);

// 3. Listen ---------------------------------------------------------------------
console.log(`Midiendo las palabras de ${name}.wav…`);
const whisperCppOutput = await transcribe({
  inputPath: wav16k,
  whisperPath,
  whisperCppVersion: WHISPER_VERSION,
  model,
  tokenLevelTimestamps: true,
  splitOnWord: true,
  language: "es",
  printOutput: false,
});
const { captions: heardTokens } = toCaptions({ whisperCppOutput });

// Whisper splits some words into pieces: a piece without a leading space
// belongs to the previous word.
const heard = [];
for (const token of heardTokens) {
  if (!token.text.trim()) continue;
  const previous = heard[heard.length - 1];
  if (previous && !token.text.startsWith(" ")) {
    previous.text += token.text;
    previous.endMs = token.endMs;
  } else {
    heard.push({ text: token.text.trim(), startMs: token.startMs, endMs: token.endMs });
  }
}

// 4. Put the script's words on Whisper's clock ---------------------------------
const normalise = (word) =>
  word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");

/** Classic sequence alignment: returns, for each script word, the heard word it matches (or -1). */
const align = (script, spoken) => {
  const a = script.map(normalise);
  const b = spoken.map((item) => normalise(item.text));
  const cost = (i, j) => {
    if (a[i] === b[j]) return 0;
    // Same start or one inside the other: probably the same word, misheard.
    if (a[i] && b[j] && (a[i].startsWith(b[j]) || b[j].startsWith(a[i]))) return 0.4;
    if (a[i].slice(0, 3) === b[j].slice(0, 3) && a[i].length > 3) return 0.6;
    return 1.2;
  };
  const rows = a.length + 1;
  const cols = b.length + 1;
  const table = Array.from({ length: rows }, () => new Float32Array(cols));
  for (let i = 1; i < rows; i++) table[i][0] = i;
  for (let j = 1; j < cols; j++) table[0][j] = j;
  for (let i = 1; i < rows; i++) {
    for (let j = 1; j < cols; j++) {
      table[i][j] = Math.min(
        table[i - 1][j - 1] + cost(i - 1, j - 1),
        table[i - 1][j] + 1,
        table[i][j - 1] + 1,
      );
    }
  }
  const match = new Array(a.length).fill(-1);
  let i = a.length;
  let j = b.length;
  while (i > 0 && j > 0) {
    const here = table[i][j];
    if (Math.abs(here - (table[i - 1][j - 1] + cost(i - 1, j - 1))) < 1e-4) {
      match[i - 1] = j - 1;
      i--;
      j--;
    } else if (Math.abs(here - (table[i - 1][j] + 1)) < 1e-4) {
      i--;
    } else {
      j--;
    }
  }
  return match;
};

// Pauses ------------------------------------------------------------------------
// Whisper's word clock drifts by a few tenths of a second around pauses: it
// stretches the word before a pause across the silence, or starts the next one
// inside it. The pauses themselves can be measured exactly, so each one is
// pinned to the word boundary it belongs to: the word before ends where the
// silence starts and the word after starts where it ends.
const MIN_WORD_MS = 80;
const MIN_PAUSE_MS = 200;
const PAUSE_BELOW_PEAK_DB = 34;
const SNAP_TOLERANCE_MS = 400;
const SENTENCE_END = /[.!?…]["»”)]*$/;
const CLAUSE_END = /[,;:]["»”)]*$/;

const analyse = (filter) =>
  spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", audio, "-af", filter, "-f", "null", "-"], {
    encoding: "utf8",
  }).stderr ?? "";

const detectPauses = () => {
  const peak = Number.parseFloat(/max_volume: (-?[\d.]+) dB/.exec(analyse("volumedetect"))?.[1]);
  const floor = Math.round((Number.isFinite(peak) ? peak : 0) - PAUSE_BELOW_PEAK_DB);
  const log = analyse(`silencedetect=noise=${floor}dB:d=${MIN_PAUSE_MS / 1000}`);
  const pauses = [];
  let open = null;
  for (const line of log.split(/\r?\n/)) {
    const start = /silence_start: (-?[\d.]+)/.exec(line);
    const end = /silence_end: (-?[\d.]+)/.exec(line);
    if (start) open = Math.max(0, Math.round(Number.parseFloat(start[1]) * 1000));
    if (end && open !== null) {
      pauses.push({ startMs: open, endMs: Math.round(Number.parseFloat(end[1]) * 1000) });
      open = null;
    }
  }
  if (open !== null) pauses.push({ startMs: open, endMs: duracionMs });
  return pauses;
};

/** Moves word edges onto the measured pauses. Returns how many pauses found their boundary. */
const snapToPauses = (words, pauses) => {
  let pinned = 0;
  let from = 0; // a boundary is numbered by the word that follows it
  for (const pause of pauses) {
    let best = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    for (let b = from; b <= words.length; b++) {
      const before = b > 0 ? words[b - 1] : null;
      const after = b < words.length ? words[b] : null;
      // Where Whisper thinks this boundary is: a point, or a gap between words.
      const edges = [before ? before.endMs : 0, after ? after.startMs : duracionMs];
      const distance = Math.max(0, pause.startMs - Math.max(...edges), Math.min(...edges) - pause.endMs);
      if (distance > SNAP_TOLERANCE_MS) continue;
      // People pause at punctuation: when two boundaries are about as close,
      // the one after a full stop or a comma wins.
      const text = before ? before.text : "";
      const likely = !before || !after || SENTENCE_END.test(text) ? 300 : CLAUSE_END.test(text) ? 150 : 0;
      if (distance - likely < bestScore) {
        bestScore = distance - likely;
        best = b;
      }
    }
    if (best < 0) continue;

    if (best > 0) {
      // The words before the pause were all spoken before it.
      words[best - 1].endMs = pause.startMs;
      for (let k = best - 1; k >= 0; k--) {
        const limit = (k === best - 1 ? pause.startMs : words[k + 1].startMs) - MIN_WORD_MS;
        if (words[k].startMs <= limit) break;
        words[k].startMs = Math.max(0, limit);
        if (k > 0) words[k - 1].endMs = Math.min(words[k - 1].endMs, words[k].startMs);
      }
    }
    if (best < words.length) words[best].startMs = pause.endMs;
    from = best + 1;
    pinned++;
  }
  return pinned;
};

const guion = readGuion(name);
let words;

if (guion && guion.words.length > 0 && heard.length > 0) {
  const match = align(guion.words, heard);
  words = guion.words.map((text, index) => {
    const hit = match[index] >= 0 ? heard[match[index]] : null;
    return { text, startMs: hit ? hit.startMs : null, endMs: hit ? hit.endMs : null };
  });

  // Words Whisper did not hear: spread them evenly between their neighbours.
  for (let start = 0; start < words.length; start++) {
    if (words[start].startMs !== null) continue;
    let end = start;
    while (end < words.length && words[end].startMs === null) end++;
    const from = start > 0 ? words[start - 1].endMs : 0;
    const to = end < words.length ? words[end].startMs : duracionMs;
    const step = Math.max(0, to - from) / (end - start);
    for (let k = start; k < end; k++) {
      words[k].startMs = Math.round(from + step * (k - start));
      words[k].endMs = Math.round(from + step * (k - start + 1));
    }
    start = end;
  }

  const pauses = detectPauses();
  const pinned = snapToPauses(words, pauses);

  // Keep the clock monotonic, without overlaps, and give every word at least
  // MIN_WORD_MS on screen (Whisper sometimes squeezes short words to nothing).
  for (let k = 0; k < words.length; k++) {
    const word = words[k];
    const previous = k > 0 ? words[k - 1] : null;
    if (previous) {
      word.startMs = Math.max(word.startMs, previous.startMs + MIN_WORD_MS);
      previous.endMs = Math.min(Math.max(previous.endMs, previous.startMs + MIN_WORD_MS), word.startMs);
    }
    word.endMs = Math.max(word.endMs, word.startMs + MIN_WORD_MS);
  }

  const matched = match.filter((index) => index >= 0).length;
  console.log(`Palabras del guion encontradas en el audio: ${matched} de ${guion.words.length}`);
  console.log(`Pausas de la voz ajustadas a su palabra: ${pinned} de ${pauses.length}`);
} else {
  console.log("Sin guion: uso el texto tal como lo ha entendido Whisper.");
  words = heard;
}

const captions = words.map((word, index) => ({
  // The leading space is how @remotion/captions tells words apart.
  text: index === 0 ? word.text : ` ${word.text}`,
  startMs: word.startMs,
  endMs: word.endMs,
  timestampMs: Math.round((word.startMs + word.endMs) / 2),
  confidence: null,
}));

const cues = {};
if (guion) {
  for (const [cue, index] of Object.entries(guion.cues)) {
    cues[cue] = index < words.length ? words[index].startMs : duracionMs;
  }
}

const track = {
  guion: name,
  narrador: narrador ?? guion?.meta.narrador ?? "",
  audio: `audio/${name}.wav`,
  duracionMs,
  cues,
  captions,
};

const output = path.join(root, "public", "audio", `${name}.json`);
writeFileSync(output, `${JSON.stringify(track, null, 2)}\n`, "utf8");

console.log(`\nSubtítulos listos: public/audio/${name}.json`);
console.log(`  duración ${(duracionMs / 1000).toFixed(2)} s · ${captions.length} palabras`);
for (const [cue, ms] of Object.entries(cues)) {
  console.log(`  [[${cue}]] → ${(ms / 1000).toFixed(2)} s`);
}
