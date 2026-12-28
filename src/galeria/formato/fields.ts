import type { FormatId } from "../../formats";
import { ACABADOS, MEDIDA_MAX, PLANO_MAX } from "../../formats/boceto";
import { CONTADORES, DATOS_MAX, DATOS_MIN, ETIQUETA_MAX, NOTA_MAX, UNIDAD_MAX } from "../../formats/datos";
import { CAPA_NOMBRE_MAX, CAPAS_MAX, CAPAS_MIN, MARCA_MAX } from "../../formats/explotada";
import { ANTETITULO_MAX, DIRECCION_MAX, ROTULO_MAX } from "../../formats/maqueta";
import { PASO_NOMBRE_MAX, PASOS_ANTETITULO_MAX, PASOS_MAX, PASOS_MIN } from "../../formats/pasos";
import type { Beats } from "../../timelines/pace";

/**
 * What a visitor can change of each format besides the title and the colours:
 * the name on the neon sign, the brand on the can, the figures of the towers.
 * Plain data: `FieldsForm.tsx` draws the form, `own.ts` puts it in a link.
 *
 * `at` is the second where it can be seen, given when the beats of the video
 * fall. Without it, the one where the title has settled.
 */
export type Field = { name: string } & (
  | {
      kind: "text";
      room: number;
      /** The scene cannot do without it: while it is empty, it keeps the template's. */
      needed?: true;
      at?: (beats: Beats) => number;
    }
  | { kind: "choice"; options: readonly string[] }
  | { kind: "switch" }
  /** Things with a name, in order. */
  | {
      kind: "names";
      least: number;
      most: number;
      room: number;
      /** Which ones there are is the template's: only their names can change. */
      fixed?: true;
      at: (beats: Beats, index: number, count: number) => number;
    }
  /** Figures, each with a name of its own in another list. */
  | { kind: "figures"; names: string; least: number; most: number; room: number }
);

export const FIELDS: Record<FormatId, readonly Field[]> = {
  revelado: [],
  producto: [
    { name: "nombre", kind: "text", room: 14, needed: true },
    { name: "eslogan", kind: "text", room: 30 },
    { name: "logo", kind: "choice", options: ["gota", "rayo", "hoja", "estrella", "onda", "ninguno"] },
  ],
  datos: [
    { name: "datos", kind: "figures", names: "etiquetas", least: DATOS_MIN, most: DATOS_MAX, room: ETIQUETA_MAX },
    { name: "contador", kind: "choice", options: CONTADORES },
    { name: "unidad", kind: "text", room: UNIDAD_MAX },
    { name: "nota", kind: "text", room: NOTA_MAX, at: ({ destaca }) => destaca + 1.2 },
  ],
  explotada: [
    { name: "marca", kind: "text", room: MARCA_MAX },
    {
      name: "capas",
      kind: "names",
      least: CAPAS_MIN,
      most: CAPAS_MAX,
      room: CAPA_NOMBRE_MAX,
      fixed: true,
      // All of them, open, each with its note.
      at: ({ cierra }) => cierra + 0.3,
    },
  ],
  boceto: [
    { name: "acabado", kind: "choice", options: ACABADOS },
    { name: "alto", kind: "text", room: MEDIDA_MAX, at: ({ levanta }) => levanta - 0.5 },
    { name: "ancho", kind: "text", room: MEDIDA_MAX, at: ({ levanta }) => levanta - 0.5 },
    { name: "plano", kind: "text", room: PLANO_MAX, at: ({ levanta }) => levanta + 0.2 },
  ],
  maqueta: [
    { name: "rotulo", kind: "text", room: ROTULO_MAX, needed: true },
    { name: "antetitulo", kind: "text", room: ANTETITULO_MAX },
    { name: "direccion", kind: "text", room: DIRECCION_MAX, at: ({ rotulo }) => rotulo - 0.7 },
    { name: "lluvia", kind: "switch" },
  ],
  pasos: [
    {
      name: "pasos",
      kind: "names",
      least: PASOS_MIN,
      most: PASOS_MAX,
      room: PASO_NOMBRE_MAX,
      // The camera stops at each step in turn, and its note leaves as it moves on (src/timelines/pasos.ts).
      at: ({ pasos, meta }, index, count) => pasos + ((index + 1) * (meta - pasos)) / count - 0.07,
    },
    { name: "antetitulo", kind: "text", room: PASOS_ANTETITULO_MAX },
  ],
};

/** What somebody has put in them, as they wrote it. */
export type Written = Record<string, string | boolean | string[]>;

/** Larger than this it is not a figure to read on a tower. */
const HIGHEST = 999_999_999_999;

/** Reads a figure however it is written: 12800, 12.800, 12,800, 1.234,5 or 3.5. What is not one counts as zero. */
export const figure = (text: string): number => {
  const clean = text.replace(/\s/g, "");
  // The last dot or comma marks the decimals unless three digits follow it: then it marks the thousands.
  const [, whole, decimals = ""] = /^(.*?)(?:[.,](\d{1,2}|\d{4,}))?$/.exec(clean) ?? [];
  const value = Number(`${whole?.replace(/[.,]/g, "")}.${decimals || 0}`);
  return Number.isFinite(value) ? Math.min(HIGHEST, Math.max(0, value)) : 0;
};

const list = (value: unknown): string[] => (Array.isArray(value) ? value.map((one) => String(one ?? "")) : []);

type Named = { nombre: string; detalle?: string };

/** What the form starts from: the values of the template, as somebody would write them. */
export const asWritten = (field: Field, content: Record<string, unknown>): Written => {
  const value = content[field.name];
  switch (field.kind) {
    case "text":
    case "choice":
      return { [field.name]: String(value ?? "") };
    case "switch":
      return { [field.name]: value === true };
    case "names":
      return { [field.name]: ((value ?? []) as Named[]).map(({ nombre }) => nombre) };
    case "figures": {
      const figures = list(value);
      const names = list(content[field.names]);
      return { [field.name]: figures, [field.names]: figures.map((_, index) => names[index] ?? "") };
    }
  }
};

/** What was written, as the props the video takes. What is not there comes from the template. */
export const asProps = (
  fields: readonly Field[],
  written: Written,
  content: Record<string, unknown>,
): Record<string, unknown> => {
  const props: Record<string, unknown> = {};
  for (const field of fields) {
    const value = written[field.name];
    if (value === undefined) continue;
    if (field.kind === "text") {
      if (!field.needed || String(value).trim()) props[field.name] = String(value);
    } else if (field.kind === "choice" || field.kind === "switch") {
      props[field.name] = value;
    } else if (field.kind === "names") {
      const before = (content[field.name] ?? []) as Named[];
      const names = list(value).map((name) => name.trim());
      const renamed = (one: Named | undefined, nombre: string): Named => {
        if (one?.nombre === nombre) return one;
        const other = { ...one, nombre };
        // The small line under a name speaks of that name: with another one, it goes.
        delete other.detalle;
        return other;
      };
      if (field.fixed) props[field.name] = before.map((one, index) => (names[index] ? renamed(one, names[index]) : one));
      else {
        const some = names.filter(Boolean);
        if (some.length >= field.least) props[field.name] = some.map((nombre, index) => renamed(before[index], nombre));
      }
    } else {
      const figures = list(value).map(figure);
      props[field.name] = figures;
      props[field.names] = list(written[field.names]);
      // What the template says about its figures goes with them, and the one
      // that lights up is the highest: its last one is, yours may not be.
      if (written.nota === undefined) props.nota = "";
      if (written.contador === undefined && content.contador === "ultimo" && figures.at(-1)! < Math.max(...figures))
        props.contador = "mayor";
    }
  }
  return props;
};

/** Writes them in the query of an address, a list as the same name several times. */
export const writeFields = (fields: readonly Field[], written: Written, query: URLSearchParams): void => {
  for (const field of fields) {
    for (const name of field.kind === "figures" ? [field.name, field.names] : [field.name]) {
      const value = written[name];
      query.delete(name);
      if (Array.isArray(value)) value.forEach((one) => query.append(name, one));
      else if (value !== undefined) query.set(name, typeof value === "boolean" ? (value ? "1" : "0") : value);
    }
  }
};

/** Reads them back, and only what each one can be: an address can say anything. */
export const readFields = (fields: readonly Field[], query: URLSearchParams): Written => {
  const written: Written = {};
  for (const field of fields) {
    const all = query.getAll(field.name);
    if (all.length === 0) continue;
    if (field.kind === "text") written[field.name] = all[0].slice(0, field.room);
    else if (field.kind === "switch") written[field.name] = all[0] === "1";
    else if (field.kind === "choice") {
      if (field.options.includes(all[0])) written[field.name] = all[0];
    } else if (all.length >= field.least) {
      const some = all.slice(0, field.most);
      if (field.kind === "names") written[field.name] = some.map((name) => name.slice(0, field.room));
      else {
        const names = query.getAll(field.names);
        written[field.name] = some.map((text) => String(figure(text)));
        written[field.names] = some.map((_, index) => (names[index] ?? "").slice(0, field.room));
      }
    }
  }
  return written;
};
