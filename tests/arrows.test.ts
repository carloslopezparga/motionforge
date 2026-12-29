import assert from "node:assert/strict";
import { test } from "node:test";
import { optionAfter } from "../src/lib/arrows";

test("in a group of options, the arrows go round and Home and End go to the ends", () => {
  assert.equal(optionAfter("ArrowRight", 0, 3), 1);
  assert.equal(optionAfter("ArrowDown", 2, 3), 0);
  assert.equal(optionAfter("ArrowLeft", 0, 3), 2);
  assert.equal(optionAfter("ArrowUp", 2, 3), 1);
  assert.equal(optionAfter("Home", 2, 3), 0);
  assert.equal(optionAfter("End", 0, 3), 2);
  for (const key of ["Tab", "Enter", " ", "a", "Escape"]) assert.equal(optionAfter(key, 1, 3), null);
});
