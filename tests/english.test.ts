import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, FORMAT_IDS, type FormatMeta } from "../src/formats";
import { buildPrompt } from "../src/formats/prompt";
import { WORDS as TIMELINE } from "../src/galeria/formato/timeline/words";
import { WORDS as GALLERY } from "../src/galeria/words";
import { FORMATS_EN, TEMPLATES_EN, formatIn } from "../src/i18n/formats";
import { alternates, pathOf } from "../src/i18n/lang";
import { allPlantillas } from "../src/lib/plantillas";
import { COMMANDS, WORDS as HOME } from "../src/portada/words";

/** Every way down an object: `ajustesPie.dentro`, `intro.1`… */
const paths = (value: unknown, at = ""): string[] =>
  value !== null && typeof value === "object"
    ? Object.entries(value).flatMap(([key, inside]) => paths(inside, at ? `${at}.${key}` : key))
    : [at];

test("everything the site says is said in both languages", () => {
  for (const words of [GALLERY, TIMELINE, HOME]) {
    assert.deepEqual(paths(words.en).sort(), paths(words.es).sort());
  }
  assert.equal(HOME.es.pasos.length, COMMANDS.length);
});

test("no format, mark, parameter or template is left without its English", () => {
  for (const id of FORMAT_IDS) {
    const format: FormatMeta = FORMATS[id];
    const text = FORMATS_EN[id];
    assert.deepEqual(Object.keys(text.marcas), format.marcas.map((marca) => marca.nombre), id);
    assert.deepEqual(Object.keys(text.parametros), format.parametros.map((one) => one.nombre), id);
    // What a script takes is not translated: only what is said about it.
    const english = formatIn("en", id);
    assert.deepEqual(english.parametros.map((one) => one.ejemplo), format.parametros.map((one) => one.ejemplo));
    assert.equal(english.look, format.look);
  }
  assert.deepEqual(
    Object.keys(TEMPLATES_EN).sort(),
    allPlantillas().map((plantilla) => plantilla.id).sort(),
  );
});

test("the request to copy asks for the same video in both languages", () => {
  for (const plantilla of allPlantillas()) {
    const [es, en] = (["es", "en"] as const).map((lang) => buildPrompt(formatIn(lang, plantilla.formato), plantilla, lang));
    assert.equal(en.split("\n").length, es.split("\n").length);
    // Everything between brackets, but for the two lines that are for the person to fill in.
    const values = (text: string) => text.match(/\[(?!de qué|what the|el de|the one)[^\n]*?\](?= —|,|$|\n|\.| —)/g);
    assert.deepEqual(values(en), values(es));
    for (const text of [es, en]) assert.ok(text.includes(`guiones/${plantilla.id}.md`));
  }
});

test("each page says where the other one is", () => {
  assert.equal(pathOf("inicio", "es"), "/");
  assert.equal(pathOf("galeria", "en", "datos"), "/gallery/datos");
  assert.deepEqual(alternates("taller", "en", "coolevolve"), {
    canonical: "/workshop/coolevolve",
    languages: { es: "/taller/coolevolve", en: "/workshop/coolevolve" },
  });
});
