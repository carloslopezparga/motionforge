import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, FORMAT_IDS, type FormatId, type FormatMeta } from "../src/formats";
import { formatCompact, formatNumber } from "../src/formats/datos";
import { buildPrompt } from "../src/formats/prompt";
import { WORDS as TIMELINE } from "../src/galeria/formato/timeline/words";
import { WORDS as GALLERY } from "../src/galeria/words";
import { FORMATS_EN, formatIn } from "../src/i18n/formats";
import { alternates, pathOf } from "../src/i18n/lang";
import { allPlantillas } from "../src/lib/plantillas";
import { COMMANDS, WORDS as HOME } from "../src/portada/words";
import * as schemas from "../src/remotion/schema";

const LANGS = ["es", "en"] as const;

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

test("no format, mark or parameter is left without its English", () => {
  for (const id of FORMAT_IDS) {
    const format: FormatMeta = FORMATS[id];
    const text = FORMATS_EN[id];
    assert.deepEqual(Object.keys(text.marcas), format.marcas.map((marca) => marca.nombre), id);
    assert.deepEqual(Object.keys(text.parametros), format.parametros.map((one) => one.nombre), id);
    assert.equal(formatIn("en", id).look, format.look);
  }
});

/** What has to be the same video in both languages: everything but its texts. */
const TEXTS = ["titulo", "subtitulo", "idioma", "nombre", "eslogan", "detalle", "marca", "notas", "nota", "etiquetas", "unidad", "antetitulo", "direccion", "horario", "plano"];
const rest = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(rest)
    : value !== null && typeof value === "object"
      ? Object.fromEntries(Object.entries(value).filter(([key]) => !TEXTS.includes(key)).map(([key, inside]) => [key, rest(inside)]))
      : value;

test("every template has its English twin: same colours, figures and marks, other words", () => {
  const [es, en] = LANGS.map((lang) => allPlantillas(lang));
  assert.deepEqual(en.map((one) => one.id), es.map((one) => one.id));
  es.forEach((one, i) => {
    const twin = en[i];
    assert.equal(twin.archivo, `en/${one.archivo}`);
    const { formato, colores, narrador, contenido, guion } = one;
    assert.deepEqual([twin.formato, twin.colores, twin.narrador], [formato, colores, narrador], one.id);
    assert.deepEqual(rest(twin.contenido), rest(contenido), one.id);
    const marks = (blocks: typeof guion) => blocks.map((block) => block.flatMap((part) => ("marca" in part ? [part.marca] : [])));
    assert.deepEqual(marks(twin.guion), marks(guion), one.id);
    // A list has as many things in one language as in the other.
    for (const key of ["notas", "etiquetas"]) {
      assert.equal((twin.contenido[key] as string[])?.length, (one.contenido[key] as string[])?.length, one.id);
    }
    assert.notEqual(twin.contenido.titulo, one.contenido.titulo, one.id);
    assert.equal(twin.contenido.idioma, "en", one.id);
  });
});

test("every template is a video that can be made: its texts fit", () => {
  for (const plantilla of LANGS.flatMap((lang) => allPlantillas(lang))) {
    const schema = schemas[`${plantilla.formato}Schema` as `${FormatId}Schema`];
    const made = schema.safeParse({
      ...FORMATS[plantilla.formato].ejemplo,
      ...plantilla.colores,
      idioma: "es",
      ...plantilla.contenido,
      narrador: plantilla.narrador,
      guion: "",
      guias: false,
    });
    assert.ok(made.success, `${plantilla.archivo}: ${made.error}`);
    assert.ok(plantilla.nombre.length <= 26, plantilla.nombre);
  }
});

test("the request to copy asks for the same in both languages", () => {
  for (const plantilla of allPlantillas("en")) {
    const twin = allPlantillas("es").find((one) => one.id === plantilla.id)!;
    const en = buildPrompt(formatIn("en", plantilla.formato), plantilla, "en");
    const es = buildPrompt(formatIn("es", plantilla.formato), twin, "es");
    assert.equal(en.split("\n").length, es.split("\n").length);
    assert.ok(en.includes(`guiones/en/${plantilla.id}.md`) && es.includes(`guiones/${plantilla.id}.md`));
    for (const color of Object.values(plantilla.colores)) assert.ok(en.includes(color) && es.includes(color));
    assert.doesNotMatch(en, /[«»¿¡ñ]|principal|Guion/);
  }
});

test("a figure is written as each language writes it", () => {
  assert.deepEqual([formatNumber(12800), formatNumber(3.5, 1), formatCompact(128000), formatCompact(1.3e6)], ["12.800", "3,5", "128 k", "1,3 M"]);
  assert.deepEqual(
    [formatNumber(12800, 0, "en"), formatNumber(3.5, 1, "en"), formatCompact(128000, 0, "en"), formatCompact(1.3e6, 0, "en"), formatCompact(2e6, 0, "en")],
    ["12,800", "3.5", "128k", "1.3M", "2M"],
  );
});

test("each page says where the other one is", () => {
  assert.equal(pathOf("inicio", "es"), "/");
  assert.equal(pathOf("galeria", "en", "datos"), "/gallery/datos");
  assert.deepEqual(alternates("taller", "en", "coolevolve"), {
    canonical: "/workshop/coolevolve",
    languages: { es: "/taller/coolevolve", en: "/workshop/coolevolve" },
  });
});
