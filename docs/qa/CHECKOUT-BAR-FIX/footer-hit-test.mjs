// T4. Walk back up from the last footer row so the auto-hiding dock is visible.
// Coordinates on a rounded corner outside the painted button must still hit
// the bar. Inside the curve, require the actual control (or one of its children).
import assert from "node:assert/strict";

export async function checkFooter(page, selector, required) {
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }));
  await page.waitForTimeout(350);
  const result = await page.evaluate(async (selector) => {
    const footer = document.querySelector("footer");
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const visible = el => el && el.getBoundingClientRect().height && getComputedStyle(el).visibility === "visible";
    let positions = 0, points = 0, frames = 0;
    const faults = [];
    const check = () => {
      frames++;
      const bars = [...document.querySelectorAll('[data-checkout-bar], [data-pdp-bar], [data-qa="mobile-dock"]')].filter(visible);
      if (bars.length > 1) faults.push("multiple active bars");
      const bar = bars.find(el => el.matches(selector));
      if (!bar) return;
      positions++;
      const controls = [...bar.querySelectorAll("button, a")].filter(visible);
      if (!controls.length) faults.push("bar without actions");
      for (const control of controls) {
        const { left, top, right, bottom, width, height } = control.getBoundingClientRect();
        const midX = left + width / 2, midY = top + height / 2;
        const inset = Math.ceil(Math.min(width, height) * 0.15) + 1;
        function sample(x, y, owner) {
          const hit = document.elementFromPoint(x, y);
          points++;
          if (!owner.contains(hit) && faults.length < 5) {
            faults.push({ scrollY, x, y, hit: hit?.closest("a,button")?.tagName, footer: footer.contains(hit) });
          }
        }
        sample(midX, midY, control);
        for (const x of [left + 2, right - 2]) sample(x, midY, control);
        for (const y of [top + 2, bottom - 2]) sample(midX, y, control);
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
          sample(midX + dx * (width / 2 - 2), midY + dy * (height / 2 - 2), bar);
          sample(midX + dx * (width / 2 - inset), midY + dy * (height / 2 - inset), control);
        }
      }
    };
    for (;;) {
      await frame();
      await frame();
      check();
      if (scrollY <= 0 || footer.getBoundingClientRect().top > innerHeight) break;
      const previous = scrollY;
      window.scrollBy({ top: -16, behavior: "instant" });
      if (scrollY >= previous) throw new Error("Cannot scroll away from footer");
    }
    return { positions, points, frames, faults };
  }, selector);
  assert.deepEqual(result.faults, [], selector + " intercepted a tap");
  if (required) assert.ok(result.points > 0, selector + " was never sampled");
  return result;
}
