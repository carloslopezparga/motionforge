import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { CODE, moment, saved, STEPS, stretches, type Exam } from "../src/taller/extras/winner/winner";
import { WORDS } from "../src/taller/extras/winner/words";

const exam: Exam = JSON.parse(readFileSync("src/taller/extras/winner/days.json", "utf8"));
const days = exam.years.flatMap((year) =>
  exam.months.map((month) => ({ year, month, day: year.days[month], name: `${year.id}${year.bursts ? ", in bursts" : ""}, month ${month}` })),
);

test("the days are whole, and what the page draws is what is in them", () => {
  assert.equal(days.length, 28);
  for (const { day, name } of days) {
    for (const values of [day.outdoor, day.dew, day.load, day.coming, day.air, day.room, day.kw, day.alone]) {
      assert.equal(values.length, STEPS, name);
    }
    const kwh = (values: number[]) => values.reduce((sum, kw) => sum + kw / 10 / 6, 0);
    assert.ok(Math.abs(kwh(day.kw) - day.kwh[0]) < 1.3 && Math.abs(kwh(day.alone) - day.kwh[1]) < 1.3, name);
    // The limit of the exam: 27 °C, and a thermostat that goes a few hundredths over.
    assert.ok(Math.max(...day.room) <= 271, name);
  }
});

test("the decision worked out here is the one that EnergyPlus was given", () => {
  for (const { year, day, name } of days) {
    let lever = day.air[0] / 10;
    for (let i = 0; i < STEPS - 1; i++) {
      const asked = Math.min(24, Math.max(12, moment(day, i, !year.bursts).air));
      // No lever moves more than a degree in ten minutes.
      lever = Math.min(lever + 1, Math.max(lever - 1, asked));
      assert.ok(Math.abs(lever - day.air[i + 1] / 10) < 0.11, `${name}, step ${i}: ${lever} and ${day.air[i + 1] / 10}`);
    }
  }
});

test("with a load in bursts it always expects the worst", () => {
  for (const { year, day } of days) {
    if (year.bursts) assert.ok(day.coming.every((load) => load === 100));
    else assert.ok(day.coming.some((load) => load < 100));
  }
});

test("the stretches of a day cover it, and at every moment some line has a say", () => {
  for (const { year, day, name } of days) {
    const cut = stretches(day, !year.bursts);
    assert.equal(cut[0].from, 0);
    assert.equal(cut.at(-1)!.to, STEPS);
    cut.forEach(({ from, to }, i) => assert.ok(to > from && (i === 0 || cut[i - 1].to === from), name));
    for (let i = 0; i < STEPS; i++) {
      const now = moment(day, i, !year.bursts);
      assert.ok(CODE.some(({ on }) => on?.(now)));
      for (const lang of ["es", "en"] as const) {
        const text = WORDS[lang].cuenta(now, (value, digits = 0) => value.toFixed(digits), (value) => `${value * 100}%`);
        assert.ok(text.endsWith(".") && !/NaN|undefined/.test(text), text);
      }
    }
  }
});

test("a day can also go wrong, and the page has it", () => {
  const worst = days.toSorted((a, b) => saved(a.day) - saved(b.day))[0];
  assert.ok(saved(worst.day) < 0, worst.name);
});

/** Without comments, docstring nor spaces: however it is laid out. */
const bare = (code: string) =>
  code
    .replace(/"""[\s\S]*?"""/g, "")
    .replace(/#.*$/gm, "")
    .replace(/[\s\\]/g, "");

test("the program on the page is the winner", () => {
  const winner = readFileSync("tests/fixtures/winner.py", "utf8");
  assert.equal(bare(CODE.map(({ text }) => text).join("\n")), bare(winner));
  // Next to the other repository, it is also checked that the copy is up to date.
  const original = "../coolevolve/engine/results/first-run/winner.py";
  if (existsSync(original)) assert.equal(winner, readFileSync(original, "utf8"));
});
