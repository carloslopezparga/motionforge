import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import { FORMAT_IDS } from "../src/formats";
import { SILENT_CUES } from "../src/galeria/formato/cues";
import final from "../src/galeria/formato/final.json";
import { FPS } from "../src/remotion/schema";

test("every format keeps a frame of its final video, with the title halfway in", () => {
  assert.deepEqual(Object.keys(final).sort(), [...FORMAT_IDS].sort());
  for (const id of FORMAT_IDS) {
    const after = final[id] / FPS - SILENT_CUES[id].titulo;
    assert.ok(Math.abs(after - 0.4) < 1 / FPS, `${id}: ${after.toFixed(2)} s after its title`);
    for (const folder of ["", "en/"]) {
      const file = `public/formatos/${folder}${id}-final.webp`;
      assert.ok(existsSync(file), `${file}: npm run formatos:thumbs -- ${id} --solo-final`);
    }
  }
});
