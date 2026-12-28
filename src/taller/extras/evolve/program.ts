import type { Controller, Orders, Readings } from "./hall";

/**
 * The programs that evolve: up to four rules, read from top to bottom, and what to do otherwise.
 * They are data, so that they can be changed at random, and they print as the Python of the project.
 */

export type Reading = keyof Readings;
export type Check = { on: Reading; below: boolean; value: number };
export type Rule = { check: Check; orders: Orders };
export type Program = { rules: Rule[]; otherwise: Orders };

/** A limit on complexity: what comes out has to be read by a person. */
export const MOST_RULES = 4;

const RANGE: Record<Reading, { low: number; high: number; step: number; digits: number }> = {
  t_out: { low: 6, high: 36, step: 0.5, digits: 1 },
  load: { low: 0.4, high: 0.98, step: 0.01, digits: 2 },
  t_in: { low: 20, high: 30, step: 0.1, digits: 1 },
};
const SETPOINT = { low: 18, high: 35, step: 0.1, digits: 1 };
const FAN = { low: 0.2, high: 1, step: 0.01, digits: 2 };

type Range = typeof SETPOINT;
type Random = () => number;

/** The rule of thumb everything is compared with: always the same temperature. */
export const FIXED: Program = { rules: [], otherwise: { setpoint: 24, fan: 0.6 } };

const obeys = ({ on, below, value }: Check, now: Readings) => (below ? now[on] < value : now[on] > value);

export const compile =
  ({ rules, otherwise }: Program): Controller =>
  (now) =>
    rules.find(({ check }) => obeys(check, now))?.orders ?? otherwise;

const tidy = (value: number, { low, high, step, digits }: Range) =>
  Number(Math.min(high, Math.max(low, Math.round(value / step) * step)).toFixed(digits));

/** A small push most of the time, a big one now and then. */
const push = (value: number, range: Range, random: Random) => {
  const size = (range.high - range.low) * (random() < 0.2 ? 0.3 : 0.06);
  return tidy(value + (random() + random() - 1) * 2 * size, range);
};

const nudge = (orders: Orders, random: Random): Orders => {
  const which = random();
  return {
    setpoint: which < 0.6 ? push(orders.setpoint, SETPOINT, random) : orders.setpoint,
    fan: which > 0.4 ? push(orders.fan, FAN, random) : orders.fan,
  };
};

const someCheck = (random: Random): Check => {
  const on = (["t_out", "load", "t_in"] as const)[Math.floor(random() * 3)];
  const { low, high } = RANGE[on];
  return { on, below: random() < 0.5, value: tidy(low + random() * (high - low), RANGE[on]) };
};

const pick = (count: number, random: Random) => Math.floor(random() * count);

/** One change at random, or a rule borrowed from another program. */
export const mutate = (parent: Program, other: Program, random: Random): Program => {
  const rules = [...parent.rules];
  const { otherwise } = parent;
  const chance = random();
  const at = pick(rules.length, random);

  if (rules.length < MOST_RULES && (rules.length === 0 ? chance < 0.5 : chance < 0.14)) {
    rules.splice(pick(rules.length + 1, random), 0, { check: someCheck(random), orders: nudge(otherwise, random) });
    return { rules, otherwise };
  }
  if (rules.length === 0) return { rules, otherwise: nudge(otherwise, random) };
  if (chance < 0.22) {
    rules.splice(at, 1);
    return { rules, otherwise };
  }
  if (chance < 0.32 && other.rules.length > 0) {
    const borrowed = other.rules[pick(other.rules.length, random)];
    if (rules.length < MOST_RULES) rules.splice(pick(rules.length + 1, random), 0, borrowed);
    else rules[at] = borrowed;
    return { rules, otherwise };
  }
  if (chance < 0.38 && rules.length > 1) {
    const [moved] = rules.splice(at, 1);
    rules.splice(pick(rules.length + 1, random), 0, moved);
    return { rules, otherwise };
  }
  if (chance < 0.58) {
    const { check, orders } = rules[at];
    const value = push(check.value, RANGE[check.on], random);
    rules[at] = { check: random() < 0.1 ? someCheck(random) : { ...check, value }, orders };
    return { rules, otherwise };
  }
  if (chance < 0.82) {
    rules[at] = { ...rules[at], orders: nudge(rules[at].orders, random) };
    return { rules, otherwise };
  }
  return { rules, otherwise: nudge(otherwise, random) };
};

const orders = ({ setpoint, fan }: Orders) =>
  `return {"setpoint": ${setpoint.toFixed(SETPOINT.digits)}, "fan": ${fan.toFixed(FAN.digits)}}`;

/** The program in Python, one line per item. */
export const print = ({ rules, otherwise }: Program): string[] => [
  "def controller(t_out, load, t_in):",
  ...rules.flatMap(({ check, orders: then }) => [
    `    if ${check.on} ${check.below ? "<" : ">"} ${check.value.toFixed(RANGE[check.on].digits)}:`,
    `        ${orders(then)}`,
  ]),
  `    ${orders(otherwise)}`,
];
