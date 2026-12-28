import assert from "node:assert/strict";
import { test } from "node:test";
import { asProps, FIELDS } from "../src/galeria/formato/fields";
import { noteSide, towerHeight } from "../src/scenes/datos/city";

/** Side the note leaves to, from the figures of the towers and which one is lit. */
const side = (figures: number[], hero: number) => {
  const highest = Math.max(...figures);
  return noteSide(figures.map((figure) => towerHeight(figure / highest)), hero);
};

test("the note of the tower that is lit goes where there is sky", () => {
  assert.equal(side([1200, 1900, 3400, 6100, 12800], 4), -1, "over the lower ones, towards the row");
  assert.equal(side([420, 380, 510], 2), 1, "the next one is as tall: to the free side");
  assert.equal(side([9100, 2100, 3400], 0), 1, "the first one: the row is on the right");
  assert.equal(side([90, 100], 1), 1);
  assert.equal(side([100, 90], 0), -1);
  assert.equal(side([1000, 2000, 9100, 8400, 1200], 2), -1, "in the middle: to the lower side");
  assert.equal(side([8400, 9100, 9000], 1), -1, "as tall on both sides: to the lower one of the two");
});

test("with somebody's own figures, the one that lights up is the highest unless they say otherwise", () => {
  const props = (datos: string[], more = {}, contador = "ultimo") =>
    asProps(FIELDS.datos, { datos, etiquetas: datos.map(() => ""), ...more }, { contador, nota: "×10" });
  assert.equal(props(["1", "2", "3"]).contador, undefined, "the last one is the highest: as in the template");
  assert.equal(props(["1", "9", "3"]).contador, "mayor");
  assert.equal(props(["1", "9", "3"], { contador: "ultimo" }).contador, "ultimo");
  assert.equal(props(["1", "9", "3"], {}, "total").contador, undefined);
  assert.equal(props(["1", "9", "3"]).nota, "", "what the template said was about other figures");
  assert.equal(props(["1", "9", "3"], { nota: "Record" }).nota, "Record");
});
