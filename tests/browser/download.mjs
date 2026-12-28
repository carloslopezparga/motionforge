#!/usr/bin/env node
/**
 * Does "Download the video" give a video? Asked to a real Chrome, of the site as it is published:
 *
 *   npm run build && npm run test:download                 # revelado and datos
 *   npm run test:download -- maqueta pasos                 # other formats
 *
 * It presses the button, keeps the file and looks at its frames, twice for each format: for whoever
 * asks the system for less motion, the file came out black once, and nothing else on the page was wrong.
 *
 * Drawing the 270 frames without a graphics card takes several minutes, so the page is served with one
 * change: the renderer is asked for the last ones only, and smaller. If that line is written in another
 * way some day, the test says so.
 */
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";

const PORT = 3999;
const formats = process.argv.slice(2).length ? process.argv.slice(2) : ["revelado", "datos"];
const FRAMES = [240, 245];
/** What the call to the renderer looks like once built, up to where the change goes. */
const CALL = /licenseKey:"free-license",logLevel:"warn"/;
const TARGET = 'outputTarget:"arraybuffer"';
/** From the darkest part of a frame to the brightest, of 255. With nothing drawn on the background, 0. */
const EMPTY = 40;

if (!existsSync(".next/BUILD_ID")) throw new Error("There is no build to test: npm run build");
const out = mkdtempSync(path.join(tmpdir(), "download-"));
const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: "ignore", detached: true });
const site = `http://localhost:${PORT}`;
for (let tries = 0; ; tries++) {
  if (await fetch(site).then((answer) => answer.ok, () => false)) break;
  if (tries > 60) throw new Error("The site does not start");
  await new Promise((resolve) => setTimeout(resolve, 500));
}

/** How much there is between the darkest and the brightest part of each frame of a file. */
const contrast = (file) => {
  const size = 16;
  const { stdout, status, stderr } = spawnSync(
    "npx",
    // Remotion's own ffmpeg, which is always there: it only writes raw pixels as pictures in a row.
    ["remotion", "ffmpeg", "-v", "error", "-i", file, "-vf", `scale=${size}:${size}`, "-c:v", "rawvideo", "-pix_fmt", "gray", "-f", "image2pipe", "-"],
    { maxBuffer: 1 << 26 },
  );
  if (status !== 0) throw new Error(`ffmpeg: ${stderr}`);
  const frames = [];
  for (let at = 0; at + size * size <= stdout.length; at += size * size) {
    const frame = stdout.subarray(at, at + size * size);
    frames.push(Math.max(...frame) - Math.min(...frame));
  }
  return frames;
};

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  channel: process.env.CHROME_PATH ? undefined : "chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
});
let failed = 0;
try {
  for (const format of formats) {
    for (const reducedMotion of ["no-preference", "reduce"]) {
      const context = await browser.newContext({ reducedMotion, acceptDownloads: true });
      const page = await context.newPage();
      page.setDefaultTimeout(300_000);
      let changed = false;
      await page.route("**/*.js", async (route) => {
        const response = await route.fetch();
        let body = await response.text();
        if (CALL.test(body) && body.includes(TARGET)) {
          body = body.replace(TARGET, `frameRange:[${FRAMES}],scale:0.4,${TARGET}`);
          changed = true;
        }
        await route.fulfill({ response, body });
      });
      const started = Date.now();
      await page.goto(`${site}/gallery/${format}`);
      const button = page.getByRole("button", { name: "Download the video", exact: true });
      const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
      const file = path.join(out, `${format}-${reducedMotion}.mp4`);
      await download.saveAs(file);
      if (!changed) throw new Error("The call to the renderer is not where this test looks for it (src/galeria/formato/Export.tsx)");
      const frames = contrast(file);
      const good = frames.length === FRAMES[1] - FRAMES[0] + 1 && frames.every((value) => value > EMPTY);
      if (!good) failed++;
      console.log(
        `${good ? "✓" : "✗"} ${format}, ${reducedMotion === "reduce" ? "less motion" : "as it comes"}: ${frames.length} frames, contrast ${frames.join(" ")} (${Math.round((Date.now() - started) / 1000)} s)`,
      );
      await context.close();
    }
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}
process.exit(failed ? 1 : 0);
