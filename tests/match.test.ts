import assert from "node:assert/strict";
import { test } from "node:test";
import { CASES, look, match, swapped } from "../src/taller/extras/match/match";
import { WORDS } from "../src/taller/extras/match/words";

test("two mistakes that cancel out: the sums are the same and two invoices are not", () => {
  const { open, apart, sure, totals } = match(CASES.compensan);
  assert.equal(apart, 0);
  assert.equal(totals.team, 24_050);
  assert.deepEqual(open.map((one) => one.id), [102, 104]);
  assert.equal(sure, 24_050 - 3_650 - 2_800);
});

test("an alert closes itself once both agree", () => {
  const fixed = CASES.compensan.map((one) => (one.id === 102 ? { ...one, finance: one.team } : one));
  const { open, apart } = match(fixed);
  assert.deepEqual(open.map((one) => one.id), [104]);
  assert.equal(apart, 300);
  assert.equal(match(CASES.coinciden).open.length, 0);
});

test("a gap is not a zero", () => {
  assert.deepEqual(look({ id: 1, team: null, finance: null }), { is: "gap", id: 1 });
  assert.deepEqual(look({ id: 1, team: 0, finance: 0 }), { is: "agree", id: 1, amount: 0 });
  assert.deepEqual(look({ id: 1, team: 1900, finance: null }), { is: "missing", id: 1, from: "finance", amount: 1900 });
  assert.deepEqual(look({ id: 1, team: null, finance: 1900 }), { is: "missing", id: 1, from: "team", amount: 1900 });
});

test("two digits in each other's place", () => {
  for (const [a, b] of [[3650, 3560], [12, 21], [1903, 1309]]) assert.ok(swapped(a, b), `${a} ${b}`);
  for (const [a, b] of [[3650, 3950], [3650, 365], [3650, 3650], [1234, 2341]]) assert.ok(!swapped(a, b), `${a} ${b}`);
});

test("it asks in both languages, whatever happens", () => {
  const all = [
    ...Object.values(CASES).flatMap((list) => match(list).open),
    look({ id: 1, team: null, finance: 5 }),
    look({ id: 1, team: null, finance: null }),
  ];
  for (const one of all) {
    assert.match(WORDS.es.pregunta(one), /\?$|falso\.$/);
    assert.match(WORDS.en.pregunta(one), /\?$|one\.$/);
  }
  assert.deepEqual(Object.keys(WORDS.es), Object.keys(WORDS.en));
  assert.equal(WORDS.es.dinero(3650).replace(/\s/g, " "), "3.650 €");
  assert.equal(WORDS.en.dinero(3650), "€3,650");
});
