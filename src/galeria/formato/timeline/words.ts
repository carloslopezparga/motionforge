import type { Lang } from "../../../i18n/lang";
import type { Group, Move, Track, Value } from "./read";

/** How the timeline is told in each language. No React here: `tests/` checks it. */

export const GROUPS: Group[] = ["camara", "escena", "luz", "optica", "texto"];

const FORMAT: Record<Lang, Intl.NumberFormat> = {
  es: new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 }),
};

export const seconds = (lang: Lang, value: number): string => FORMAT[lang].format(value);

export const WORDS = {
  es: {
    titulo: "La timeline por dentro",
    movimientos: (n: number) => `${n} movimientos`,
    entrada: (duration: string) =>
      ` en ${duration} s y un solo reloj: esta es la timeline de GSAP que mueve el vídeo, leída del propio reproductor. Arrastra el tiempo, arrastra un golpe y todo lo que cuelga de él, o pulsa una pista para ver qué hace.`,
    antes: "Aquí sale la timeline de GSAP que mueve el vídeo en cuanto carga el 3D.",
    parar: "Parar",
    seguir: "Seguir",
    momento: "Momento del vídeo",
    golpes: "Golpes",
    golpe: (name: string) => `Golpe «${name}»`,
    golpesTexto:
      "Los golpes son las marcas del guion. Con voz, cada uno cae en su palabra; sin ella, donde lo pongas. En el código, un movimiento cuelga de un golpe (titulo+=0.5), no de un segundo: por eso se van juntos.",
    golpesVolver: "Devolverlos a su sitio",
    segundos: (time: string) => `${time} segundos`,
    codigo: "Ver el código de esta timeline",
    grupos: { camara: "Cámara", escena: "Escena", luz: "Luz y sombra", optica: "Óptica", texto: "Texto" },
    planos: (n: number) =>
      `Un solo recorrido que pasa por ${n} planos: los puntos marcan cuándo llega a cada uno.`,
    mas: (n: number) => `Y ${n} más, cada uno con sus números.`,

    aLaVez: (n: number) => `${n} a la vez`,
    cada: (n: number, gap: string) => `${n} veces, cada ${gap} s`,
    hasta: (n: number, end: string) => `${n} veces, la última hasta ${end} s`,

    igual: "siempre igual de rápido",
    parpadea: "parpadea",
    rebota: "rebota",
    vibra: "vibra",
    suave: "arranca y frena suave",
    acelera: "cada vez más rápido",
    frena: "arranca rápido y frena",
    sePasa: ", y se pasa un poco",
    otra: "a su manera",
  },
  en: {
    titulo: "Inside the timeline",
    movimientos: (n: number) => `${n} movements`,
    entrada: (duration: string) =>
      ` in ${duration} s and a single clock: this is the GSAP timeline that moves the video, read from the player itself. Drag the time, drag a beat and everything that hangs from it, or press a track to see what it does.`,
    antes: "The GSAP timeline that moves the video shows up here as soon as the 3D has loaded.",
    parar: "Stop",
    seguir: "Play",
    momento: "Moment of the video",
    golpes: "Beats",
    golpe: (name: string) => `Beat “${name}”`,
    golpesTexto:
      "The beats are the marks of the script. With a voice, each one falls on its word; without it, wherever you put it. In the code, a movement hangs from a beat (titulo+=0.5), not from a second: that is why they go together.",
    golpesVolver: "Put them back",
    segundos: (time: string) => `${time} seconds`,
    codigo: "See the code of this timeline",
    grupos: { camara: "Camera", escena: "Scene", luz: "Light and shadow", optica: "Optics", texto: "Text" },
    planos: (n: number) => `A single path through ${n} shots: the dots mark when it reaches each one.`,
    mas: (n: number) => `And ${n} more, each one with its own numbers.`,

    aLaVez: (n: number) => `${n} at once`,
    cada: (n: number, gap: string) => `${n} times, every ${gap} s`,
    hasta: (n: number, end: string) => `${n} times, the last one until ${end} s`,

    igual: "at a constant speed",
    parpadea: "it flickers",
    rebota: "it bounces",
    vibra: "it wobbles",
    suave: "it starts and stops gently",
    acelera: "faster and faster",
    frena: "it starts fast and slows down",
    sePasa: ", and overshoots a little",
    otra: "in its own way",
  },
} satisfies Record<Lang, unknown>;

/** What an ease does, for whoever does not know its name. */
export const easeInWords = (lang: Lang, ease: string): string => {
  const words = WORDS[lang];
  if (ease === "none" || ease === "linear") return words.igual;
  if (ease.startsWith("rough")) return words.parpadea;
  if (ease.startsWith("bounce")) return words.rebota;
  if (ease.startsWith("elastic")) return words.vibra;
  const back = ease.startsWith("back") ? words.sePasa : "";
  if (ease.includes("inOut")) return `${words.suave}${back}`;
  if (ease.includes(".in")) return `${words.acelera}${back}`;
  if (ease.includes(".out")) return `${words.frena}${back}`;
  return words.otra;
};

const number = (lang: Lang, track: Track, name: string, value: number): string => {
  // three.js turns things in radians; people, in degrees.
  if (/rotation$/i.test(track.name)) return `${seconds(lang, Math.round((value * 180) / Math.PI))}°`;
  if (/percent$/i.test(name)) return `${seconds(lang, value)}${lang === "es" ? " %" : "%"}`;
  return seconds(lang, value);
};

/** `x y z  0,04 → 1`: what goes together is written once. */
export const valuesInWords = (
  lang: Lang,
  track: Track,
  values: Value[],
): { names: string; change: string }[] => {
  const lines: { names: string; change: string }[] = [];
  for (const { name, from, to } of values) {
    const change =
      from === null && to === null
        ? ""
        : [from, to].map((value) => (value === null ? "" : number(lang, track, name, value))).join(" → ").trim();
    const same = lines.find((line) => line.change === change);
    if (same) same.names += ` ${name}`;
    else lines.push({ names: name, change });
  }
  return lines;
};

/** Equal movements of equal things, told once. */
export type Told = Move & { times: number; when: string };

export const tell = (lang: Lang, track: Track): Told[] => {
  const words = WORDS[lang];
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
    const span = `${seconds(lang, first.at)} → ${seconds(lang, first.until)} s`;
    const often =
      last.at - first.at < 0.005
        ? words.aLaVez(moves.length)
        : even
          ? words.cada(moves.length, seconds(lang, gaps[0]))
          : words.hasta(moves.length, seconds(lang, last.until));
    const when = moves.length === 1 ? span : `${span} · ${often}`;
    return { ...first, times: moves.length, when };
  });
};
