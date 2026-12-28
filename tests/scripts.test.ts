import assert from "node:assert/strict";
import { test } from "node:test";
import { quote } from "../scripts/lib/cli.mjs";
import { parseGuion } from "../scripts/lib/guion-text.mjs";

test("an argument reaches a Windows program as it was written", () => {
  assert.equal(quote("--gl=angle"), "--gl=angle");
  assert.equal(quote("C:\\videos\\uno.mp4"), "C:\\videos\\uno.mp4");
  assert.equal(quote("C:\\mis videos\\uno.mp4"), '"C:\\mis videos\\uno.mp4"');
  // The backslash of a folder must not take the closing quote with it.
  assert.equal(quote("C:\\mis videos\\"), '"C:\\mis videos\\\\"');
  assert.equal(quote('{"titulo":"Hola"}'), '"{\\"titulo\\":\\"Hola\\"}"');
  assert.equal(quote(""), '""');
});

test("a comment in a script is never read aloud", () => {
  const words = (text: string) => parseGuion(text).words.join(" ");
  assert.equal(words("Uno <!-- no --> dos <!-- ni\nesto --> tres"), "Uno dos tres");
  assert.equal(words("Uno <!-- sin cerrar dos tres"), "Uno");
  assert.equal(words("Uno --> dos"), "Uno --> dos");
});
