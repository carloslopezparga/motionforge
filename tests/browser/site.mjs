/**
 * The site as it is published, and a real browser that draws its 3D with the processor, as in CI: the Chrome of the
 * machine (or CHROME_PATH), or with BROWSER=firefox the one of `npx playwright-core install firefox`, which needs a
 * screen for the 3D (`xvfb-run -a`).
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { chromium, firefox } from "playwright-core";

const PORT = 3999;

export const openSite = async () => {
  if (!existsSync(".next/BUILD_ID")) throw new Error("There is no build to test: npm run build");
  const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: "ignore", detached: true });
  const site = `http://localhost:${PORT}`;
  for (let tries = 0; ; tries++) {
    if (await fetch(site).then((answer) => answer.ok, () => false)) break;
    if (tries > 60) throw new Error("The site does not start");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const browser =
    process.env.BROWSER === "firefox"
      ? await firefox.launch({ firefoxUserPrefs: { "webgl.force-enabled": true } })
      : await chromium.launch({
          executablePath: process.env.CHROME_PATH,
          channel: process.env.CHROME_PATH ? undefined : "chrome",
          args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-sandbox"],
        });
  const close = async () => {
    await browser.close();
    process.kill(-server.pid);
  };
  return { site, browser, close };
};
