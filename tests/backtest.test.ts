import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answer, gain, gains, MINUTES, toggle, type Backtest, type Kind } from "../src/taller/extras/backtest/crossfilter";

const backtest: Backtest = JSON.parse(readFileSync("src/taller/extras/backtest/cells.json", "utf8"));
const all = (kind: Kind) => ({ kind, months: new Set<number>(), minutes: new Set<number>() });
const near = (a: number, b: number, by: number) => assert.ok(Math.abs(a - b) <= by, `${a}, no ${b}`);

/** As they are in the README of quant-vol-stack. */
const README = [
  { kind: 15, decisions: 813_414, model: 0.448, naive: 0.4772, ewma: 0.4717 },
  { kind: 5, decisions: 697_220, model: 0.4304, naive: 0.4629, ewma: 0.4504 },
] as const;

test("with no filter, the page says what the README says", () => {
  for (const { kind, decisions, ...losses } of README) {
    const found = answer(backtest, all(kind));
    assert.equal(found.decisions, decisions);
    for (const name of ["model", "naive", "ewma"] as const) near(found[name], losses[name], 6e-5);
  }
  assert.equal(README[0].decisions + README[1].decisions, 1_510_634);
});

test("any way of cutting it adds up to the whole", () => {
  for (const { kind } of README) {
    const whole = answer(backtest, all(kind));
    const byMonth = backtest.months.map((_, month) => answer(backtest, { ...all(kind), months: new Set([month]) }));
    const byMinute = MINUTES[kind].map((minute) => answer(backtest, { ...all(kind), minutes: new Set([minute]) }));
    for (const parts of [byMonth, byMinute]) {
      assert.equal(parts.reduce((sum, part) => sum + part.decisions, 0), whole.decisions);
      near(parts.reduce((sum, part) => sum + part.model * part.decisions, 0) / whole.decisions, whole.model, 1e-9);
    }
  }
});

test("better than the simple rule in every month and minute; than EWMA, not always", () => {
  let [worst, lost, cells] = [1, 0, 0];
  for (const kind of [5, 15] as const) {
    for (let month = 0; month < 20; month++) {
      for (const minute of MINUTES[kind]) {
        const found = answer(backtest, { kind, months: new Set([month]), minutes: new Set([minute]) });
        worst = Math.min(worst, gain(found, "naive"));
        if (gain(found, "ewma") < 0) lost++;
        cells++;
      }
    }
  }
  assert.equal(cells, 360);
  assert.ok(worst > 0);
  assert.equal(lost, 16);
});

test("each strip of bars takes the other one's filter and not its own", () => {
  const june = backtest.months.indexOf("2026-06");
  const choice = { kind: 15 as const, months: new Set([june]), minutes: new Set([1]) };
  const bars = gains(backtest, choice, "ewma");
  near(bars.months[june], gain(answer(backtest, choice), "ewma"), 1e-12);
  near(bars.minutes[MINUTES[15].indexOf(1)], gain(answer(backtest, choice), "ewma"), 1e-12);
  const elsewhere = gains(backtest, { ...choice, months: new Set([0]) }, "ewma");
  assert.deepEqual(elsewhere.months, bars.months);
  assert.notDeepEqual(elsewhere.minutes, bars.minutes);
});

test("the margins hold the share and get narrower with more decisions", () => {
  const whole = answer(backtest, all(15)).tranches.model;
  const part = answer(backtest, { ...all(15), months: new Set([3]) }).tranches.model;
  whole.forEach((tranche, i) => {
    assert.ok(tranche.low <= tranche.happened && tranche.happened <= tranche.high);
    assert.ok(tranche.high - tranche.low < part[i].high - part[i].low);
    assert.ok(tranche.said >= i / 20 && tranche.said <= (i + 1) / 20);
  });
});

test("picking one by one: all of them is none of them", () => {
  let chosen: ReadonlySet<number> = new Set();
  chosen = toggle(chosen, 4, 5);
  assert.deepEqual([...chosen], [4]);
  chosen = toggle(chosen, 4, 5);
  assert.equal(chosen.size, 0);
  for (let i = 0; i < 5; i++) chosen = toggle(chosen, i, 5);
  assert.equal(chosen.size, 0);
});
