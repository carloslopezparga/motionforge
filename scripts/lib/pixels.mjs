/**
 * Reads and writes raw pixels through ffmpeg, so the scripts that look at
 * pictures (nitidez, colores) need no image library.
 *
 * A source is an image file, or a video followed by `@<frame>`:
 *   out/stills/Revelado-f0150.png
 *   out/demo-instagram.mp4@150
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import path from "node:path";
import { hasSystemFfmpeg, root } from "./cli.mjs";

/** The reduction the delivery file gets. Keep in step with scripts/reel.mjs. */
export const LANCZOS = "lanczos+accurate_rnd+full_chroma_int";

let binary;
const ffmpegBinary = () => {
  if (binary) return binary;
  if (hasSystemFfmpeg()) return (binary = "ffmpeg");
  const scope = path.join(root, "node_modules", "@remotion");
  for (const dir of readdirSync(scope).filter((name) => name.startsWith("compositor-"))) {
    for (const name of ["ffmpeg.exe", "ffmpeg"]) {
      const file = path.join(scope, dir, name);
      if (existsSync(file)) return (binary = file);
    }
  }
  throw new Error("No hay ffmpeg: ni en el sistema ni en node_modules/@remotion.");
};

const call = (args, input) =>
  spawnSync(ffmpegBinary(), ["-hide_banner", ...args], {
    cwd: root,
    input,
    maxBuffer: 1 << 30,
    windowsHide: true,
  });

const parseSource = (source) => {
  const match = source.match(/^(.*)@(\d+)$/);
  const file = path.resolve(root, match ? match[1] : source);
  if (!existsSync(file)) throw new Error(`No existe ${source}`);
  return { file, frame: match ? Number(match[2]) : null };
};

/** Width and height of an image or video. */
export const probe = (source) => {
  const { file } = parseSource(source);
  const text = call(["-i", file]).stderr.toString();
  const size = text.match(/Stream #.*Video:.*?[ ,](\d{2,5})x(\d{2,5})/);
  if (!size) throw new Error(`No se pudo leer el tamaño de ${source}`);
  return { width: Number(size[1]), height: Number(size[2]) };
};

/** Size, length (seconds) and frame rate of a video. */
export const probeVideo = (source) => {
  const { file } = parseSource(source);
  const text = call(["-i", file]).stderr.toString();
  const size = text.match(/Stream #.*Video:.*?[ ,](\d{2,5})x(\d{2,5})/);
  const length = text.match(/Duration:\s*(\d+):(\d+):([\d.]+)/);
  const rate = text.match(/([\d.]+)\s*fps/);
  if (!size || !length) throw new Error(`No se pudo leer el vídeo ${source}`);
  return {
    width: Number(size[1]),
    height: Number(size[2]),
    duration: Number(length[1]) * 3600 + Number(length[2]) * 60 + Number(length[3]),
    fps: rate ? Number(rate[1]) : 0,
  };
};

/**
 * A whole video as RGB frames: `fps` pictures per second, each resized to
 * `width` × `height` by averaging (what a measurement wants).
 * @returns {{ count: number, width: number, height: number, frame: (index: number) => { width: number, height: number, channels: number, data: Buffer } }}
 */
export const readFrames = (source, { fps, width, height }) => {
  const { file } = parseSource(source);
  const result = call([
    "-loglevel",
    "error",
    "-i",
    file,
    "-an",
    "-vf",
    `fps=${fps},scale=${width}:${height}:flags=area`,
    "-f",
    "rawvideo",
    "-pix_fmt",
    "rgb24",
    "-",
  ]);
  const size = width * height * 3;
  const count = Math.floor(result.stdout.length / size);
  if (result.status !== 0 || count === 0) {
    throw new Error(`ffmpeg no pudo leer ${source}: ${result.stderr.toString().trim()}`);
  }
  return {
    count,
    width,
    height,
    data: result.stdout,
    frame: (index) => ({
      width,
      height,
      channels: 3,
      data: result.stdout.subarray(index * size, (index + 1) * size),
    }),
  };
};

/**
 * Pixels of a source as RGB (or grey), optionally resized first.
 * @returns {{ width: number, height: number, channels: number, data: Buffer }}
 */
export const readPixels = (source, { width, height, flags = LANCZOS, gray = false } = {}) => {
  const { file, frame } = parseSource(source);
  const own = probe(source);
  const w = width ?? own.width;
  const h = height ?? own.height;
  const filters = [
    ...(frame === null ? [] : [`select=eq(n\\,${frame})`]),
    ...(w === own.width && h === own.height ? [] : [`scale=${w}:${h}:flags=${flags}`]),
  ];
  const result = call([
    "-loglevel",
    "error",
    "-i",
    file,
    ...(filters.length ? ["-vf", filters.join(",")] : []),
    "-frames:v",
    "1",
    "-f",
    "rawvideo",
    "-pix_fmt",
    gray ? "gray" : "rgb24",
    "-",
  ]);
  const channels = gray ? 1 : 3;
  if (result.status !== 0 || result.stdout.length !== w * h * channels) {
    throw new Error(`ffmpeg no pudo leer ${source}: ${result.stderr.toString().trim()}`);
  }
  return { width: w, height: h, channels, data: result.stdout };
};

/** Saves RGB pixels as a PNG. */
export const writePng = (file, { width, height, data }) => {
  mkdirSync(path.dirname(file), { recursive: true });
  const result = call(
    [
      "-loglevel",
      "error",
      "-y",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-s",
      `${width}x${height}`,
      "-i",
      "-",
      "-frames:v",
      "1",
      file,
    ],
    data,
  );
  if (result.status !== 0) {
    throw new Error(`ffmpeg no pudo escribir ${file}: ${result.stderr.toString().trim()}`);
  }
};

/** A blank RGB canvas and the few drawing operations the scripts need. */
export const createCanvas = (width, height, [r, g, b] = [0, 0, 0]) => {
  const data = Buffer.alloc(width * height * 3);
  for (let i = 0; i < data.length; i += 3) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  const canvas = {
    width,
    height,
    data,
    fill(x0, y0, w, h, [fr, fg, fb]) {
      for (let y = Math.max(0, y0); y < Math.min(height, y0 + h); y++) {
        for (let x = Math.max(0, x0); x < Math.min(width, x0 + w); x++) {
          const i = (y * width + x) * 3;
          data[i] = fr;
          data[i + 1] = fg;
          data[i + 2] = fb;
        }
      }
      return canvas;
    },
    /** Pastes a region of an image, each pixel drawn `zoom` times (no smoothing). */
    paste(image, { sx = 0, sy = 0, sw = image.width, sh = image.height, x = 0, y = 0, zoom = 1 }) {
      for (let j = 0; j < sh * zoom; j++) {
        const py = y + j;
        if (py < 0 || py >= height) continue;
        const iy = Math.min(image.height - 1, sy + Math.floor(j / zoom));
        for (let i = 0; i < sw * zoom; i++) {
          const px = x + i;
          if (px < 0 || px >= width) continue;
          const ix = Math.min(image.width - 1, sx + Math.floor(i / zoom));
          const from = (iy * image.width + ix) * image.channels;
          const to = (py * width + px) * 3;
          data[to] = image.data[from];
          data[to + 1] = image.data[image.channels === 1 ? from : from + 1];
          data[to + 2] = image.data[image.channels === 1 ? from : from + 2];
        }
      }
      return canvas;
    },
    /** Capital letters and digits in a 5×7 dot font. Enough for a caption. */
    text(label, x, y, { size = 3, color = [255, 255, 255] } = {}) {
      let cursor = x;
      for (const char of label.toUpperCase()) {
        const glyph = FONT[char];
        if (glyph) {
          glyph.forEach((row, gy) => {
            for (let gx = 0; gx < 5; gx++) {
              if (row[gx] === "#") canvas.fill(cursor + gx * size, y + gy * size, size, size, color);
            }
          });
        }
        cursor += 6 * size;
      }
      return canvas;
    },
  };
  return canvas;
};

const FONT = Object.fromEntries(
  Object.entries({
    A: ".###.|#...#|#...#|#####|#...#|#...#|#...#",
    B: "####.|#...#|#...#|####.|#...#|#...#|####.",
    C: ".###.|#...#|#....|#....|#....|#...#|.###.",
    D: "####.|#...#|#...#|#...#|#...#|#...#|####.",
    E: "#####|#....|#....|####.|#....|#....|#####",
    F: "#####|#....|#....|####.|#....|#....|#....",
    G: ".###.|#...#|#....|#.###|#...#|#...#|.###.",
    H: "#...#|#...#|#...#|#####|#...#|#...#|#...#",
    I: ".###.|..#..|..#..|..#..|..#..|..#..|.###.",
    J: "..###|...#.|...#.|...#.|...#.|#..#.|.##..",
    K: "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
    L: "#....|#....|#....|#....|#....|#....|#####",
    M: "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#",
    N: "#...#|##..#|#.#.#|#..##|#...#|#...#|#...#",
    O: ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
    P: "####.|#...#|#...#|####.|#....|#....|#....",
    Q: ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
    R: "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
    S: ".####|#....|#....|.###.|....#|....#|####.",
    T: "#####|..#..|..#..|..#..|..#..|..#..|..#..",
    U: "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
    V: "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
    W: "#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#",
    X: "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
    Y: "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
    Z: "#####|....#|...#.|..#..|.#...|#....|#####",
    0: ".###.|#...#|#..##|#.#.#|##..#|#...#|.###.",
    1: "..#..|.##..|..#..|..#..|..#..|..#..|.###.",
    2: ".###.|#...#|....#|...#.|..#..|.#...|#####",
    3: "####.|....#|....#|.###.|....#|....#|####.",
    4: "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.",
    5: "#####|#....|####.|....#|....#|#...#|.###.",
    6: ".###.|#....|#....|####.|#...#|#...#|.###.",
    7: "#####|....#|...#.|..#..|.#...|.#...|.#...",
    8: ".###.|#...#|#...#|.###.|#...#|#...#|.###.",
    9: ".###.|#...#|#...#|.####|....#|....#|.###.",
    "#": ".#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.",
    "%": "##..#|##.#.|...#.|..#..|.#...|.#.##|#..##",
    ".": ".....|.....|.....|.....|.....|.##..|.##..",
    ":": ".....|.##..|.##..|.....|.##..|.##..|.....",
    "-": ".....|.....|.....|#####|.....|.....|.....",
    "/": "....#|....#|...#.|..#..|.#...|#....|#....",
    "=": ".....|.....|#####|.....|#####|.....|.....",
  }).map(([char, rows]) => [char, rows.split("|")]),
);
