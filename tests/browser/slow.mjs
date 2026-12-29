#!/usr/bin/env node
/**
 * What does a computer without a graphics card get? A remote desktop, for instance: there each frame of
 * the 3D takes a second, and meanwhile the page does not even scroll. Asked to a real Chrome that draws
 * with the processor, of the site as it is published:
 *
 *   npm run build && npm run test:slow
 */
import { openSite } from "./site.mjs";

/* global document, performance, requestAnimationFrame -- what runs inside the page */

/** Under this, the page is a slideshow. */
const SMOOTH = 30;

const { site, browser, close } = await openSite();
const failures = [];
const check = (what, good, seen = "") => {
  console.log(`${good ? "✓" : "✗"} ${what}${seen === "" ? "" : `: ${seen}`}`);
  if (!good) failures.push(what);
};

const open = async (path) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  page.setDefaultTimeout(90_000);
  page.on("pageerror", (error) => check(`${path} has no errors`, false, error.message));
  await page.goto(`${site}${path}`);
  return page;
};

/** Frames a second that the page has free, over two seconds. */
const smoothness = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const start = performance.now();
        let frames = 0;
        const count = () => {
          frames += 1;
          if (performance.now() - start < 2000) requestAnimationFrame(count);
          else resolve(Math.round((frames * 1000) / (performance.now() - start)));
        };
        requestAnimationFrame(count);
      }),
  );

/** It takes a few seconds to find out that it is slow, and to finish the frame it was drawing. */
const smooth = async (what, page) => {
  const seen = [];
  for (const start = Date.now(); Date.now() - start < 60_000; ) {
    seen.push(await smoothness(page));
    if (seen.at(-1) >= SMOOTH) break;
  }
  check(what, seen.at(-1) >= SMOOTH, `${seen.join(", ")} frames a second`);
};

try {
  {
    const page = await open("/gallery/revelado");
    const started = Date.now();
    const clip = page.locator("figure video");
    await clip.waitFor();
    check("a format gives its recording", true, `after ${Math.round((Date.now() - started) / 1000)} s`);
    await page.waitForFunction(() => document.querySelector("figure video")?.currentTime > 0.2);
    await smooth("and the page answers", page);
    await page.getByRole("button", { name: "Draw it here anyway" }).click();
    await page.locator("canvas").first().waitFor();
    await page.getByText("Loading the 3D…").waitFor({ state: "hidden" });
    await smooth("live again for whoever asks, and it waits standing still", page);
    check("with the form for a title of one's own", await page.getByLabel("Title", { exact: true }).isVisible());
    await page.context().close();
  }
  {
    const page = await open("/gallery/revelado?titulo=Hola%20Marta");
    await page.locator("canvas").first().waitFor();
    await page.getByText("Loading the 3D…").waitFor({ state: "hidden" });
    await smooth("with somebody's own title it stands still, and the page answers", page);
    check("and it is not changed for the recording", (await page.locator("figure video").count()) === 0);
    await page.context().close();
  }
  {
    const page = await open("/en");
    // The recording if the title is still coming in; if it is there already, the last picture.
    const given = page.locator('.mf-stage[data-mode="video"], .mf-stage[data-mode="poster"]');
    await given.waitFor();
    await smooth(`the home page gives its ${await given.getAttribute("data-mode")}`, page);
    await page.context().close();
  }
  {
    const page = await open("/gallery/revelado?modo=3d");
    await page.locator("canvas").first().waitFor();
    await page.waitForTimeout(15_000);
    check("?modo=3d insists", (await page.locator("figure video").count()) === 0);
    await page.context().close();
  }
} finally {
  await close();
}
process.exit(failures.length ? 1 : 0);
