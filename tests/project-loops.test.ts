import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { LOOPS, WORDS } from "../src/taller/extras/projects/words";
import { MACHINES } from "../src/taller/machines";

test("each small machine is there, and belongs to a part of the big one", () => {
  const parts = MACHINES.sheets.parts.map(({ id }) => id as string);
  for (const { file, part } of LOOPS) {
    assert.ok(parts.includes(part), `no part called ${part}`);
    for (const kind of ["avif", "webp"]) assert.ok(existsSync(`public/taller/prophero/${file}.${kind}`), `${file}.${kind}`);
  }
  assert.equal(new Set(LOOPS.map(({ part }) => part)).size, LOOPS.length);
});

test("each one is described in the two languages, and never with the same words", () => {
  for (const { file } of LOOPS) {
    const { es, en } = WORDS;
    assert.ok(es.alt[file].length > 60 && en.alt[file].length > 60, file);
    assert.notEqual(es.alt[file], en.alt[file]);
  }
});
