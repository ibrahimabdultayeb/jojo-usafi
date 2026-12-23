// Screenshots the three-per-row grid and the bottom pager, and measures how far each
// page number, icon and plus sits from the centre of its own button.
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "playwright";

const here = path.dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(path.join(here, "..", "index.html")).href + "?app#/shop";
const out = process.argv[2];
if (!out) throw new Error("Pass a folder for the screenshots.");

const browser = await chromium.launch();
for (const [width, height] of [[360, 800], [390, 844], [430, 932]]) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
  await page.goto(url);
  await page.waitForTimeout(700);
  await page.click('.seg button[data-n="3"]');
  await page.waitForTimeout(900);
  await page.screenshot({ path: path.join(out, `grid-${width}.png`) });
  const report = await page.evaluate(() => {
    const off = button => {
      const range = document.createRange();
      range.selectNodeContents(button);
      const icon = button.querySelector("svg");
      const inner = (icon ?? range).getBoundingClientRect(), outer = button.getBoundingClientRect();
      return Math.abs(inner.left + inner.width / 2 - outer.left - outer.width / 2);
    };
    const worst = selector => Math.max(...[...document.querySelectorAll(selector)].map(off)).toFixed(2);
    const cards = [...document.querySelectorAll(".pc")].map(card => card.getBoundingClientRect());
    const pill = document.querySelector(".pg-nums .glide").getBoundingClientRect();
    const current = document.querySelector('.pg-nums [aria-current="page"]').getBoundingClientRect();
    return {
      pageNumbers: worst(".pg-nums button"), rowIcons: worst(".seg button"), plus: worst('[data-act="add"]'),
      pill: Math.abs(pill.left + pill.width / 2 - current.left - current.width / 2).toFixed(2),
      card: `${cards[0].width.toFixed(0)}x${cards[0].height.toFixed(0)}`,
      rowHeightsDiffer: cards.some((c, i) => i % 3 && Math.abs(c.height - cards[i - 1].height) > 0.5),
      clippedPrices: [...document.querySelectorAll(".pc .price")].filter(p => p.getBoundingClientRect().right > p.closest(".pc").getBoundingClientRect().right - 4).length,
    };
  });
  console.log(width, JSON.stringify(report));
  await page.locator(".pager").scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollBy(0, 90));
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(out, `pager-${width}.png`) });
  await page.close();
}
await browser.close();
