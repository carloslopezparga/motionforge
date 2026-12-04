/** Small helpers shared by the scripts in this folder. */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/** `remotion bundle` output, reused by every render of the same run. */
export const bundleDir = path.join(root, "node_modules", ".cache", "motionforge", "bundle");

const quote = (value) => (/[\s"&|<>^]/.test(value) ? `"${value.replace(/"/g, '\\"')}"` : value);

/** Runs a command, streams its output and stops the script if it fails. */
export const run = (command, args = [], options = {}) => {
  const line = [command, ...args.map(quote)].join(" ");
  const result = spawnSync(line, { cwd: root, stdio: "inherit", shell: true, ...options });
  if (result.status !== 0) {
    console.error(`\nFailed: ${line}`);
    process.exit(result.status ?? 1);
  }
};

export const bundle = ({ reuse = false } = {}) => {
  if (reuse && existsSync(path.join(bundleDir, "index.html"))) return;
  run("npx", ["remotion", "bundle", `--out-dir=${bundleDir}`, "--log=error"]);
};

/** Input props go through a file: quoting JSON for every shell is a trap. */
export const writeProps = (name, props) => {
  const dir = path.join(root, "node_modules", ".cache", "motionforge");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `props-${name}.json`);
  writeFileSync(file, JSON.stringify(props));
  return file;
};

/** Style ids = the files in src/styles, minus the plumbing. */
export const styleIds = () =>
  readdirSync(path.join(root, "src", "styles"))
    .filter((file) => file.endsWith(".ts") && !["index.ts", "types.ts"].includes(file))
    .map((file) => file.replace(/\.ts$/, ""));

/** `--name` → true, `--name=value` → "value", missing → undefined. */
export const readFlag = (name, args = process.argv.slice(2)) => {
  const hit = args.find((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));
  if (!hit) return undefined;
  return hit.includes("=") ? hit.slice(hit.indexOf("=") + 1) : true;
};

export const positional = (args = process.argv.slice(2)) =>
  args.filter((arg) => !arg.startsWith("--"));
