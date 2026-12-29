/** Small helpers shared by the scripts in this folder. */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * WebGL backend of the headless browser. `angle` uses the graphics card; on a
 * machine without one (a cloud session, CI) set MF_GL=swangle and renders go
 * through SwiftShader: slower, same pixels. remotion.config.ts reads the same
 * variable, and MF_BROWSER (an installed Chrome) the same way.
 */
export const GL = process.env.MF_GL || "angle";

/** Options for the renderer's Node API, matching remotion.config.ts. */
export const rendererOptions = () => ({
  chromiumOptions: { gl: GL },
  ...(process.env.MF_BROWSER ? { browserExecutable: process.env.MF_BROWSER } : {}),
});

/** `remotion bundle` output, reused by every render of the same run. */
export const bundleDir = path.join(root, "node_modules", ".cache", "motionforge", "bundle");

/** For cmd.exe. A backslash only counts right before a quote, and there it has to be doubled. */
export const quote = (value) =>
  value === "" || /[\s"&|<>^]/.test(value) ? `"${value.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1")}"` : value;

/**
 * How a command is started. On Windows `npx` is a script that only cmd.exe
 * can open, so it goes as one line with quotes. Anywhere else there is no
 * shell in between, and every argument arrives as it was written.
 */
const started = (command, args, options) => {
  const line = [command, ...args].map(quote).join(" ");
  const how = process.platform === "win32" ? [line, { ...options, shell: true }] : [command, args, options];
  return { line, how };
};

/** What to say of a command that has failed. The one of a render has a usual suspect. */
export const failure = (line, args) =>
  `\nFailed: ${line}` +
  (args[0] === "remotion" && GL === "angle"
    ? "\n\nIs it about WebGL? This computer may have no graphics card (a cloud machine, a remote desktop)." +
      "\nSet MF_GL=swangle in its environment and try again: slower, same pixels."
    : "");

/** Runs a command, streams its output and stops the script if it fails. */
export const run = (command, args = [], options = {}) => {
  const { line, how } = started(command, args, { cwd: root, stdio: "inherit", ...options });
  const result = spawnSync(...how);
  if (result.status !== 0) {
    console.error(failure(line, args));
    process.exit(result.status ?? 1);
  }
};

/**
 * Like `run`, but hands the output back as well as showing it and leaves the
 * verdict to the caller: `{ status, output, line }`.
 */
export const runCaptured = (command, args = []) =>
  new Promise((resolve) => {
    const { line, how } = started(command, args, { cwd: root, stdio: ["inherit", "pipe", "pipe"] });
    const child = spawn(...how);
    let output = "";
    const tee = (stream) => (chunk) => {
      output += chunk;
      stream.write(chunk);
    };
    child.stdout.on("data", tee(process.stdout));
    child.stderr.on("data", tee(process.stderr));
    child.on("close", (status) => resolve({ status: status ?? 1, output, line }));
  });

/**
 * What a render prints when the graphics card dropped the WebGL context: the
 * message of <ContextGuard> (src/remotion/lib) and three.js's own.
 */
export const CONTEXT_LOST = /WebGL context lost|WebGLRenderer: Context Lost/i;

export const bundle = ({ reuse = false } = {}) => {
  if (reuse && existsSync(path.join(bundleDir, "index.html"))) return;
  run("npx", ["remotion", "bundle", `--out-dir=${bundleDir}`, "--log=error"]);
};

/** `en/datos` → `en-datos`: a script in a folder, as the name of one file. */
export const flatName = (name) => name.replaceAll("/", "-");

/** Input props go through a file: quoting JSON for every shell is a trap. */
export const writeProps = (name, props) => {
  const dir = path.join(root, "node_modules", ".cache", "motionforge");
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `props-${flatName(name)}.json`);
  writeFileSync(file, JSON.stringify(props));
  return file;
};

/** Format ids = the files in src/formats, minus the plumbing. */
export const formatIds = () =>
  readdirSync(path.join(root, "src", "formats"))
    .filter(
      (file) =>
        file.endsWith(".ts") &&
        !["index.ts", "types.ts", "palette.ts", "prompt.ts"].includes(file),
    )
    .map((file) => file.replace(/\.ts$/, ""));

/** "producto" → "Producto" (9:16) or "ProductoHorizontal" (16:9). */
export const compositionId = (id, horizontal = false) =>
  `${id.charAt(0).toUpperCase()}${id.slice(1)}${horizontal ? "Horizontal" : ""}`;

/**
 * ffmpeg for encoding. The one on the PATH if there is one (the voice scripts
 * already need it); otherwise the copy that ships with Remotion.
 */
let systemFfmpeg;
export const ffmpeg = (args, options = {}) => {
  if (systemFfmpeg === undefined) {
    systemFfmpeg = hasSystemFfmpeg();
  }
  if (systemFfmpeg) run("ffmpeg", ["-hide_banner", "-loglevel", "error", ...args], options);
  else run("npx", ["remotion", "ffmpeg", "-hide_banner", "-loglevel", "error", ...args], options);
};

/** true when a real ffmpeg (with every filter) is installed. */
export const hasSystemFfmpeg = () =>
  spawnSync("ffmpeg -version", { stdio: "ignore", shell: true }).status === 0;

/** Render scale of the final quality: every frame is drawn at twice the size. */
export const MASTER_SCALE = 2;

/** `--name` → true, `--name=value` → "value", missing → undefined. */
export const readFlag = (name, args = process.argv.slice(2)) => {
  const hit = args.find((arg) => arg === `--${name}` || arg.startsWith(`--${name}=`));
  if (!hit) return undefined;
  return hit.includes("=") ? hit.slice(hit.indexOf("=") + 1) : true;
};

export const positional = (args = process.argv.slice(2)) =>
  args.filter((arg) => !arg.startsWith("--"));
