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
import { spawnSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { openSite } from "./site.mjs";

const formats = process.argv.slice(2).length ? process.argv.slice(2) : ["revelado", "datos"];
const FRAMES = [240, 245];
/** What the call to the renderer looks like once built, up to where the change goes. */
const CALL = /licenseKey:"free-license",logLevel:"warn"/;
const TARGET = 'outputTarget:"arraybuffer"';
/** From the darkest part of a frame to the brightest, of 255. With nothing drawn on the background, 0. */
const EMPTY = 40;

const out = mkdtempSync(path.join(tmpdir(), "download-"));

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

const { site, browser, close } = await openSite();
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
      // Without it, a computer without a graphics card gets the recording instead of the live video.
      await page.goto(`${site}/gallery/${format}?modo=3d`);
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
  await close();
}
process.exit(failed ? 1 : 0);
