import assert from "node:assert/strict";
import { test } from "node:test";
import { fileName, readOwn, ROOM, writeOwn, type Own } from "../src/galeria/formato/own";

const colores = { colorPrincipal: "#ff5a1f", colorSecundario: "#2a9d8f", fondo: "#0b0b0b" };
const through = (own: Own): Own => {
  const url = new URL("https://example.com/gallery/datos?plantilla=en%2Fdatos");
  writeOwn(own, url.searchParams);
  // As somebody else would open it.
  return readOwn(new URL(url.href).searchParams);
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

test("dropping them leaves the rest of the address alone", () => {
  const query = new URLSearchParams("plantilla=en%2Fdatos&titulo=Hola&subtitulo=&colores=ff5a1f-2a9d8f-0b0b0b&formato=16%3A9");
  writeOwn({}, query);
  assert.equal(query.toString(), "plantilla=en%2Fdatos&formato=16%3A9");
});

test("an address cannot bring anything else", () => {
  assert.equal(readOwn(new URLSearchParams({ titulo: "x".repeat(500) })).titulo?.length, ROOM.titulo);
  assert.equal(readOwn(new URLSearchParams({ subtitulo: "x".repeat(500) })).subtitulo?.length, ROOM.subtitulo);
  for (const colors of ["", "red-green-blue", "ff5a1f-2a9d8f", "ff5a1f-2a9d8f-0b0b0b-ffffff", "ff5a1f-2a9d8f-0b0b0b;", "url(x)-ff5a1f-2a9d8f"]) {
    assert.deepEqual(readOwn(new URLSearchParams({ colores: colors })), {});
  }
});

test("the file takes its name from the title", () => {
  assert.equal(fileName("Mi vídeo,\nen números"), "mi-video-en-numeros");
  assert.equal(fileName("  ¡Año 2027!  "), "ano-2027");
  assert.equal(fileName("東京"), "");
});
