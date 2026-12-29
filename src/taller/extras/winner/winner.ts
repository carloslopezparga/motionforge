/**
 * What the winner of CoolEvolve's first run reads and decides at each moment of a day.
 *
 * The program is engine/results/first-run/winner.py in that repository. The readings, the levers and the electricity come
 * from EnergyPlus (engine/scripts/web_days.py): here only the decision is worked out again, to know which line takes it.
 * `tests/winner.test.ts` checks that the levers of the simulation are the ones that come out of here.
 */

/** One reading every ten minutes. */
export const STEPS = 144;

export interface Day {
  /** What it reads, in hundredths: °C outside, dew point, load of the servers and the load that it expects. */
  outdoor: number[];
  dew: number[];
  load: number[];
  coming: number[];
  /** What happens, in tenths: °C of the air sent and of the warmest room, and kW of cooling with it and without it. */
  air: number[];
  room: number[];
  kw: number[];
  alone: number[];
  /** kWh of the day: cooling with it and without it, servers with it and without it. */
  kwh: number[];
}

export interface Year {
  id: "chicago" | "tucson" | "port-angeles" | "granada" | "helsinki";
  /** The load comes in blocks, instead of the same day over and over. */
  bursts: boolean;
  /** % of the cooling electricity that it saves in the whole year. */
  saving: number;
  days: Record<string, Day>;
}

export interface Exam {
  months: number[];
  years: Year[];
}

/** Who decides how cold the air is: the weather, the load of the servers, or the load because it is humid outside. */
export type Rule = "outside" | "load" | "humid";

export interface Moment {
  outdoor: number;
  dew: number;
  load: number;
  coming: number;
  /** Yesterday went like the day before, so it knows what is coming. */
  known: boolean;
  warmest: number;
  /** What it would ask for if it only looked outside. */
  follows: number;
  rule: Rule;
  /** What it asks for, in °C. */
  air: number;
  water: number;
}

export function moment(day: Day, i: number, known: boolean): Moment {
  const outdoor = day.outdoor[i] / 100;
  const dew = day.dew[i] / 100;
  const coming = day.coming[i] / 100;
  const warmest = 27 - 8.8 * coming;
  const follows = Math.max(outdoor + 1.5, 12);
  const humid = dew > 12.5;
  return {
    outdoor,
    dew,
    load: day.load[i] / 100,
    coming,
    known,
    warmest,
    follows,
    rule: humid ? "humid" : follows > warmest ? "load" : "outside",
    air: humid ? warmest : Math.min(follows, warmest),
    water: outdoor < 18 ? 10 : 5,
  };
}

export interface Stretch {
  rule: Rule;
  from: number;
  /** Not included. */
  to: number;
}

/** The day cut where the rule changes. */
export function stretches(day: Day, known: boolean): Stretch[] {
  const out: Stretch[] = [];
  for (let i = 0; i < STEPS; i++) {
    const { rule } = moment(day, i, known);
    const last = out.at(-1);
    if (last?.rule === rule) last.to = i + 1;
    else out.push({ rule, from: i, to: i + 1 });
  }
  return out;
}

/** What the site stops paying that day, as a share of the building's own cooling: servers included. */
export const saved = ({ kwh: [mine, alone, servers, before] }: Day) => (alone + before - mine - servers) / alone;

/** The program, without its comments and cut to fit a phone. `on`: this line has a say now. `value`: what it comes to. */
export const CODE: { text: string; on?: (m: Moment) => boolean; value?: (m: Moment) => number }[] = [
  { text: "DAY = 144" },
  { text: "" },
  { text: "def controller(obs, memory):" },
  { text: '    seen = memory.setdefault("load", [])' },
  { text: '    seen.append(obs["it_load"])' },
  { text: "    coming = 1.0", on: (m) => m.rule !== "outside" && !m.known, value: () => 1 },
  { text: "    if len(seen) > 2 * DAY and max(" },
  { text: "            abs(a - b) for a, b in zip(" },
  { text: "                seen[-DAY:]," },
  { text: "                seen[-2 * DAY:-DAY])) < 0.02:" },
  { text: "        coming = max(seen[-DAY - 1:-DAY + 3])", on: (m) => m.rule !== "outside" && m.known, value: (m) => m.coming },
  { text: "    warmest = 27.0 - 8.8 * coming", on: (m) => m.rule !== "outside", value: (m) => m.warmest },
  { text: '    air = max(obs["outdoor_temp"] + 1.5, 12.0)', on: (m) => m.rule === "outside", value: (m) => m.follows },
  { text: '    if obs["outdoor_dewpoint"] > 12.5:', on: (m) => m.rule === "humid" },
  { text: "        air = warmest", on: (m) => m.rule === "humid", value: (m) => m.warmest },
  { text: "    water = 10.0 if \\" },
  { text: '        obs["outdoor_temp"] < 18.0 else 5.0', value: (m) => m.water },
  { text: '    return {"room": 27.0, "water": water,' },
  { text: '            "air": min(air, warmest)}', on: (m) => m.rule === "load", value: (m) => m.air },
];
