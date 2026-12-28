import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, FORMAT_IDS } from "../src/formats";
import { SILENT } from "../src/galeria/formato/cues";
import { createRandom } from "../src/lib/prng";
import { SILENT_SECONDS } from "../src/remotion/schema";
import { resolveTiming, roomFor, type Beats } from "../src/timelines/pace";

const settle = (id: (typeof FORMAT_IDS)[number], cues: Beats = {}) =>
  resolveTiming(SILENT[id].cues, SILENT[id].pace, { cues, duration: SILENT_SECONDS });

test("the beats of each format are the marks of its script, in order", () => {
  for (const id of FORMAT_IDS) {
    const { cues, pace } = SILENT[id];
    const marks = FORMATS[id].marcas.map((mark) => mark.nombre);
    assert.deepEqual(Object.keys(pace.gaps), marks, id);
    assert.deepEqual(Object.keys(cues), marks, id);
    assert.deepEqual(settle(id).cues, cues, `${id}: where they come, they already fit`);
  }
});

test("a beat waits for the one before it and makes the next ones wait", () => {
  const { cues } = settle("maqueta", { baja: 0, rotulo: 6 });
  assert.equal(cues.baja, SILENT.maqueta.cues.barrio + 1.2);
  assert.ok(Math.abs(cues.titulo - 6.9) < 1e-9 && Math.abs(cues.cierre - 7.7) < 1e-9);
});

test("wherever a beat is dragged, the video still has time for all of them", () => {
  const random = createRandom(3);
  for (const id of FORMAT_IDS) {
    const { pace } = SILENT[id];
    const names = Object.keys(pace.gaps);
    for (let round = 0; round < 200; round++) {
      let moved: Beats = {};
      for (let step = 0; step < 6; step++) {
        const { cues } = settle(id, moved);
        const name = names[Math.floor(random() * names.length)];
        const [earliest, latest] = roomFor(name, cues, pace, SILENT_SECONDS);
        assert.ok(earliest <= latest && earliest <= cues[name] + 1e-9 && cues[name] <= latest + 1e-9, `${id}.${name}`);
        moved = { ...moved, [name]: earliest + random() * (latest - earliest) };
        const after = settle(id, moved);
        assert.ok(Math.abs(after.cues[name] - moved[name]) < 1e-9, `${id}.${name} stays where it is put`);
        // Never later than where the last one comes by itself, or than the picture needs.
        const last = Math.max(SILENT_SECONDS - pace.hold, SILENT[id].cues.cierre);
        assert.ok(after.cues.cierre <= last + 1e-9, `${id}: ${after.cues.cierre}`);
      }
    }
  }
});
