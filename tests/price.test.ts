import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { price, type Question } from "../src/taller/extras/quantModel";

/** Written by tests/fixtures/price_cases.py with the code of quant-vol-stack. */
const cases: (Question & { up: number; upNormal: number })[] = JSON.parse(
  readFileSync("tests/fixtures/price-cases.json", "utf8"),
);

test(`the calculator prices like the model of Quant Vol Stack (${cases.length} markets)`, () => {
  for (const { up, upNormal, ...question } of cases) {
    const got = price(question);
    // The tails are copied with six figures: that is as close as it gets.
    assert.ok(Math.abs(got.up - up) < 1e-6, JSON.stringify({ question, got: got.up, up }));
    assert.ok(Math.abs(got.upNormal - upNormal) < 1e-6, JSON.stringify({ question, got: got.upNormal, upNormal }));
  }
});

test("both sides of a market are worth one dollar", () => {
  for (const { edge, minutes, hourly } of cases) {
    const sum = price({ edge, minutes, hourly }).up + price({ edge: -edge, minutes, hourly }).up;
    assert.ok(Math.abs(sum - 1) < 1e-9);
  }
});
