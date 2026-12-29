#!/usr/bin/env node
/**
 * High contrast in Windows swaps the colours of a page for the ones each person has chosen, and takes the
 * backgrounds away. Is what is chosen still seen, and the lines and the bars of the charts?
 *
 *   npm run build && npm run test:contrast
 */
/* global document, getComputedStyle -- what runs inside the page */
import { openSite } from "./site.mjs";

const { site, browser, close } = await openSite();
let failed = 0;

const PAGES = [
  ["/workshop/quant-vol-stack", "backtest"],
  ["/workshop/quant-vol-stack", "precio"],
  ["/workshop/coolevolve", "evoluciona"],
  ["/workshop/job-hunt-copilot", "puntua"],
  ["/workshop/prophero", "cuadra"],
];

const look = (id) => {
  const section = document.querySelector(`section:has(#${id})`);
  const style = (element) => getComputedStyle(element);
  const page = document.body.appendChild(Object.assign(document.createElement("p"), { style: "color: CanvasText; background: Canvas" }));
  const [ink, paper] = [style(page).color, style(page).backgroundColor];
  const behind = (element) => (style(element).backgroundColor.endsWith(", 0)") ? paper : style(element).backgroundColor);
  const wrong = [];
  const on = [...section.querySelectorAll(".mf-choice:has(:checked), [aria-pressed=true]:not(.mf-bar)")];
  const off = [...section.querySelectorAll(".mf-choice:not(:has(:checked), [aria-pressed=true])")];
  if (on.some((a) => off.some((b) => behind(a) === behind(b)))) wrong.push("what is chosen looks like the rest");
  if ([...section.querySelectorAll("input[type=range]")].some((slider) => style(slider).backgroundImage === "none")) wrong.push("a slider without a rail");
  if ([...section.querySelectorAll("svg [stroke='#f2ede6'], svg [stroke='#b5b0a8']")].some((line) => style(line).stroke !== ink)) wrong.push("a line of the colour of the page");
  if ([...section.querySelectorAll(".mf-bar i, .h-1, .h-1 > span")].some((bar) => behind(bar) === paper)) wrong.push("a bar of the colour of the page");
  return wrong;
};

try {
  for (const colorScheme of ["dark", "light"]) {
    for (const [path, id] of PAGES) {
      const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, forcedColors: "active", colorScheme, reducedMotion: "reduce" });
      const page = await context.newPage();
      await page.goto(`${site}${path}#${id}`, { waitUntil: "load" });
      await page.waitForTimeout(1500);
      const wrong = await page.evaluate(look, id);
      if (wrong.length) failed++;
      console.log(`${wrong.length ? "✗" : "✓"} ${path}#${id}, ${colorScheme}${wrong.length ? `: ${wrong.join(", ")}` : ""}`);
      await context.close();
    }
  }
} finally {
  await close();
}
process.exit(failed ? 1 : 0);
