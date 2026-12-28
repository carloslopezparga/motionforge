import { createRandom } from "../../../lib/prng";
import { MILD, run, type Run } from "./hall";
import { compile, FIXED, mutate, type Program } from "./program";

/**
 * The loop of CoolEvolve in small: propose, simulate, score, select. Here chance proposes the
 * changes; in the project, a language model writes them.
 */

export const GENERATIONS = 40;
export const CHILDREN = 18;
const SURVIVORS = 6;

/** What each rule adds to the score, in kWh, so that the ones that do nothing go away. */
const RULE = 1;

/** `strict` throws away whatever gets too hot; `greedy` only looks at the energy, to see what goes wrong. */
export type Judge = "strict" | "greedy";

export type Candidate = { program: Program; result: Run; score: number };
/** The best program so far, the generation it comes from, the best one before it and everything that was tried. */
export type Generation = { best: Candidate; since: number; before: Candidate | null; tried: Run[] };

const weigh = (program: Program, judge: Judge): Candidate => {
  const result = run(compile(program), MILD);
  const out = judge === "strict" && result.hot > 0;
  return { program, result, score: out ? Infinity : result.energy + RULE * program.rules.length };
};

const start = (judge: Judge): Generation => {
  const best = weigh(FIXED, judge);
  return { best, since: 0, before: null, tried: [best.result] };
};

/** Where every run starts: the fixed rule. */
export const START_LINE = start("strict");

/** A whole run. The same seed always gives the same one. */
export const evolve = (seed: number, judge: Judge): Generation[] => {
  const random = createRandom(seed);
  const history = [start(judge)];
  let alive = [history[0].best];
  const any = () => alive[Math.floor(random() * alive.length)].program;

  for (let generation = 1; generation <= GENERATIONS; generation++) {
    const children = Array.from({ length: CHILDREN }, () => {
      const child = mutate(any(), any(), random);
      return weigh(random() < 0.4 ? mutate(child, any(), random) : child, judge);
    });
    // The best stay, with two others so that not everyone is alike. A tie is for whoever was first.
    const all = [...alive, ...children].filter(({ score }) => Number.isFinite(score)).sort((a, b) => a.score - b.score);
    alive = all.splice(0, SURVIVORS - 2);
    for (let i = 0; i < 2 && all.length > 0; i++) alive.push(...all.splice(Math.floor(random() * all.length), 1));

    const last = history[generation - 1];
    const same = alive[0] === last.best;
    history.push({
      best: alive[0],
      since: same ? last.since : generation,
      before: same ? last.before : last.best,
      tried: children.map(({ result }) => result),
    });
  }
  return history;
};
