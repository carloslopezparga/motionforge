/**
 * The backtest of Quant Vol Stack, added up on the spot. Its 1.5 million
 * decisions come as 360 sums, one for each kind of window, minute left and
 * month (scripts/web_backtest.py in that repository), so any choice of months
 * and minutes gives exactly what the whole table would. No React here.
 */

/** For each twentieth of what was said: decisions, how many ended Up, and where their mean falls (0–99). */
type Tranches = [decisions: number[], ups: number[], place: number[]];

export type Cell = [
  window: number,
  minute: number,
  month: number,
  model: number,
  naive: number,
  ewma: number,
  byModel: Tranches,
  byNaive: Tranches,
];

export type Backtest = { span: string[]; months: string[]; cells: Cell[] };

export type Rival = "naive" | "ewma";
export type Kind = 5 | 15;

/** An empty set is no filter at all. */
export type Choice = { kind: Kind; months: ReadonlySet<number>; minutes: ReadonlySet<number> };

export type Tranche = {
  decisions: number;
  /** Mean of what was said and share of times it happened, from 0 to 1. */
  said: number;
  happened: number;
  /** 90 % margin of `happened`. */
  low: number;
  high: number;
};

export type Answer = {
  decisions: number;
  /** Mean log loss. */
  model: number;
  naive: number;
  ewma: number;
  tranches: { model: Tranche[]; naive: Tranche[] };
};

export const TRANCHES = 20;
export const MINUTES: Record<Kind, number[]> = {
  5: [4, 3, 2, 1],
  15: [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1],
};

const Z = 1.645;

/** Wilson's interval: it behaves at the ends, where nearly everything or nearly nothing happens. */
const margin = (share: number, times: number): [number, number] => {
  if (times <= 0) return [0, 1];
  const z2 = (Z * Z) / times;
  const middle = (share + z2 / 2) / (1 + z2);
  const half = (Z * Math.sqrt((share * (1 - share)) / times + z2 / (4 * times))) / (1 + z2);
  return [Math.max(0, middle - half), Math.min(1, middle + half)];
};

const pile = (cells: Cell[], which: 6 | 7, minutes: number): Tranche[] =>
  Array.from({ length: TRANCHES }, (_, i) => {
    let [decisions, ups, said] = [0, 0, 0];
    for (const cell of cells) {
      const [n, up, place] = cell[which];
      decisions += n[i];
      ups += up[i];
      said += (n[i] * (i + (place[i] + 0.5) / 100)) / TRANCHES;
    }
    const happened = decisions ? ups / decisions : 0;
    // The minutes of one window share their ending, so they say little more than one of them alone.
    const [low, high] = margin(happened, decisions / minutes);
    return { decisions, said: decisions ? said / decisions : (i + 0.5) / TRANCHES, happened, low, high };
  });

export const answer = ({ cells }: Backtest, { kind, months, minutes }: Choice): Answer => {
  const chosen = cells.filter(
    (cell) =>
      cell[0] === kind && (minutes.size === 0 || minutes.has(cell[1])) && (months.size === 0 || months.has(cell[2])),
  );
  const total = (i: 3 | 4 | 5) => chosen.reduce((sum, cell) => sum + cell[i], 0);
  const model = pile(chosen, 6, minutes.size || MINUTES[kind].length);
  const decisions = model.reduce((sum, tranche) => sum + tranche.decisions, 0);
  return {
    decisions,
    model: total(3) / decisions,
    naive: total(4) / decisions,
    ewma: total(5) / decisions,
    tranches: { model, naive: pile(chosen, 7, minutes.size || MINUTES[kind].length) },
  };
};

/** How much better than the other one: 0.06 is 6 % less log loss. Negative, worse. */
export const gain = (found: Answer, rival: Rival): number => 1 - found.model / found[rival];

const NONE: ReadonlySet<number> = new Set();

/**
 * The gain month by month with the minutes chosen, and minute by minute with
 * the months chosen: what each bar would give if it were the next one picked.
 */
export const gains = (backtest: Backtest, choice: Choice, rival: Rival) => ({
  months: backtest.months.map((_, month) =>
    gain(answer(backtest, { ...choice, months: new Set([month]) }), rival),
  ),
  minutes: MINUTES[choice.kind].map((minute) =>
    gain(answer(backtest, { ...choice, minutes: new Set([minute]) }), rival),
  ),
});

/** One more, or one less; when they are all in, no filter. */
export const toggle = (chosen: ReadonlySet<number>, one: number, all: number): ReadonlySet<number> => {
  const next = new Set(chosen);
  if (!next.delete(one)) next.add(one);
  return next.size === all ? NONE : next;
};
