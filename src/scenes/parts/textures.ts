import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  UnsignedByteType,
} from "three";
import { createRandom } from "../../lib/prng";

/**
 * Surfaces made by code: noise that tiles, and the maps a material needs to
 * stop looking like plastic (colour, relief, roughness). Everything is seeded
 * and worked out on the CPU once: the same call gives the same pixels on every
 * machine, and nothing changes from frame to frame.
 *
 * A material with only a flat colour reads as "computer graphics"; the same
 * colour with a little grain in its roughness and a relief that catches the
 * light reads as a thing.
 */

/** A square grid of values in 0–1 that tiles in both directions. */
export type Field = { size: number; data: Float32Array };

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * Value noise with `cells` lumps across the tile. It wraps: the right edge
 * continues on the left one.
 */
export const noise = (size: number, cells: number, seed: number): Field => {
  const random = createRandom(seed);
  const lattice = new Float32Array(cells * cells);
  for (let index = 0; index < lattice.length; index++) lattice[index] = random();

  const data = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * cells;
    const y0 = Math.floor(gy);
    const y1 = (y0 + 1) % cells;
    const fy = smooth(gy - y0);
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells;
      const x0 = Math.floor(gx);
      const x1 = (x0 + 1) % cells;
      const fx = smooth(gx - x0);
      const top = lattice[y0 * cells + x0] * (1 - fx) + lattice[y0 * cells + x1] * fx;
      const bottom = lattice[y1 * cells + x0] * (1 - fx) + lattice[y1 * cells + x1] * fx;
      data[y * size + x] = top * (1 - fy) + bottom * fy;
    }
  }
  return { size, data };
};

/**
 * Several layers of noise, each twice as fine and half as strong as the one
 * before: the look of stone, clouds, stains. Still tiles.
 */
export const cloud = (size: number, cells: number, octaves: number, seed: number): Field => {
  const data = new Float32Array(size * size);
  let weight = 1;
  let total = 0;
  for (let octave = 0; octave < octaves; octave++) {
    const layer = noise(size, Math.min(size, cells * 2 ** octave), seed + octave * 101);
    for (let index = 0; index < data.length; index++) data[index] += layer.data[index] * weight;
    total += weight;
    weight *= 0.5;
  }
  for (let index = 0; index < data.length; index++) data[index] /= total;
  return { size, data };
};

/** A speck per pixel: the finest grain. */
export const specks = (size: number, seed: number): Field => {
  const random = createRandom(seed);
  const data = new Float32Array(size * size);
  for (let index = 0; index < data.length; index++) data[index] = random();
  return { size, data };
};

type Rgb = readonly [number, number, number];

const toTexture = (
  size: number,
  pixel: (index: number, out: Uint8ClampedArray, at: number) => void,
  color: boolean,
): DataTexture => {
  const bytes = new Uint8ClampedArray(size * size * 4);
  for (let index = 0; index < size * size; index++) pixel(index, bytes, index * 4);
  const texture = new DataTexture(bytes, size, size, RGBAFormat, UnsignedByteType);
  texture.colorSpace = color ? SRGBColorSpace : NoColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  // Floors are seen at grazing angles.
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
};

/** A field as a grey map: a mask, a roughness map. `from`–`to` are its black and white. */
export const greyMap = (field: Field, from = 0, to = 1): DataTexture =>
  toTexture(
    field.size,
    (index, out, at) => {
      const value = (from + (to - from) * field.data[index]) * 255;
      out[at] = value;
      out[at + 1] = value;
      out[at + 2] = value;
      out[at + 3] = 255;
    },
    false,
  );

/** A field as a colour map between two colours (0–255 each channel, as painted). */
export const colorMap = (field: Field, dark: Rgb, light: Rgb): DataTexture =>
  toTexture(
    field.size,
    (index, out, at) => {
      const value = field.data[index];
      out[at] = dark[0] + (light[0] - dark[0]) * value;
      out[at + 1] = dark[1] + (light[1] - dark[1]) * value;
      out[at + 2] = dark[2] + (light[2] - dark[2]) * value;
      out[at + 3] = 255;
    },
    true,
  );

/**
 * The relief of a field as a normal map: where it rises, the surface leans.
 * `strength` is how deep the relief looks.
 */
export const normalMap = (field: Field, strength: number): DataTexture => {
  const { size, data } = field;
  return toTexture(
    size,
    (index, out, at) => {
      const x = index % size;
      const y = (index - x) / size;
      const left = data[y * size + ((x + size - 1) % size)];
      const right = data[y * size + ((x + 1) % size)];
      const up = data[((y + size - 1) % size) * size + x];
      const down = data[((y + 1) % size) * size + x];
      const dx = (left - right) * strength;
      const dy = (up - down) * strength;
      const length = Math.hypot(dx, dy, 1);
      out[at] = (dx / length) * 127.5 + 127.5;
      out[at + 1] = (dy / length) * 127.5 + 127.5;
      out[at + 2] = (1 / length) * 127.5 + 127.5;
      out[at + 3] = 255;
    },
    false,
  );
};

const hexToRgb = (hex: string): Rgb => {
  const value = parseInt(hex.replace("#", ""), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const scale = (color: Rgb, by: number): Rgb => [color[0] * by, color[1] * by, color[2] * by];

export type GroundMaps = {
  map: DataTexture;
  normalMap: DataTexture;
  roughnessMap: DataTexture;
  /**
   * White where there is ground, black where water has gathered. Used as the
   * alpha of the ground laid over a mirror: the puddles are holes in it.
   */
  puddles: DataTexture;
};

/**
 * Asphalt after the rain: coarse grain, darker damp patches and puddles.
 *
 * `wet` (0–1) is how much of it is under water. The puddle mask is a separate,
 * much larger pattern (set its own `repeat`), so the puddles do not line up
 * with the grain or repeat every few metres.
 */
export const wetAsphalt = (color: string, wet: number, seed = 5, size = 1024): GroundMaps => {
  const base = hexToRgb(color);
  const stains = cloud(size, 4, 5, seed);
  const grain = cloud(size, 96, 2, seed + 17);
  const pebbles = specks(size, seed + 31);

  const tone = new Float32Array(size * size);
  const relief = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  for (let index = 0; index < tone.length; index++) {
    const damp = stains.data[index];
    const fine = grain.data[index] * 0.6 + pebbles.data[index] * 0.4;
    tone[index] = Math.min(1, Math.max(0, 0.42 + (fine - 0.5) * 0.6 - (damp - 0.5) * 0.5));
    relief[index] = fine;
    // Damp patches shine; dry grain scatters the light.
    rough[index] = Math.min(1, Math.max(0.08, 0.3 + damp * 0.5 + (fine - 0.5) * 0.3 - wet * 0.18));
  }

  const pools = cloud(512, 5, 4, seed + 53);
  const level = 0.62 - wet * 0.22;
  const mask = new Float32Array(pools.data.length);
  for (let index = 0; index < mask.length; index++) {
    // A narrow soft edge: water has a clear outline.
    const t = Math.min(1, Math.max(0, (pools.data[index] - level) / 0.035));
    mask[index] = 1 - smooth(t);
  }

  return {
    map: colorMap({ size, data: tone }, scale(base, 0.45), scale(base, 1.6)),
    normalMap: normalMap({ size, data: relief }, 2.2),
    roughnessMap: greyMap({ size, data: rough }),
    puddles: greyMap({ size: 512, data: mask }),
  };
};

export const disposeMaps = (maps: Record<string, DataTexture>): void => {
  for (const texture of Object.values(maps)) texture.dispose();
};

/**
 * Fine parallel scratches, running along x: the grain of brushed or turned
 * metal. On a lathe shape (u goes round) they become rings.
 */
export const streaks = (size: number, seed: number): Field => {
  const random = createRandom(seed);
  const rows = new Float32Array(size);
  for (let y = 0; y < size; y++) rows[y] = random();
  const wobble = noise(size, 8, seed + 7);
  const data = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    const line = rows[y] * 0.65 + rows[(y + 1) % size] * 0.35;
    for (let x = 0; x < size; x++) {
      data[y * size + x] = line * 0.8 + wobble.data[y * size + x] * 0.2;
    }
  }
  return { size, data };
};

export type MetalMaps = { roughnessMap: DataTexture; normalMap: DataTexture };

/**
 * Brushed metal: the roughness varies from scratch to scratch (it multiplies
 * the material's own) and a faint relief breaks the highlights into lines.
 */
export const brushedMetal = (seed = 3, size = 256): MetalMaps => {
  const field = streaks(size, seed);
  return { roughnessMap: greyMap(field, 0.5, 1), normalMap: normalMap(field, 0.5) };
};

export type GlazeMaps = { roughnessMap: DataTexture; alphaMap: DataTexture };

/**
 * A polished floor laid over a mirror (<MirrorFloor>): smears and patches
 * where it shines more or less, so the reflection is never a perfect copy.
 * `clear` (0–1) is how much of the mirror shows through on average.
 */
export const glaze = (clear: number, seed = 9, size = 512): GlazeMaps => {
  const smears = cloud(size, 3, 4, seed);
  const fine = cloud(size, 48, 2, seed + 23);
  const rough = new Float32Array(size * size);
  const cover = new Float32Array(size * size);
  for (let index = 0; index < rough.length; index++) {
    const patch = smears.data[index];
    rough[index] = Math.min(1, Math.max(0.05, 0.25 + patch * 0.5 + (fine.data[index] - 0.5) * 0.2));
    cover[index] = Math.min(1, Math.max(0, 1 - clear + (patch - 0.5) * 0.5));
  }
  return { roughnessMap: greyMap({ size, data: rough }), alphaMap: greyMap({ size, data: cover }) };
};
