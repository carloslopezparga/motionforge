import type { Colors, Look, LookPatch, Palette } from "./types";

/**
 * Colour helpers. No three.js here on purpose: the gallery page and the
 * captions use them without downloading the 3D code.
 */

type Rgb = [number, number, number];

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Accepts #rgb, #rrggbb, #rrggbbaa and rgb()/rgba(). Returns null if unreadable. */
export const parseColor = (input: string | null | undefined): Rgb | null => {
  if (!input) return null;
  const value = input.trim().toLowerCase();
  const hex = value.match(/^#([0-9a-f]{3,8})$/);
  if (hex) {
    const digits = hex[1];
    if (digits.length === 3 || digits.length === 4) {
      return [0, 1, 2].map((i) => parseInt(digits[i] + digits[i], 16) / 255) as Rgb;
    }
    if (digits.length === 6 || digits.length === 8) {
      return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16) / 255) as Rgb;
    }
    return null;
  }
  const rgb = value.match(/^rgba?\(([^)]+)\)$/);
  if (rgb) {
    const parts = rgb[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3).map(Number);
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      return parts.map((part) => clamp01(part / 255)) as Rgb;
    }
  }
  return null;
};

export const toHex = ([r, g, b]: Rgb): string =>
  `#${[r, g, b]
    .map((channel) =>
      Math.round(clamp01(channel) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

/** Normalises any accepted colour to #rrggbb, or returns the fallback. */
export const normalizeColor = (input: string | null | undefined, fallback: string): string => {
  const rgb = parseColor(input);
  return rgb ? toHex(rgb) : fallback;
};

const linear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);

export const luminance = (color: string): number => {
  const rgb = parseColor(color) ?? [0, 0, 0];
  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2]);
};

/** WCAG contrast ratio, 1 – 21. */
export const contrast = (a: string, b: string): number => {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Mixes two colours in sRGB. `amount` 0 = a, 1 = b. */
export const mix = (a: string, b: string, amount: number): string => {
  const ca = parseColor(a) ?? [0, 0, 0];
  const cb = parseColor(b) ?? [0, 0, 0];
  return toHex([0, 1, 2].map((i) => ca[i] + (cb[i] - ca[i]) * amount) as Rgb);
};

const LIGHT_TEXT = "#f4efe9";
const DARK_TEXT = "#101418";

/**
 * Works out the palette of a video from its three colours. Anything missing
 * or unreadable falls back to the format's default.
 */
export const resolvePalette = (
  colors: Partial<Record<keyof Colors, string | null | undefined>>,
  defaults: Colors,
): Palette => {
  const primary = normalizeColor(colors.colorPrincipal, defaults.colorPrincipal);
  const secondary = normalizeColor(colors.colorSecundario, defaults.colorSecundario);
  const background = normalizeColor(colors.fondo, defaults.fondo);

  const light = contrast(DARK_TEXT, background) > contrast(LIGHT_TEXT, background);
  const text = light ? DARK_TEXT : LIGHT_TEXT;

  // Secondary text: a step towards the background, never below AA (4.5:1).
  let textMuted = text;
  for (const amount of [0.27, 0.18, 0.1]) {
    const candidate = mix(text, background, amount);
    if (contrast(candidate, background) >= 4.5) {
      textMuted = candidate;
      break;
    }
  }

  const highlight =
    [primary, secondary].find((color) => contrast(color, background) >= 3) ?? text;

  return { primary, secondary, background, text, textMuted, highlight, light };
};

/** "@principal" / "@secundario" in a look follow the video's colours. */
export const resolveLookColor = (color: string, palette: Palette): string =>
  color === "@principal" ? palette.primary : color === "@secundario" ? palette.secondary : color;

/** Applies the live tuner's changes (or a video's `ajustes`) over a look. */
export const patchLook = (look: Look, patch: LookPatch | null | undefined): Look => {
  if (!patch) return look;
  const post = patch.post ?? {};
  return {
    lighting: { ...look.lighting, ...patch.lighting },
    post: {
      ...look.post,
      ...("grain" in post && typeof post.grain === "number" ? { grain: post.grain } : null),
      ...("vignette" in post && post.vignette !== undefined ? { vignette: post.vignette } : null),
      ...(post.toneMapping ? { toneMapping: post.toneMapping } : null),
      bloom: { ...look.post.bloom, ...post.bloom },
      dof: { ...look.post.dof, ...post.dof },
      tiltShift:
        post.tiltShift === null
          ? null
          : look.post.tiltShift
            ? { ...look.post.tiltShift, ...post.tiltShift }
            : look.post.tiltShift,
      // The effects a format may or may not have: a patch can tune the ones
      // it has or switch them off (null), never add one the look lacks.
      ao: post.ao === null ? null : look.post.ao ? { ...look.post.ao, ...post.ao } : look.post.ao,
      grade:
        post.grade === null
          ? null
          : look.post.grade
            ? { ...look.post.grade, ...post.grade }
            : look.post.grade,
      motionBlur:
        post.motionBlur === null
          ? null
          : look.post.motionBlur
            ? { ...look.post.motionBlur, ...post.motionBlur }
            : look.post.motionBlur,
      ...(typeof post.aberration === "number" ? { aberration: post.aberration } : null),
    },
    motion: { ...look.motion, ...patch.motion },
    type: { ...look.type, ...patch.type },
  };
};

/**
 * A vignette darkens the corners: on a dark backdrop that reads as depth, on a
 * light one as dirt. Light palettes keep only a hint of it.
 */
export const postFor = (post: Look["post"], palette: Palette): Look["post"] =>
  palette.light && post.vignette
    ? { ...post, vignette: { ...post.vignette, darkness: post.vignette.darkness * 0.4 } }
    : post;

/** White or near-black, whichever reads better on top of `color`. */
export const inkOn = (color: string): string =>
  contrast("#ffffff", color) >= contrast(DARK_TEXT, color) ? "#ffffff" : DARK_TEXT;
