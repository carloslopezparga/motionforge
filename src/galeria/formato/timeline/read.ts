import { startOnOwnClock } from "../../../lib/gsapTime";

/**
 * Reads a GSAP timeline as an editor would draw it: one track for each thing
 * that moves, with its movements in seconds. The names are the ones the code
 * uses (`rings.tilt.scale`), found by looking for each target in the refs that
 * the video leaves in the timeline's `data`.
 */

export type Group = "camara" | "escena" | "luz" | "optica" | "texto";

/** A property from one number to another; `null` where GSAP keeps no plain number. */
export type Value = { name: string; from: number | null; to: number | null };

export type Move = {
  at: number;
  until: number;
  /** Which one, when the track stands for several equal things: 0, 1, 2… */
  item: number;
  ease: string;
  values: Value[];
};

export type Track = {
  /** Its name in the code, without the numbers of a list: `rings.tilt.scale`. */
  name: string;
  group: Group;
  /** How many equal things move here: three rings, eight words. */
  items: number;
  moves: Move[];
  /** Camera only: the seconds at which it reaches each of its shots. */
  stops?: number[];
};

export type Sheet = {
  duration: number;
  /** The [[marks]] of the script, in order. */
  marks: { name: string; at: number }[];
  tracks: Track[];
  /** Movements in all. */
  moves: number;
  /** The shape of every ease in use: its value at 33 equal steps. */
  curves: Record<string, number[]>;
};

/** What a tween's settings hold that is not a property it moves. */
const SETTINGS = new Set(
  (
    "autoRevert callbackScope data defaults delay duration ease force3D id immediateRender inherit isStart " +
    "keyframes lazy modifiers onComplete onInterrupt onRepeat onReverseComplete onStart onUpdate overwrite parent " +
    "paused repeat repeatDelay runBackwards snap stagger startAt svgOrigin transformOrigin yoyo yoyoEase"
  ).split(" "),
);

/** GSAP's own list of the numbers a tween moves (it has no public way to read them). */
type PropTween = { t: unknown; p: unknown; s: unknown; c: unknown; _next?: PropTween | null };
type Inside = {
  _pt?: PropTween | null;
  _from?: boolean;
  _ease?: (progress: number) => number;
  timeline?: gsap.core.Timeline;
};

/** A tween with `stagger` is a small timeline of its own, with a tween for each target. */
const leaves = (timeline: gsap.core.Timeline): gsap.core.Tween[] =>
  (timeline.getChildren(true, true, false) as gsap.core.Tween[]).flatMap((tween) => {
    const own = (tween as unknown as Inside).timeline;
    return own ? leaves(own) : [tween];
  });

const isObject = (value: unknown): value is object =>
  (typeof value === "object" || typeof value === "function") && value !== null;

const isElement = (value: object): value is Element =>
  "nodeType" in value && (value as Node).nodeType === 1;

/** Never worth walking into: they lead to the whole three.js scene or to its data. */
const DEAD_ENDS =
  /^(_.*|parent|children|geometry|scene|renderer|domElement|userData|matrix.*|modelViewMatrix|normalMatrix|up|image|source|mipmaps|passes|programs)$/;

/**
 * The way from the refs to each target: `rings[1].tilt.scale`. Nearest first,
 * so every target gets its shortest name.
 */
const findNames = (refs: unknown, targets: Set<object>): Map<object, string> => {
  const names = new Map<object, string>();
  if (!isObject(refs)) return names;
  const queue: { value: object; path: string; depth: number }[] = [{ value: refs, path: "", depth: 0 }];
  const seen = new Set<object>([refs]);
  for (let i = 0; i < queue.length && i < 20000 && names.size < targets.size; i++) {
    const { value, path, depth } = queue[i];
    if (targets.has(value)) names.set(value, path);
    if (depth > 5 || isElement(value)) continue;
    const list = Array.isArray(value);
    for (const key of Object.keys(value)) {
      if (!list && DEAD_ENDS.test(key)) continue;
      const next = (value as Record<string, unknown>)[key];
      if (!isObject(next) || seen.has(next)) continue;
      seen.add(next);
      queue.push({
        value: next,
        path: list ? `${path}[${key}]` : path ? `${path}.${key}` : key,
        depth: depth + 1,
      });
    }
  }
  return names;
};

/** What an element is called in the scene's DOM layer (`data-mf="word"`). */
const elementName = (element: Element): string =>
  element.closest("[data-mf]")?.getAttribute("data-mf") ?? element.tagName.toLowerCase();

const GROUPS: [RegExp, Group][] = [
  [/^camera/i, "camara"],
  [/^counter/, "texto"],
  [/^(bloom|dof|grain|fringe|grade)\b/i, "optica"],
  [/light|lamp|sun|glow|halo|tube|shadow|intensity|level/i, "luz"],
];

const groupOf = (name: string, values: Value[]): Group => {
  const words = [name, ...values.map((value) => value.name)].join(" ");
  return GROUPS.find(([pattern]) => pattern.test(words))?.[1] ?? "escena";
};

/** Where CSS leaves an element that nobody has moved: where a `from()` ends. */
const AT_REST: Record<string, number> = {
  autoAlpha: 1,
  opacity: 1,
  scale: 1,
  scaleX: 1,
  scaleY: 1,
  x: 0,
  y: 0,
  xPercent: 0,
  yPercent: 0,
  rotation: 0,
  strokeDashoffset: 0,
};

const numberIn = (vars: unknown, name: string): number | null => {
  const value = isObject(vars) ? (vars as Record<string, unknown>)[name] : null;
  return typeof value === "number" ? value : null;
};

const round = (value: number) => Math.round(value * 1000) / 1000;

const valuesOf = (tween: gsap.core.Tween, target: object): Value[] => {
  const inside = tween as unknown as Inside;
  const { vars } = tween;
  return Object.keys(vars)
    .filter((name) => !SETTINGS.has(name))
    .map((name) => {
      for (let one = inside._pt; one; one = one._next) {
        if (one.t !== target || one.p !== name) continue;
        if (typeof one.s !== "number" || typeof one.c !== "number") break;
        const [start, end] = [round(one.s), round(one.s + one.c)];
        // A `from()` is kept backwards: it starts at what it adds.
        return inside._from ? { name, from: end, to: start } : { name, from: start, to: end };
      }
      // An element: GSAP writes its CSS, so only what the timeline asks for is known.
      return inside._from
        ? { name, from: numberIn(vars, name), to: AT_REST[name] ?? null }
        : { name, from: numberIn(vars.startAt, name), to: numberIn(vars, name) };
    });
};

/** A handle made by the timeline itself (see cameraMove in timelines/shared.ts) says who it is. */
type Handle = { name?: unknown; stops?: readonly number[] };

const handleName = (target: object): string | undefined => {
  const { name } = target as Handle;
  return typeof name === "string" && name ? name : undefined;
};

/** `rough({ strength: 2, … })` is a flicker: its first word says enough. */
const easeName = (ease: unknown): string =>
  typeof ease === "string" ? ease.replace(/\(\{.*$/, "") : ease ? "a medida" : "power1.out";

/** `video` is how long the video is: some timelines go on for a moment after its last frame. */
export const readTimeline = (timeline: gsap.core.Timeline, video = Infinity): Sheet => {
  const tweens = leaves(timeline);
  const refs = timeline.data as { three?: unknown } | undefined;
  const targets = new Set<object>();
  for (const tween of tweens) {
    for (const target of tween.targets<object>()) if (!isElement(target)) targets.add(target);
  }
  const names = findNames(refs?.three, targets);

  const duration = Math.min(video, timeline.duration());
  const curves: Sheet["curves"] = {};
  const tracks = new Map<string, Track & { seen: Map<object, number> }>();
  let moves = 0;
  for (const tween of tweens) {
    const length = tween.totalDuration() / (tween.timeScale() || 1);
    // `set()` puts things in place; it does not move them.
    if (!(length > 0)) continue;
    const at = startOnOwnClock(tween, timeline);
    if (at >= duration) continue;
    const ease = easeName(tween.vars.ease);
    const curve = (tween as unknown as Inside)._ease;
    if (curve && !curves[ease]) {
      curves[ease] = Array.from({ length: 33 }, (_, step) => round(curve(step / 32)));
    }
    for (const target of tween.targets<object>()) {
      const values = valuesOf(tween, target);
      // From a number to the same one (the bottom layer of a pile, say) is no movement.
      if (values.every((value) => value.from !== null && value.from === value.to)) continue;
      const text = isElement(target);
      const name = text
        ? elementName(target)
        : (names.get(target)?.replace(/\[\d+\]/g, "") ??
          handleName(target) ??
          values.map((value) => value.name).join(" "));
      const id = `${text}:${name}`;
      let track = tracks.get(id);
      if (!track) {
        track = {
          name,
          group: text ? "texto" : groupOf(name, values),
          items: 0,
          moves: [],
          stops: (target as Handle).stops?.map(round),
          seen: new Map(),
        };
        tracks.set(id, track);
      }
      let item = track.seen.get(target);
      if (item === undefined) {
        item = track.items++;
        track.seen.set(target, item);
      }
      track.moves.push({
        at: round(at),
        until: round(Math.min(duration, at + length)),
        item,
        ease,
        values,
      });
      moves++;
    }
  }

  return {
    duration,
    marks: Object.entries(timeline.labels as Record<string, number>)
      .map(([name, at]) => ({ name, at: round(at) }))
      .sort((a, b) => a.at - b.at),
    tracks: [...tracks.values()].map(({ name, group, items, moves: list, stops }) => ({
      name,
      group,
      items,
      stops,
      moves: list.sort((a, b) => a.at - b.at || a.item - b.item),
    })),
    moves,
    curves,
  };
};
