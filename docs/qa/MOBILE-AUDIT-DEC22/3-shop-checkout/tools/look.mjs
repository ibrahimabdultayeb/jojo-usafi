// Usage: node look.mjs <W>x<H> <tag> [--cart] [--reduced] [--full] <path> [path...]
// Saves <OUT>/look/<tag>-<n>.png (viewport, and -full if asked) and the measurements.
import { launch, phone, go, shot, audit, save } from "./lib.mjs";

const args = process.argv.slice(2);
const [w, h] = args.shift().split("x").map(Number);
const tag = args.shift();
const flags = new Set(args.filter(a => a.startsWith("--")));
const paths = args.filter(a => !a.startsWith("--"));
const cart = flags.has("--bigcart")
  ? ["EP05-A03", "EP05-B02", "EP05-B03", "EP05-C02", "EP20-A09", "EP20-A10", "EP21-A07", "EP09-A07", "EP17-A07", "EP19-A07", "EP10-D05", "EP10-C05", "EP12-A07", "EP02-B06"].map((sku, i) => ({ sku, quantity: i === 0 ? 12 : 1 + (i % 3) }))
  : flags.has("--cart") ? [{ sku: "EP05-A03", quantity: 2 }, { sku: "EP20-A09", quantity: 1 }, { sku: "EP09-A07", quantity: 3 }] : null;

const browser = await launch();
try {
  const page = await phone(browser, [w, h], { reduced: flags.has("--reduced"), cart, lang: flags.has("--sw") ? "sw" : "en", firstVisit: flags.has("--first") });
  const out = {};
  for (const [i, path] of paths.entries()) {
    const res = await go(page, path);
    const key = `${tag}-${i}`;
    await shot(page, "look/" + key);
    if (flags.has("--full")) await shot(page, "look/" + key + "-full", { full: true });
    out[key] = { path, status: res?.status(), ...(await audit(page)) };
    console.log(key, path, res?.status(), "overflowX", out[key].overflowX, "small targets", out[key].smallTargets.length, "small text", out[key].smallText.length, "low contrast", out[key].lowContrast.length, "covered", out[key].covered.length, "cls", out[key].cls, "lcp", out[key].lcp);
  }
  out.log = page.audit;
  save("look/" + tag, out);
  console.log("blocked", page.audit.blocked.length, "console", page.audit.console.length, "pageErrors", page.audit.pageErrors.length);
} finally {
  await browser.close();
}
