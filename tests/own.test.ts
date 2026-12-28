import assert from "node:assert/strict";
import { test } from "node:test";
import { FORMATS, FORMAT_IDS, type FormatId } from "../src/formats";
import { asProps, asWritten, FIELDS, figure, type Written } from "../src/galeria/formato/fields";
import { fileName, readOwn, ROOM, writeOwn, type Own } from "../src/galeria/formato/own";
import { SILENT } from "../src/galeria/formato/cues";
import { WORDS } from "../src/galeria/words";
import { createRandom } from "../src/lib/prng";
import { plantillasDe } from "../src/lib/plantillas";
import * as schemas from "../src/remotion/schema";

const colores = { colorPrincipal: "#ff5a1f", colorSecundario: "#2a9d8f", fondo: "#0b0b0b" };
const through = (own: Own, id: FormatId = "revelado"): Own => {
  const url = new URL(`https://example.com/gallery/${id}?plantilla=otra`);
  writeOwn(own, FIELDS[id], url.searchParams);
  // As somebody else would open it.
  return readOwn(new URL(url.href).searchParams, FIELDS[id], SILENT[id].cues);
};

test("a title, a subtitle and three colours survive the trip in a link", () => {
  for (const own of [
    {},
    { titulo: "Mi pueblo,\nen números" },
    { titulo: "50 % más & mejor?\n¡Ya! #1 + 1", subtitulo: "" },
    { subtitulo: "Ñandú, 東京, 🎬", colores },
    { titulo: "", subtitulo: "Solo la línea de abajo", colores },
  ]) {
    assert.deepEqual(through(own), own);
  }
  assert.deepEqual(through({ colores: { ...colores, colorPrincipal: "#FF5A1F" } }), { colores });
});

test("and so does what is the format's own", () => {
  const cases: [FormatId, Written][] = [
    ["maqueta", { rotulo: "CARLOS", direccion: "", lluvia: false }],
    ["maqueta", { lluvia: true }],
    ["producto", { nombre: "Ñ & Co.", logo: "rayo" }],
    ["datos", { datos: ["10", "0", "25.5"], etiquetas: ["A, B", "", "C|D"], unidad: "%", nota: "¡Más!" }],
    ["pasos", { pasos: ["Uno", "Dos & medio", "Tres"], antetitulo: "Así" }],
    ["explotada", { marca: "" }],
    ["boceto", { plano: "SILLA · V2", acabado: "metal" }],
  ];
  for (const [id, campos] of cases) assert.deepEqual(through({ titulo: "Hola", campos }, id), { titulo: "Hola", campos }, id);
});

test("and the beats that have been moved, if the format has them", () => {
  assert.deepEqual(through({ golpes: { titulo: 4.5, cierre: 6.25 } }, "maqueta"), { golpes: { titulo: 4.5, cierre: 6.25 } });
  const read = (golpe: string) => readOwn(new URLSearchParams({ golpe }), [], SILENT.revelado.cues);
  assert.deepEqual(read("titulo-2"), { golpes: { titulo: 2 } });
  for (const golpe of ["rotulo-2", "titulo", "titulo--2", "titulo-NaN", "titulo-1e9", "titulo-999", "__proto__-1", "toString-1"]) {
    assert.deepEqual(read(golpe), {}, golpe);
  }
});

test("dropping them leaves the rest of the address alone", () => {
  const query = new URLSearchParams("plantilla=datos-total&titulo=Hola&subtitulo=&datos=1&datos=2&etiquetas=a&nota=x&colores=ff5a1f-2a9d8f-0b0b0b&golpe=titulo-3&formato=16%3A9");
  writeOwn({}, FIELDS.datos, query);
  assert.equal(query.toString(), "plantilla=datos-total&formato=16%3A9");
});

test("an address cannot bring anything else", () => {
  const read = (query: Record<string, string>, id: FormatId = "revelado") => readOwn(new URLSearchParams(query), FIELDS[id], SILENT[id].cues);
  assert.equal(read({ titulo: "x".repeat(500) }).titulo?.length, ROOM.titulo);
  assert.equal(read({ subtitulo: "x".repeat(500) }).subtitulo?.length, ROOM.subtitulo);
  for (const colors of ["", "red-green-blue", "ff5a1f-2a9d8f", "ff5a1f-2a9d8f-0b0b0b-ffffff", "ff5a1f-2a9d8f-0b0b0b;", "url(x)-ff5a1f-2a9d8f"]) {
    assert.deepEqual(read({ colores: colors }), {});
  }
  // What belongs to another format, a choice that is not one, a list that is too short.
  assert.deepEqual(read({ rotulo: "CARLOS" }, "producto"), {});
  assert.deepEqual(read({ logo: "../../etc" }, "producto"), {});
  assert.deepEqual(read({ datos: "5" }, "datos"), {});
});

test("whatever comes in a link, the video takes it", () => {
  const random = createRandom(7);
  const pick = <T,>(from: readonly T[]): T => from[Math.floor(random() * from.length)];
  const odd = ["", " ", "0", "-3", "1e9", "NaN", "12.800", "9".repeat(40), "x".repeat(200), "<b>", "東京🎬", "\n", "metal", "1", "null"];
  for (const id of FORMAT_IDS) {
    const schema = schemas[`${id}Schema`];
    for (const lang of ["es", "en"] as const) {
      for (const { contenido } of plantillasDe(lang, id)) {
        const content = { ...FORMATS[id].ejemplo, ...contenido };
        const always = { ...FORMATS[id].colores, guion: "", narrador: "epico", idioma: lang, guias: false };
        for (let round = 0; round < 60; round++) {
          const query = new URLSearchParams();
          for (const field of FIELDS[id]) {
            const names = field.kind === "figures" ? [field.name, field.names] : [field.name];
            for (const name of names) for (let n = Math.floor(random() * 11); n > 0; n--) query.append(name, pick(odd));
          }
          const { campos = {} } = readOwn(query, FIELDS[id], SILENT[id].cues);
          const result = schema.safeParse({ ...content, ...always, ...asProps(FIELDS[id], campos, content) });
          assert.ok(result.success, `${id}: ${query} → ${result.error}`);
        }
      }
    }
  }
});

test("the form starts from the template, and changes nothing until somebody writes", () => {
  for (const id of FORMAT_IDS) {
    for (const { contenido } of plantillasDe("es", id)) {
      const content: Record<string, unknown> = { ...FORMATS[id].ejemplo, ...contenido };
      for (const field of FIELDS[id]) {
        const props = asProps([field], asWritten(field, content), content);
        for (const [name, value] of Object.entries(props)) {
          // Figures bring their names along, and take away what was said about the ones before.
          if (field.kind === "figures" && name === "nota") assert.equal(value, "");
          else if (field.kind === "figures" && name === field.names)
            assert.deepEqual((value as string[]).filter(Boolean), content[name]);
          else assert.deepEqual(value, content[name], `${id}.${name}`);
        }
      }
    }
  }
});

test("with another name, a step loses the small line of the one before", () => {
  const content = { pasos: [{ nombre: "Uno", detalle: "a" }, { nombre: "Dos", detalle: "b" }, { nombre: "Tres" }] };
  const steps = (pasos: string[]) => asProps(FIELDS.pasos, { pasos }, content).pasos;
  assert.deepEqual(steps(["Uno", "Otro", "Tres"]), [{ nombre: "Uno", detalle: "a" }, { nombre: "Otro" }, { nombre: "Tres" }]);
  assert.equal(steps(["Uno", " ", "Tres"]), undefined, "two are too few: it keeps the template's");
});

test("a layer with another name is still made of the same", () => {
  const capas = [
    { nombre: "Cristal", detalle: "0,6 mm", tipo: "cristal" },
    { nombre: "Placa", tipo: "placa" },
    { nombre: "Tapa", detalle: "aluminio", tipo: "tapa" },
  ];
  const layers = (names: string[]) => asProps(FIELDS.explotada, { capas: names }, { capas }).capas;
  assert.deepEqual(layers(["Tu app", "", "Tapa", "Una más"]), [{ nombre: "Tu app", tipo: "cristal" }, capas[1], capas[2]]);
});

test("a figure is read however it is written", () => {
  const cases = { "12800": 12800, "12.800": 12800, "12,800": 12800, "1.234.567": 1234567, "1.234,5": 1234.5, "1,234.56": 1234.56 };
  const more = { "3.5": 3.5, "3,5": 3.5, "0,25": 0.25, ".5": 0.5, "3.1416": 3.1416, " 12 800 ": 12800, "": 0, abc: 0, "-4": 0, "1e3": 0 };
  for (const [text, value] of Object.entries({ ...cases, ...more })) assert.equal(figure(text), value, `«${text}»`);
});

test("every field is a parameter of its format, with its name in both languages", () => {
  for (const id of FORMAT_IDS) {
    const known = FORMATS[id].parametros.map((one) => one.nombre);
    for (const field of FIELDS[id]) {
      assert.ok(known.includes(field.name), `${id}.${field.name}`);
      for (const lang of ["es", "en"] as const) {
        assert.ok(field.name in WORDS[lang].propios, `${lang}: ${field.name}`);
        if (field.kind === "choice") for (const option of field.options) assert.ok(option in WORDS[lang].opciones, option);
        if (field.kind === "names" || field.kind === "figures") assert.ok(field.name in WORDS[lang].filas, field.name);
      }
    }
  }
});

test("the file takes its name from the title", () => {
  assert.equal(fileName("Mi vídeo,\nen números"), "mi-video-en-numeros");
  assert.equal(fileName("  ¡Año 2027!  "), "ano-2027");
  assert.equal(fileName("東京"), "");
});
