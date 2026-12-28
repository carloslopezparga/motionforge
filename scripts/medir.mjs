#!/usr/bin/env node
/**
 * Measures a video in NUMBERS: a reference whose method is worth learning, or
 * one of ours to check against it.
 *
 *   npm run medir -- references/anuncio.mp4
 *   npm run medir -- out/datos-instagram.mp4 --comparar=references/anuncio.mp4
 *
 * Writes to out/medir/<name>/ (never inside the repository's tracked files):
 *   hoja.png        contact sheet to LOOK at: a frame every half second with
 *                   its time, a mark on the cuts and a bar with how much moves
 *   planos/         one frame of each shot
 *   medidas.json    rhythm (cuts, movement, pauses, peaks), light (brightness,
 *                   contrast, clipping, where the light and the detail are)
 *                   and colour (saturation, temperature, palette)
 *
 * --nombre=<text> names the folder (default: the file's name).
 *
 * With --comparar=<video | folder | medidas.json> it also prints both sets of
 * numbers side by side, marks what is more than 25 % away from the reference
 * and saves comparacion.png (the two contact sheets, one over the other).
 *
 * What to take from a reference is its METHOD (how often it cuts, how long
 * things stay still, how bright and how saturated it is, where the detail
 * sits), never its brands, texts or exact colours.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { positional, readFlag, root } from "./lib/cli.mjs";
import { createCanvas, probeVideo, readFrames, readPixels, writePng } from "./lib/pixels.mjs";

const [source] = positional();
const against = readFlag("comparar");
if (!source) {
  console.error("Uso: npm run medir -- <vídeo> [--comparar=<vídeo de referencia>]");
  process.exit(1);
}

// --- Thresholds (luma differences are on a 0–255 scale) ---------------------------
/** A frame "moves" when the average pixel changes more than this. */
const MOVES = 0.9;
/** A cell of the 8×8 grid changes when its average does more than this… */
const CELL_MOVES = 1.5;
/** …and when most cells do, it is the camera that moves, not one object. */
const CAMERA_SHARE = 0.55;
const GRID = 8;
/** Stretches without movement shorter than this are not a pause. */
const PAUSE = 0.5;
/** Tolerance of the comparison. */
const TOLERANCE = 0.25;

const round = (value, digits = 1) => Number(value.toFixed(digits));
const median = (values) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
const hex = (rgb) => `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const rgbOf = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));

/** Folder name of a video: its file name, with its folder's in front when it lives outside the project. */
const nameOf = (file) => {
  const full = path.resolve(root, file);
  const base = path.basename(full).replace(/\.[^.]+$/, "");
  const outside = path.relative(root, full).startsWith("..");
  return (outside ? `${path.basename(path.dirname(full))}-${base}` : base).replace(/[^\w.-]+/g, "-");
};
const named = readFlag("nombre");
const folderOf = (file) =>
  path.join(root, "out", "medir", file === source && typeof named === "string" ? named : nameOf(file));
const fitted = (info, long) => {
  const scale = long / Math.max(info.width, info.height);
  const even = (value) => Math.max(2, Math.round((value * scale) / 2) * 2);
  return { width: even(info.width), height: even(info.height) };
};

/** The dominant colours of a set of pixels: k-means seeded far apart, no chance involved. */
const dominant = (pixels, count) => {
  const total = pixels.length / 3;
  const at = (index) => [pixels[index * 3], pixels[index * 3 + 1], pixels[index * 3 + 2]];
  const gap = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

  const mean = [0, 0, 0];
  for (let i = 0; i < total; i++) for (let c = 0; c < 3; c++) mean[c] += pixels[i * 3 + c] / total;
  const centres = [mean];
  const nearest = new Float64Array(total).fill(Infinity);
  while (centres.length < count) {
    const last = centres[centres.length - 1];
    let far = 0;
    for (let i = 0; i < total; i++) {
      nearest[i] = Math.min(nearest[i], gap(at(i), last));
      if (nearest[i] > nearest[far]) far = i;
    }
    centres.push(at(far));
  }

  const owner = new Uint8Array(total);
  for (let pass = 0; pass < 14; pass++) {
    const sums = centres.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < total; i++) {
      const pixel = at(i);
      let best = 0;
      for (let c = 1; c < centres.length; c++) {
        if (gap(pixel, centres[c]) < gap(pixel, centres[best])) best = c;
      }
      owner[i] = best;
      const sum = sums[best];
      sum[0] += pixel[0];
      sum[1] += pixel[1];
      sum[2] += pixel[2];
      sum[3]++;
    }
    sums.forEach((sum, c) => {
      if (sum[3]) centres[c] = [sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]];
    });
  }
  const shares = centres.map(() => 0);
  for (let i = 0; i < total; i++) shares[owner[i]]++;
  return centres
    .map((centre, c) => ({ color: hex(centre), pct: round((100 * shares[c]) / total) }))
    .filter((entry) => entry.pct > 0)
    .sort((a, b) => b.pct - a.pct);
};

/** Measures one video and writes its folder. Returns the numbers. */
const measure = (file) => {
  const info = probeVideo(file);
  const rate = info.duration <= 120 ? 10 : 5;
  const { width, height } = fitted(info, 192);
  const frames = readFrames(file, { fps: rate, width, height });
  if (frames.count < 3) throw new Error(`${file} es demasiado corto para medirlo.`);
  const pixels = width * height;

  // --- Luma of every frame ------------------------------------------------------
  const luma = [];
  for (let f = 0; f < frames.count; f++) {
    const { data } = frames.frame(f);
    const grey = new Float32Array(pixels);
    for (let i = 0; i < pixels; i++) {
      grey[i] = 0.299 * data[i * 3] + 0.587 * data[i * 3 + 1] + 0.114 * data[i * 3 + 2];
    }
    luma.push(grey);
  }

  // --- What changes between one frame and the next ------------------------------
  const pairs = frames.count - 1;
  const change = new Float32Array(pairs); // average change of the whole picture
  const spread = new Float32Array(pairs); // share of the picture that changes
  const jump = new Float32Array(pairs); // how different the two histograms are
  const cellW = Math.floor(width / GRID);
  const cellH = Math.floor(height / GRID);
  const histogram = (grey) => {
    const bins = new Float32Array(16);
    for (let i = 0; i < pixels; i++) bins[Math.min(15, grey[i] >> 4)] += 1 / pixels;
    return bins;
  };
  const histograms = luma.map(histogram);
  for (let p = 0; p < pairs; p++) {
    const a = luma[p];
    const b = luma[p + 1];
    const cells = new Float32Array(GRID * GRID);
    let sum = 0;
    for (let y = 0; y < height; y++) {
      const row = Math.min(GRID - 1, Math.floor(y / cellH));
      for (let x = 0; x < width; x++) {
        const d = Math.abs(a[y * width + x] - b[y * width + x]);
        sum += d;
        cells[row * GRID + Math.min(GRID - 1, Math.floor(x / cellW))] += d;
      }
    }
    change[p] = sum / pixels;
    const cellPixels = pixels / (GRID * GRID);
    spread[p] = cells.filter((cell) => cell / cellPixels > CELL_MOVES).length / cells.length;
    for (let bin = 0; bin < 16; bin++) jump[p] += Math.abs(histograms[p][bin] - histograms[p + 1][bin]);
  }

  // --- Cuts: the whole picture is another one from one frame to the next ---------
  const half = Math.max(1, Math.round(rate / 2));
  const cuts = [];
  for (let p = 0; p < pairs; p++) {
    const around = [];
    for (let q = Math.max(0, p - half); q <= Math.min(pairs - 1, p + half); q++) {
      if (q !== p) around.push(change[q]);
    }
    const spike = change[p] > 12 && change[p] > 3 * median(around);
    const far = cuts.length === 0 || p - cuts[cuts.length - 1] > rate * 0.3;
    if (spike && jump[p] > 0.45 && far) cuts.push(p);
  }
  const isCut = new Uint8Array(pairs);
  for (const cut of cuts) isCut[cut] = 1;
  const cutTimes = cuts.map((cut) => round((cut + 1) / rate, 2));

  // --- Movement, pauses and peaks ----------------------------------------------
  let moving = 0;
  let camera = 0;
  let energy = 0;
  let firstMove = null;
  const pauses = [];
  let quietFrom = null;
  for (let p = 0; p <= pairs; p++) {
    const moves = p === pairs || isCut[p] === 1 || change[p] > MOVES;
    if (p < pairs && !isCut[p]) {
      energy += change[p];
      if (change[p] > MOVES) {
        moving++;
        firstMove ??= p / rate;
      }
      if (spread[p] > CAMERA_SHARE) camera++;
    }
    if (!moves && quietFrom === null) quietFrom = p;
    if (moves && quietFrom !== null) {
      const lasts = (p - quietFrom) / rate;
      if (lasts >= PAUSE) pauses.push({ desde_s: round(quietFrom / rate, 2), dura_s: round(lasts, 2) });
      quietFrom = null;
    }
  }
  const counted = Math.max(1, pairs - cuts.length);
  const quiet = pauses.reduce((sum, pause) => sum + pause.dura_s, 0);

  const smooth = new Float32Array(pairs);
  for (let p = 0; p < pairs; p++) {
    let sum = 0;
    let n = 0;
    for (let q = Math.max(0, p - half); q <= Math.min(pairs - 1, p + half); q++) {
      sum += isCut[q] ? 0 : change[q];
      n++;
    }
    smooth[p] = sum / n;
  }
  const peaks = [];
  for (const p of [...smooth.keys()].sort((a, b) => smooth[b] - smooth[a])) {
    if (peaks.length === 3 || smooth[p] <= MOVES) break;
    if (peaks.every((peak) => Math.abs(peak - p) > rate * 1.5)) peaks.push(p);
  }

  // --- Light and colour ---------------------------------------------------------
  let brightness = 0;
  let contrast = 0;
  let clipped = 0;
  let crushed = 0;
  let saturation = 0;
  let warmth = 0;
  const thirdLight = [0, 0, 0];
  const thirdDetail = [0, 0, 0];
  const sample = [];
  const sampleEvery = Math.max(1, Math.round(rate / 2));
  for (let f = 0; f < frames.count; f++) {
    const { data } = frames.frame(f);
    const grey = luma[f];
    let sum = 0;
    let squares = 0;
    for (let y = 0; y < height; y++) {
      const third = Math.min(2, Math.floor((y * 3) / height));
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const value = grey[i];
        sum += value;
        squares += value * value;
        if (value >= 250) clipped++;
        if (value <= 5) crushed++;
        const r = data[i * 3];
        const g = data[i * 3 + 1];
        const b = data[i * 3 + 2];
        const top = Math.max(r, g, b);
        saturation += top > 0 ? (top - Math.min(r, g, b)) / top : 0;
        warmth += r - b;
        thirdLight[third] += value;
        // Detail: how much a pixel differs from its right and lower neighbours.
        if (x + 1 < width && y + 1 < height) {
          thirdDetail[third] += Math.abs(value - grey[i + 1]) + Math.abs(value - grey[i + width]);
        }
        if (f % sampleEvery === 0 && x % 4 === 0 && y % 4 === 0) sample.push(r, g, b);
      }
    }
    const mean = sum / pixels;
    brightness += mean;
    contrast += Math.sqrt(Math.max(0, squares / pixels - mean * mean));
  }
  const all = frames.count * pixels;
  const perThird = all / 3;
  const temperature = round((100 * warmth) / all / 255);
  const stride = Math.max(1, Math.floor(sample.length / 3 / 9000));
  const thinned = [];
  for (let i = 0; i < sample.length / 3; i += stride) thinned.push(sample[i * 3], sample[i * 3 + 1], sample[i * 3 + 2]);

  const shots = cuts.length + 1;
  const measures = {
    // Only the name: a reference's own path says nothing about the picture.
    video: path.basename(folderOf(file)),
    duracion_s: round(info.duration, 2),
    tamano: `${info.width}x${info.height}`,
    fps: info.fps,
    planos: shots,
    cortes_s: cutTimes,
    cortes_por_segundo: round(cuts.length / info.duration, 3),
    duracion_media_plano_s: round(info.duration / shots, 2),
    movimiento_pct: round((100 * moving) / counted),
    camara_en_movimiento_pct: round((100 * camera) / counted),
    intensidad_movimiento: round(energy / counted, 2),
    primer_movimiento_s: firstMove === null ? null : round(firstMove, 2),
    pausas: pauses,
    quieto_pct: round((100 * quiet) / info.duration),
    pausa_mas_larga_s: round(Math.max(0, ...pauses.map((pause) => pause.dura_s)), 2),
    picos_de_movimiento_s: peaks.map((peak) => round(peak / rate, 1)).sort((a, b) => a - b),
    brillo_pct: round((100 * brightness) / frames.count / 255),
    contraste_pct: round((100 * contrast) / frames.count / 255),
    quemado_pct: round((100 * clipped) / all, 2),
    negro_pct: round((100 * crushed) / all, 2),
    saturacion_pct: round((100 * saturation) / all),
    temperatura: temperature,
    tono: temperature > 3 ? "cálido" : temperature < -3 ? "frío" : "neutro",
    brillo_por_tercios_pct: thirdLight.map((sum) => round((100 * sum) / perThird / 255)),
    detalle_por_tercios: thirdDetail.map((sum) => round(sum / perThird, 2)),
    paleta: dominant(thinned, 6),
  };

  // --- Files ----------------------------------------------------------------------
  const folder = folderOf(file);
  mkdirSync(folder, { recursive: true });
  writeFileSync(path.join(folder, "medidas.json"), `${JSON.stringify(measures, null, 2)}\n`);

  // Contact sheet: a frame every half second (48 at most).
  const thumb = fitted(info, 256);
  const stills = readFrames(file, { fps: 2, width: thumb.width, height: thumb.height });
  let picks = [...Array(stills.count).keys()];
  if (picks.length > 48) picks = [...Array(48).keys()].map((k) => picks[Math.floor((k * picks.length) / 48)]);
  const tall = info.height > info.width;
  const columns = Math.min(picks.length, tall ? 10 : 6);
  const rows = Math.ceil(picks.length / columns);
  const GAP = 8;
  const CAPTION = 30;
  const HEAD = 34;
  const sheet = createCanvas(
    GAP + columns * (thumb.width + GAP),
    HEAD + rows * (thumb.height + CAPTION + GAP) + GAP,
    [24, 24, 28],
  );
  sheet.text(
    `${nameOf(file)}  ${measures.duracion_s} S  ${measures.tamano}  ${shots} ${shots === 1 ? "PLANO" : "PLANOS"}`,
    GAP,
    10,
    { size: 2, color: [235, 235, 235] },
  );
  const top = Math.max(...smooth, MOVES * 2);
  picks.forEach((pick, k) => {
    const x = GAP + (k % columns) * (thumb.width + GAP);
    const y = HEAD + Math.floor(k / columns) * (thumb.height + CAPTION + GAP);
    const seconds = pick / 2;
    sheet.paste(stills.frame(pick), { x, y });
    const pair = Math.min(pairs - 1, Math.round(seconds * rate));
    const cutHere = cutTimes.some((time) => time > seconds - 0.25 && time <= seconds + 0.25);
    if (cutHere) sheet.fill(x, y, thumb.width, 5, [255, 96, 64]);
    // How much moves at that moment: blue = the camera, green = something in the picture.
    const colour = spread[pair] > CAMERA_SHARE ? [90, 170, 255] : smooth[pair] > MOVES ? [120, 220, 140] : [96, 96, 104];
    sheet.fill(x, y + thumb.height + 3, thumb.width, 4, [52, 52, 58]);
    sheet.fill(x, y + thumb.height + 3, Math.round((thumb.width * Math.min(top, smooth[pair])) / top), 4, colour);
    sheet.text(`${seconds.toFixed(1)} S${cutHere ? "  CORTE" : ""}`, x + 2, y + thumb.height + 12, {
      size: 2,
      color: cutHere ? [255, 150, 120] : [220, 220, 220],
    });
  });
  writePng(path.join(folder, "hoja.png"), sheet);

  // One frame of each shot, a moment after it starts.
  const shotsDir = path.join(folder, "planos");
  rmSync(shotsDir, { recursive: true, force: true });
  if (info.fps > 0) {
    const big = fitted(info, 960);
    [0, ...cutTimes].forEach((start, index) => {
      const time = Math.min(info.duration - 0.1, start + 0.3);
      const image = readPixels(`${file}@${Math.max(0, Math.round(time * info.fps))}`, big);
      const label = `plano-${String(index + 1).padStart(2, "0")}-${time.toFixed(1)}s.png`;
      writePng(path.join(shotsDir, label), image);
    });
  }

  return { measures, folder, sheet };
};

const describe = ({ measures, folder }) => {
  const m = measures;
  const pauses = m.pausas.length
    ? m.pausas.map((pause) => `${pause.desde_s} s (${pause.dura_s} s)`).join(" · ")
    : "ninguna";
  console.log(`
${m.video} → ${path.relative(root, folder)}
  ${m.duracion_s} s · ${m.tamano} · ${m.fps} fps
  Planos      ${m.planos} (${m.cortes_por_segundo} cortes/s, ${m.duracion_media_plano_s} s de media)
  Movimiento  ${m.movimiento_pct} % del tiempo · cámara ${m.camara_en_movimiento_pct} % · empieza a ${m.primer_movimiento_s ?? "–"} s
  Pausas      ${pauses}  (${m.quieto_pct} % quieto)
  Picos       ${m.picos_de_movimiento_s.map((time) => `${time} s`).join(" · ") || "–"}
  Luz         brillo ${m.brillo_pct} % · contraste ${m.contraste_pct} % · quemado ${m.quemado_pct} % · negro ${m.negro_pct} %
  Color       saturación ${m.saturacion_pct} % · tono ${m.tono} (${m.temperatura})
  Tercios     brillo ${m.brillo_por_tercios_pct.join(" / ")} · detalle ${m.detalle_por_tercios.join(" / ")}  (arriba / centro / abajo)
  Paleta      ${m.paleta.map((entry) => `${entry.color} ${entry.pct} %`).join(" · ")}`);
};

/** Measures already taken, or nothing if that file is not there. */
const readMeasures = (file) => {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
    throw error;
  }
};

/** A folder of measures, its JSON, or a video that is measured now. */
const loadReference = (value) => {
  const target = path.resolve(root, value);
  const json = target.endsWith(".json") ? target : path.join(target, "medidas.json");
  const measures = readMeasures(json);
  if (measures) {
    const folder = path.dirname(json);
    return { measures, folder, sheetFile: path.join(folder, "hoja.png") };
  }
  if (json === target || !existsSync(target)) throw new Error(`No existe ${value}`);
  const measured = measure(value);
  describe(measured);
  return { ...measured, sheetFile: path.join(measured.folder, "hoja.png") };
};

/** [label, key or getter, the smallest reference value the 25 % is taken of] */
const ROWS = [
  ["Cortes por segundo", "cortes_por_segundo", 0.1],
  ["Duración media de plano (s)", "duracion_media_plano_s", 1],
  ["Movimiento (% del tiempo)", "movimiento_pct", 20],
  ["Cámara en movimiento (%)", "camara_en_movimiento_pct", 20],
  ["Intensidad del movimiento", "intensidad_movimiento", 1],
  ["Primer movimiento (s)", (m) => m.primer_movimiento_s ?? m.duracion_s, 1],
  ["Quieto (% del tiempo)", "quieto_pct", 20],
  ["Pausa más larga (s)", "pausa_mas_larga_s", 1],
  ["Brillo (%)", "brillo_pct", 12],
  ["Contraste (%)", "contraste_pct", 6],
  ["Quemado (%)", "quemado_pct", 4],
  ["Negro puro (%)", "negro_pct", 8],
  ["Saturación (%)", "saturacion_pct", 12],
  ["Temperatura (cálido > 0)", "temperatura", 12],
  ["Brillo del tercio inferior (%)", (m) => m.brillo_por_tercios_pct[2], 12],
  ["Detalle del tercio inferior", (m) => m.detalle_por_tercios[2], 2],
];

try {
  const own = measure(source);
  describe(own);
  console.log(`\nAbre ${path.relative(root, path.join(own.folder, "hoja.png"))} y mírala.`);

  if (typeof against === "string") {
    const reference = loadReference(against);
    const rows = ROWS.map(([label, key, floor]) => {
      const read = typeof key === "function" ? key : (m) => m[key];
      const mine = read(own.measures);
      const theirs = read(reference.measures);
      const away = Math.abs(mine - theirs) / Math.max(Math.abs(theirs), floor);
      return { medida: label, este: mine, referencia: theirs, desviacion_pct: round(100 * away, 0), revisar: away > TOLERANCE };
    });

    console.log(`\n${"Medida".padEnd(32)}${"Este".padStart(9)}${"Referencia".padStart(12)}${"Desvío".padStart(9)}`);
    for (const row of rows) {
      console.log(
        `${row.medida.padEnd(32)}${String(row.este).padStart(9)}${String(row.referencia).padStart(12)}${`${row.desviacion_pct} %`.padStart(9)}${row.revisar ? "  ← revisar" : ""}`,
      );
    }
    console.log(`${"Paleta (este)".padEnd(32)} ${own.measures.paleta.map((entry) => entry.color).join(" ")}`);
    console.log(`${"Paleta (referencia)".padEnd(32)} ${reference.measures.paleta.map((entry) => entry.color).join(" ")}`);
    const off = rows.filter((row) => row.revisar);
    console.log(
      off.length
        ? `\n${off.length} medidas a más de un ${TOLERANCE * 100} % de la referencia. Corrige las que sean del método (ritmo, luz, densidad), no las que sean de su marca.`
        : `\nTodo dentro del ${TOLERANCE * 100} % de la referencia.`,
    );
    writeFileSync(
      path.join(own.folder, "comparacion.json"),
      `${JSON.stringify({ este: own.measures.video, referencia: reference.measures.video, medidas: rows }, null, 2)}\n`,
    );

    // The two sheets, one over the other: the reference first. Under each, its palette.
    if (existsSync(reference.sheetFile)) {
      const theirs = readPixels(reference.sheetFile);
      const mine = own.sheet;
      const SWATCH = 26;
      const width = Math.max(theirs.width, mine.width);
      const both = createCanvas(width, theirs.height + mine.height + 2 * SWATCH + 12, [24, 24, 28]);
      const strip = (palette, y) => {
        let x = 0;
        for (const entry of palette) {
          const w = Math.round((width * entry.pct) / 100);
          both.fill(x, y, w, SWATCH, rgbOf(entry.color));
          x += w;
        }
      };
      both.paste(theirs, { x: 0, y: 0 });
      strip(reference.measures.paleta, theirs.height);
      both.paste({ ...mine, channels: 3 }, { x: 0, y: theirs.height + SWATCH + 12 });
      strip(own.measures.paleta, theirs.height + SWATCH + 12 + mine.height);
      const file = path.join(own.folder, "comparacion.png");
      writePng(file, both);
      console.log(`Las dos hojas juntas (arriba la referencia): ${path.relative(root, file)}`);
    }
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
