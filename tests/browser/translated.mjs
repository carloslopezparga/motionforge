#!/usr/bin/env node
/**
 * Does the site still work with the page translated by the browser? The translator changes every text for
 * an element of its own, and React goes on writing in the one that is no longer there: figures that stand
 * still, or a page that breaks when a text has to go. A text that changes has an element to itself.
 *
 *   npm run build && npm run test:translated
 *
 * The same presses on two pages, one of them translated, and both have to say the same.
 */
import { openSite } from "./site.mjs";

const { site, browser, close } = await openSite();
let failed = 0;

const section = (id) => `section:has(#${id})`;
const press = (id, n) => (page) => page.locator(`${section(id)} button`).nth(n).click();
const choose = (id, n) => (page) => page.locator(`${section(id)} .mf-choice`).nth(n).click();
const move = (id, n, key) => async (page) => {
  await page.locator(`${section(id)} input[type=range]`).nth(n).focus();
  await page.keyboard.press(key);
};

/** Where, what has to say the same, and what is pressed. */
const CASES = [
  ["/workshop/job-hunt-copilot", section("puntua"), [press("puntua", 0), press("puntua", 3), press("puntua", 5)]],
  ["/workshop/quant-vol-stack", section("precio"), [press("precio", 1), move("precio", 0, "Home"), move("precio", 1, "Home")]],
  ["/workshop/quant-vol-stack", section("backtest"), [choose("backtest", 1), choose("backtest", 3)]],
  ["/workshop/coolevolve", section("ganador"), [choose("ganador", 1), choose("ganador", 9), move("ganador", 0, "Home")]],
  ["/workshop/coolevolve", section("evoluciona"), [async (page) => { await press("evoluciona", 0)(page); await page.waitForTimeout(6000); }, choose("evoluciona", 1)]],
  ["/workshop/prophero", section("cuadra"), [
    async (page) => { await page.locator(`${section("cuadra")} input`).nth(2).fill("1"); },
    async (page) => { await page.locator(`${section("cuadra")} button`).last().click(); },
  ]],
  ["/workshop/coolevolve?modo=3d", ".mf-bench", [(page) => page.locator(".mf-bench .mf-tool").first().click(), (page) => page.locator(".mf-bench .mf-tool").first().click()]],
  ["/gallery/datos?modo=video", "main", [(page) => page.locator('[role="radio"]').nth(1).click(), (page) => page.locator('[role="radio"]').nth(2).click()]],
];

const says = async (page, selector) =>
  (await page.locator(selector).evaluateAll((all) => all.map((element) => element.textContent).join(" "))).replace(/\s+/g, " ").trim();

/** What each page says, as soon as they agree on something new. A slow machine gets there later; a text that was left behind, never. */
const both = async (plain, translated, selector, before) => {
  const until = Date.now() + 20_000;
  for (;;) {
    const [one, other] = [await says(plain, selector), await says(translated, selector)];
    if ((one === other && one !== before) || Date.now() > until) return [one, other];
    await plain.waitForTimeout(500);
  }
};

/** Whether they say the same; if not, where they part. */
const same = (one, other) => {
  if (one === other) return true;
  const at = [...one].findIndex((letter, i) => letter !== other[i]);
  console.log(`  «…${one.slice(Math.max(0, at - 30), at + 40)}…», and translated «…${other.slice(Math.max(0, at - 30), at + 40)}…»`);
  return false;
};

const open = async (path, translated) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce" });
  if (translated) await context.addInitScript({ path: "tests/browser/translator.js" });
  const page = await context.newPage();
  page.setDefaultTimeout(60_000);
  page.on("pageerror", (error) => {
    failed++;
    console.log(`✗ ${path}${translated ? ", translated" : ""}: ${error.message.split("\n")[0]}`);
  });
  await page.goto(`${site}${path}`, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  return page;
};

try {
  for (const [path, selector, steps] of CASES) {
    const [plain, translated] = [await open(path, false), await open(path, true)];
    if ((await translated.locator("font").count()) < 20) throw new Error("The translator did nothing");
    const [first, second] = await both(plain, translated, selector);
    let before = first;
    let good = same(first, second);
    for (const step of steps) {
      for (const page of [plain, translated]) {
        await page.bringToFront();
        await step(page);
        await page.waitForTimeout(700);
      }
      const [one, other] = await both(plain, translated, selector, before);
      if (one === before) throw new Error(`${path}: a step of the test changes nothing on the page`);
      good = same(one, other) && good;
      before = one;
    }
    if (!good) failed++;
    console.log(`${good ? "✓" : "✗"} ${path}, ${selector}: the same after ${steps.length} presses`);
    await plain.context().close();
    await translated.context().close();
  }
} finally {
  await close();
}
process.exit(failed ? 1 : 0);
