// Quick look: each list as Owner and order staff, List and Board, screenshots in tmp/al2c/smoke.
import { mkdirSync } from "node:fs";
import { base, paths, session, settled } from "./browser.mjs";
mkdirSync("tmp/al2c/smoke", { recursive: true });
const width = Number(process.argv[2] ?? 1440);
for (const role of ["owner", "order_staff"]) {
  const { browser, page } = await session(role, { width, height: 1000 });
  const errors = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("response", r => { if (r.url().includes("/records?")) console.log(role, r.status(), new URL(r.url()).pathname, new URL(r.url()).search.slice(0, 90)); });
  for (const [name, path] of Object.entries(paths)) {
    for (const view of ["list", "board"]) {
      await page.goto(base + path + "?lang=en&view=" + view);
      try { await settled(page); } catch { console.log("no results frame", role, name, view); }
      await page.waitForTimeout(500);
      await page.screenshot({ path: `tmp/al2c/smoke/${role}-${name}-${view}-${width}.png`, fullPage: false });
      console.log(role, name, view, "url", page.url().replace(base, ""));
    }
  }
  console.log(role, "errors", errors);
  await browser.close();
}
