// Run from the repo root on local Supabase, with one production server on 3002.
// node docs/qa/ADM-NAV-SPEED/speed.cjs label [cycles=7] [one-width]
// The first cycle warms each route and is excluded. No browser network interception.
const fs = require('node:fs');
const {
  chromium
} = require("playwright");
const [label, cycles = "7", only] = process.argv.slice(2);
const dir = 'tmp/navSpeed/';
if (!/^[a-z0-9_-]+$/i.test(label || '') || process.env.NEXT_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:54321') throw Error('Provide a run label and use local Supabase');
fs.mkdirSync(dir, {
  recursive: true
});
const baseURL = 'http://127.0.0.1:3002';
const paths = ['/admin', '/admin/more/analytics'];
const actions = ['range', 'stage', 'journey', 'orders', 'products'];

// Install before hydration. Timestamp only the event that actually selects a destination.
function observe() {
  const heading = () => document.querySelector("main h1");
  const visible = e => e?.checkVisibility({
    opacityProperty: true,
    visibilityProperty: true
  }) && e.getClientRects().length > 0;
  function measure(event) {
    const trial = window.trial;
    if (!trial || trial.started) return;
    const el = event.target.closest('a,button,select,[role=option]');
    if (!el) return;
    const range = trial.action === 'range';
    if (range && !(el.matches("select") ? event.type === 'change' && el.value === '30d' : el.innerText.trim() === '30 days')) return;
    if (!range && el.getAttribute('href') !== trial.dest) return;
    trial.started = performance.now();
    const title = heading()?.innerText;
    const route = document.querySelector("main .admin-route-content");
    const pressed = document.querySelector("main header [aria-pressed=true]");
    function frame() {
      const h = heading();
      const matches = location.pathname + location.search === trial.dest;
      if (matches && trial.url == null) trial.url = performance.now() - trial.started;
      const landed = matches && visible(h) && (range || h.innerText !== title);
      if (!trial.signal) {
        let signal;
        if (range && pressed?.ariaPressed === 'false') signal = 'selection';else if (range && document.querySelector('main header select')?.value === '30d') signal = 'selection';else if (route && Number(getComputedStyle(route).opacity) < 0.999) signal = 'dim';else if (visible(document.querySelector('.admin-loading-center,.admin-route-shapes,.admin-order-skeleton'))) signal = 'loader';else if (!visible(h)) signal = 'outgoing';else if (landed) signal = 'destination';
        if (signal) {
          trial.signal = signal;
          trial.feedback = performance.now() - trial.started;
        }
      }
      if (landed) {
        trial.commit = performance.now() - trial.started;
        trial.done = true;
      } else if (performance.now() - trial.started >= 6000) trial.done = true;else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener('click', measure, true);
  window.addEventListener('change', measure, true);
}
async function run(b, w, state) {
  const file = dir + label + w + '.json';
  if (fs.existsSync(file)) throw Error('Use a fresh label');
  const p = await b.newPage({
    baseURL,
    viewport: {
      width: w,
      height: w === 390 ? 844 : 900
    },
    hasTouch: w === 390,
    isMobile: w === 390,
    storageState: state
  });
  await p.addInitScript(observe);
  p.setDefaultTimeout(15000);
  const results = [];
  for (let round = 0; round <= Number(cycles); round++) {
    for (const [k, action] of actions.entries()) {
      await p.goto(paths[k === 2 ? 1 : 0], {
        waitUntil: 'domcontentloaded'
      });
      await p.waitForSelector('main h1');
      await p.waitForFunction(() => Array.from(document.querySelectorAll('main button,main a')).some(e => Object.keys(e).some(k => k.startsWith('__reactProps'))));
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(950);
      let dest = '/admin?range=30d';
      let click;
      if (k === 0) {
        if (w === 1440) click = () => p.getByRole('button', {
          name: '30 days',
          exact: true
        }).first().click();else if (await p.locator('main header [role=combobox]:visible').count()) {
          await p.locator('main header [role=combobox]:visible').first().click();
          click = () => p.getByRole('option', {
            name: '30 days',
            exact: true
          }).click();
        } else click = () => p.locator('main header select:visible').first().selectOption('30d');
      } else {
        const a = p.locator(['', 'main a[href^="/admin/orders?stage="]', 'main a[href*="website-journey"]', 'a[href="/admin/orders"]', 'a[href="/admin/products"]'][k]).filter({
          visible: true
        }).first();
        dest = await a.getAttribute('href');
        click = () => a.click();
      }
      await p.evaluate(data => {
        window.trial = data;
      }, {
        round,
        action,
        dest
      });
      await click();
      await p.waitForFunction(() => window.trial?.done, null, {
        timeout: 13000
      });
      const r = await p.evaluate(() => window.trial);
      results.push(r);
      console.log(label, w, round, action, Math.round(r.feedback ?? -1), Math.round(r.url ?? -1), Math.round(r.commit ?? -1), r.signal);
      fs.writeFileSync(file, JSON.stringify(results));
    }
  }
  await p.close();
}
;
(async () => {
  const b = await chromium.launch({
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
  });
  try {
    const p = await b.newPage({
      baseURL
    });
    await p.goto('/admin/sign-in');
    await p.waitForTimeout(900);
    await p.locator('input[type=email]').fill('proof.owner@example.test');
    await p.locator('input[type=password]').fill(fs.readFileSync('docs/qa/ADM-WEBSITE/seed-local-staff.mjs', 'utf8').match(/const password = "([^"]+)/)[1]);
    await p.locator('button[type=submit]').click();
    await p.waitForURL(/\/admin(?!\/sign-in)/);
    const state = await p.context().storageState();
    await p.close();
    for (const w of only ? [+only] : [1440, 390]) await run(b, w, state);
  } finally {
    await b.close();
  }
})().catch(e => {
  console.error(e.name, e.message.slice(0, 230));
  process.exitCode = 1;
});
