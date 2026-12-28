/**
 * A toy server hall, written for this page: a hundred kilowatts of machines, air that takes a while
 * to warm up, fans, outside air while it is cold enough and a chiller for the rest. It is a heat
 * balance and the efficiency of a chiller, nothing more. CoolEvolve will use EnergyPlus.
 */

/** Above this, the hall is too hot. In °C. */
export const LIMIT = 27;
/** What the thermometer can tell apart. */
const NOTICE = 0.05;
export const DAYS = 3;
const MINUTES = 5;
export const STEPS = (DAYS * 24 * 60) / MINUTES;
const HOURS = MINUTES / 60;

const SERVERS = 100; // kW with everything running
const HEAT = 2; // kWh to warm the hall by one degree
const WALLS = 0.4; // kW per degree, through the walls
const AIR = 14; // kW per degree, carried by the air with the fans at full speed
const COLDEST = 14; // °C, the coldest air the unit can blow
const EXCHANGER = 2; // °C lost between the outside air and the hall
const FANS = 10; // kW at full speed; they go with the cube

export type Readings = { t_out: number; load: number; t_in: number };
export type Orders = { setpoint: number; fan: number };
export type Controller = (now: Readings) => Orders;

/** Three days outside and in the servers, one value per step. */
export type Weather = { out: Float64Array; load: Float64Array };

export type Run = {
  /** kWh of chiller and fans in the three days. */
  energy: number;
  /** Minutes above the limit. */
  hot: number;
  /** The hottest it got, in °C. */
  peak: number;
  /** Average temperature of the hall, in °C. */
  mean: number;
  /** Average speed of the fans, from 0 to 1. */
  fans: number;
  /** Part of the heat that leaves with outside air, from 0 to 1. */
  free: number;
};

export type Trace = Run & { t_in: Float64Array; power: Float64Array };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

type Burst = readonly [from: number, hours: number, extra: number];

const days = (mean: number, swing: number, drift: readonly number[], bursts: readonly Burst[]): Weather => {
  const out = new Float64Array(STEPS);
  const load = new Float64Array(STEPS);
  for (let i = 0; i < STEPS; i++) {
    const hour = i * HOURS;
    const day = hour / 24;
    const from = Math.min(DAYS - 1, Math.floor(day));
    const to = Math.min(DAYS - 1, from + 1);
    const shift = drift[from] + (drift[to] - drift[from]) * (day - from);
    out[i] = mean + shift + swing * Math.cos(((hour - 16) / 24) * 2 * Math.PI) + 0.7 * Math.sin(hour / 1.7);
    const extra = bursts.reduce((sum, [start, long, height]) => {
      const edge = Math.min(hour - start, start + long - hour);
      return sum + height * clamp(edge * 4, 0, 1);
    }, 0);
    load[i] = clamp(0.58 + 0.12 * Math.cos(((hour - 15) / 24) * 2 * Math.PI) + extra, 0, 1);
  }
  return { out, load };
};

/** The days every controller is scored on: mild. */
export const MILD = days(14.5, 6.5, [0, 2.5, -1.5], [
  [10, 3, 0.2],
  [20, 2, 0.24],
  [33, 4, 0.18],
  [52, 1.5, 0.28],
  [61, 4, 0.2],
]);

/** The days nobody sees while it evolves: a heatwave, with the servers busier. */
export const HIDDEN = days(26, 7, [0, 2, 3], [
  [9, 5, 0.22],
  [29, 2, 0.26],
  [38, 5, 0.28],
  [57, 1.5, 0.2],
  [62, 4, 0.3],
]);

export const START = 24;

export function run(controller: Controller, weather: Weather, trace: true): Trace;
export function run(controller: Controller, weather: Weather, trace?: false): Run;
export function run(controller: Controller, { out, load }: Weather, trace = false): Run | Trace {
  const t_in = new Float64Array(trace ? STEPS : 0);
  const power = new Float64Array(trace ? STEPS : 0);
  let t = START;
  let energy = 0;
  let hot = 0;
  let peak = t;
  let mean = 0;
  let fans = 0;
  let removed = 0;
  let outside = 0;
  for (let i = 0; i < STEPS; i++) {
    const { setpoint, fan } = controller({ t_out: out[i], load: load[i], t_in: t });
    const heat = SERVERS * load[i] + WALLS * (out[i] - t);
    const air = AIR * fan;
    // What it takes to end the step at the setpoint, as far as the air can carry it.
    const cooling = clamp(heat + (HEAT * (t - setpoint)) / HOURS, 0, air * Math.max(0, t - COLDEST));
    const free = Math.min(cooling, air * Math.max(0, t - EXCHANGER - out[i]));
    // The chiller: less than half of what physics allows between the cold side and the hot one.
    const cold = t - cooling / air - 5;
    const warm = out[i] + 12;
    const efficiency = clamp((0.45 * (cold + 273)) / Math.max(1, warm - cold), 1.5, 9);
    const watts = (cooling - free) / efficiency + FANS * fan ** 3;
    if (trace) {
      t_in[i] = t;
      power[i] = watts;
    }
    energy += watts * HOURS;
    t += ((heat - cooling) * HOURS) / HEAT;
    if (t > LIMIT + NOTICE) hot += MINUTES;
    peak = Math.max(peak, t);
    mean += t / STEPS;
    fans += fan / STEPS;
    removed += cooling;
    outside += free;
  }
  const result = { energy, hot, peak, mean, fans, free: outside / removed };
  return trace ? { ...result, t_in, power } : result;
}
