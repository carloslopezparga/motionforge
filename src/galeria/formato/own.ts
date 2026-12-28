import type { Colors } from "../../formats";
import type { Beats } from "../../timelines/pace";
import { readFields, writeFields, type Field, type Written } from "./fields";

/** What a visitor has changed of the video on screen. Whatever is missing comes from the template. */
export type Own = {
  titulo?: string;
  subtitulo?: string;
  colores?: Colors;
  /** What is the format's own: the name on the sign, the figures… */
  campos?: Written;
  /** The beats that have been moved, in seconds. */
  golpes?: Beats;
};

/** The room each text has, in the form and in an address. */
export const ROOM = { titulo: 48, subtitulo: 80 } as const;

export const COLORS = ["colorPrincipal", "colorSecundario", "fondo"] as const;

const TEXTS = ["titulo", "subtitulo"] as const;
const COLOR = /^[0-9a-f]{6}$/;

/** Writes it in the query of an address: `?titulo=My+first%0Avideo&rotulo=CARLOS&colores=ff5a1f-2a9d8f-0b0b0b`. */
export const writeOwn = (own: Own, fields: readonly Field[], query: URLSearchParams): void => {
  for (const name of TEXTS) {
    const text = own[name];
    if (text === undefined) query.delete(name);
    else query.set(name, text);
  }
  const { colores } = own;
  if (colores) query.set("colores", COLORS.map((name) => colores[name].slice(1).toLowerCase()).join("-"));
  else query.delete("colores");
  writeFields(fields, own.campos ?? {}, query);
  query.delete("golpe");
  for (const [name, at] of Object.entries(own.golpes ?? {})) query.append("golpe", `${name}-${Number(at.toFixed(2))}`);
};

/**
 * Reads it back. An address can say anything: a text is cut to its room, three
 * colours are three colours or none, and a beat is one of the format's (its
 * timeline keeps them in order).
 */
export const readOwn = (query: URLSearchParams, fields: readonly Field[], beats: Beats): Own => {
  const own: Own = {};
  for (const name of TEXTS) {
    const text = query.get(name);
    if (text !== null) own[name] = text.slice(0, ROOM[name]);
  }
  const colors = query.get("colores")?.toLowerCase().split("-") ?? [];
  if (colors.length === COLORS.length && colors.every((color) => COLOR.test(color))) {
    const [colorPrincipal, colorSecundario, fondo] = colors.map((color) => `#${color}`);
    own.colores = { colorPrincipal, colorSecundario, fondo };
  }
  const campos = readFields(fields, query);
  if (Object.keys(campos).length > 0) own.campos = campos;
  const golpes = query.getAll("golpe").flatMap((text): [string, number][] => {
    const [, name, at] = /^(\w+)-(\d{1,2}(?:\.\d+)?)$/.exec(text) ?? [];
    return name && Object.hasOwn(beats, name) ? [[name, Number(at)]] : [];
  });
  if (golpes.length > 0) own.golpes = Object.fromEntries(golpes);
  return own;
};

/** A title as the name of a file: "Mi vídeo,\nen números" → "mi-video-en-numeros". Empty if nothing is left of it. */
export const fileName = (title: string): string =>
  title
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
