import type { Group, Move, Track, Value } from "./read";

/** How the timeline is told in Spanish. No React here: `tests/` checks it. */

export const GROUPS: [Group, string][] = [
  ["camara", "Cámara"],
  ["escena", "Escena"],
  ["luz", "Luz y sombra"],
  ["optica", "Óptica"],
  ["texto", "Texto"],
];

const FORMAT = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });

export const seconds = (value: number): string => FORMAT.format(value);

/** What an ease does, for whoever does not know its name. */
export const easeInWords = (ease: string): string => {
  if (ease === "none" || ease === "linear") return "siempre igual de rápido";
  if (ease.startsWith("rough")) return "parpadea";
  if (ease.startsWith("bounce")) return "rebota";
  if (ease.startsWith("elastic")) return "vibra";
  const back = ease.startsWith("back") ? ", y se pasa un poco" : "";
  if (ease.includes("inOut")) return `arranca y frena suave${back}`;
  if (ease.includes(".in")) return `cada vez más rápido${back}`;
  if (ease.includes(".out")) return `arranca rápido y frena${back}`;
  return "a su manera";
};

const number = (track: Track, name: string, value: number): string => {
  // three.js turns things in radians; people, in degrees.
  if (/rotation$/i.test(track.name)) return `${FORMAT.format(Math.round((value * 180) / Math.PI))}°`;
  if (/percent$/i.test(name)) return `${FORMAT.format(value)} %`;
  return FORMAT.format(value);
};

/** `x y z  0,04 → 1`: what goes together is written once. */
export const valuesInWords = (track: Track, values: Value[]): { names: string; change: string }[] => {
  const lines: { names: string; change: string }[] = [];
  for (const { name, from, to } of values) {
    const change =
      from === null && to === null
        ? ""
        : [from, to].map((value) => (value === null ? "" : number(track, name, value))).join(" → ").trim();
    const same = lines.find((line) => line.change === change);
    if (same) same.names += ` ${name}`;
    else lines.push({ names: name, change });
  }
  return lines;
};

/** Equal movements of equal things, told once. */
export type Told = Move & { times: number; when: string };

export const tell = (track: Track): Told[] => {
  const groups = new Map<string, Move[]>();
  for (const move of track.moves) {
    const key = JSON.stringify([(move.until - move.at).toFixed(2), move.ease, move.values]);
    groups.set(key, [...(groups.get(key) ?? []), move]);
  }
  return [...groups.values()].map((moves) => {
    const [first] = moves;
    const last = moves[moves.length - 1];
    const gaps = moves.slice(1).map((move, i) => move.at - moves[i].at);
    const even = gaps.length > 0 && Math.max(...gaps) - Math.min(...gaps) < 0.02;
    const span = `${seconds(first.at)} → ${seconds(first.until)} s`;
    const times = `${span} · ${moves.length}`;
    const when =
      moves.length === 1
        ? span
        : last.at - first.at < 0.005
          ? `${times} a la vez`
          : even
            ? `${times} veces, cada ${seconds(gaps[0])} s`
            : `${times} veces, la última hasta ${seconds(last.until)} s`;
    return { ...first, times: moves.length, when };
  });
};
