/**
 * Runs tests/*.test.ts with the test runner of Node: `npm test`, or `npm test -- score` for one of them.
 * esbuild puts each test and what it imports in one file first, because `src/` is written for a bundler.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";

const only = process.argv.slice(2);
const tests = readdirSync("tests")
  .filter((file) => file.endsWith(".test.ts") && (only.length === 0 || only.some((name) => file.startsWith(name))))
  .map((file) => join("tests", file));
if (tests.length === 0) {
  console.error("No hay pruebas con ese nombre.");
  process.exit(1);
}

const out = mkdtempSync(join(tmpdir(), "motionforge-tests-"));
await build({ entryPoints: tests, outdir: out, bundle: true, platform: "node", format: "esm", outExtension: { ".js": ".mjs" }, logLevel: "error" });
const files = readdirSync(out).map((file) => join(out, file));
const { status } = spawnSync(process.execPath, ["--test", ...files], { stdio: "inherit" });
rmSync(out, { recursive: true, force: true });
process.exit(status ?? 1);
