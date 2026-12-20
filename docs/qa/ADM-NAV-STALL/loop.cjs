// From the repo root after Use-LocalSupabase.ps1, local staff seed and next start:
// node docs/qa/ADM-NAV-STALL/loop.cjs LABEL [commit-wait-ms] [attempts] [port]
// Use LABEL off for the saved preference. A fresh output directory is required.
// Logs only route paths, request states, timings and outcomes. Never stores credentials.
const fs = require('fs'),
  {
    chromium
  } = require('playwright'),
  dir = 'tmp/navStall/' + process.argv[2] + '/',
  baseURL = 'http://127.0.0.1:' + Number(process.argv[5] || 3002);
if (process.env.NEXT_PUBLIC_SUPABASE_URL !== 'http://127.0.0.1:54321') throw Error('local only');
if (!/^[a-z0-9_-]+$/i.test(process.argv[2] || '') || fs.existsSync(dir)) throw Error('Use a unique alphanumeric run label');
fs.mkdirSync(dir, {
  recursive: true
});
let session;
const wait = n => new Promise(r => setTimeout(r, n)),
  paths = ['/admin', '/admin/more/analytics', '/admin/more/analytics/website-journey'];
async function open(b, w, red = false) {
  const p = await b.newPage({
    baseURL,
    viewport: {
      width: w,
      height: w === 390 ? 844 : 900
    },
    hasTouch: w === 390,
    isMobile: w === 390,
    reducedMotion: red ? 'reduce' : 'no-preference',
    storageState: session
  });
  p.on("pageerror", e => console.log("browser error", e.name));
  if (!session) {
    await p.goto('/admin/sign-in');
    await wait(800);
    await p.locator('input[type=email]').fill('proof.owner@example.test');
    await p.locator('input[type=password]').fill(fs.readFileSync('docs/qa/ADM-WEBSITE/seed-local-staff.mjs', 'utf8').match(/const password = "([^"]+)/)[1]);
    await p.locator('button[type=submit]').click();
    await p.waitForURL(/\/admin(?!\/sign-in)/);
    session = await p.context().storageState();
  }
  return p;
}
const tag = process.argv[2],
  limit = +process.argv[3] || 3000,
  N = +process.argv[4] || 50;
async function run(b, w) {
  let p,
    arr = [],
    row,
    retries = 0;
  for (let i = arr.length; i < N; i++) {
    // Range, filtered orders, Reports to Journey, Orders and Products.
    const k = i % 5,
      url = paths[k === 2 ? 1 : 0];
    if (!p) {
      p = await open(b, w);
      p.setDefaultTimeout(9000);
      await p.addInitScript(off => {
        if (off) localStorage.setItem("jojo-usafi.reduce-motion", "true");
      }, tag === 'off');
      const map = new Map();
      p.on("request", r => {
        if (row && r.resourceType() === 'fetch') {
          let h = r.headers(),
            u = new URL(r.url()),
            v = {
              path: u.pathname,
              type: h['next-action'] ? 'action' : h['next-router-prefetch'] ? 'prefetch' : h.rsc ? 'rsc' : 'other',
              status: 0,
              end: 'pending'
            };
          map.set(r, v);
          row.req.push(v);
        }
      });
      p.on("response", r => {
        let v = map.get(r.request());
        if (v) v.status = r.status();
      });
      for (let e of ['requestfinished', 'requestfailed']) p.on(e, r => {
        let v = map.get(r);
        if (v) v.end = r.failure()?.errorText || 'done';
      });
    }
    row = null;
    if (p.url() === "about:blank" || new URL(p.url()).pathname !== url || new URL(p.url()).search) await p.goto(url, {
      waitUntil: "domcontentloaded",
      timeout: 30000
    });
    await p.waitForFunction(() => document.querySelector("main h1") && Array.from(document.querySelectorAll("main button,main a")).some(e => Object.keys(e).some(k => k.startsWith("__reactProps"))));
    await p.waitForTimeout(240);
    await p.evaluate(() => {
      window.stamp = true;
    });
    row = {
      i,
      k,
      w,
      req: []
    };
    const t = Date.now();
    let target;
    if (k === 0) {
      target = '/admin?range=30d';
      const btn = p.getByRole('button', {
        name: '30 days',
        exact: true
      }).first();
      if (w > 600) await btn.click();
      else if (await p.locator('main header [role=combobox]:visible').count()) {
        await p.locator('main header [role=combobox]:visible').first().click();
        await p.getByRole('option', {
          name: '30 days',
          exact: true
        }).click();
      } else await p.locator('main header select:visible').first().selectOption('30d');
    } else {
      const a = p.locator(['', 'main a[href^="/admin/orders?stage="]', 'main a[href*="website-journey"]', 'a[href="/admin/orders"],.admin-bottom-nav a[href="/admin/orders"]', 'a[href="/admin/products"],.admin-bottom-nav a[href="/admin/products"]'][k]).filter({
        visible: true
      }).first();
      if (!(await a.count())) {
        if (++retries > 5) throw Error("Missing setup link at " + w + " attempt " + i);
        await p.close();
        p = null;
        i--;
        continue;
      }
      target = await a.getAttribute("href");
      await a.click();
    }
    const u = new URL(target, baseURL);
    const dest = u.pathname + u.search;
    row.dest = dest;
    await p.waitForFunction(dest => location.pathname + location.search === dest && document.querySelector("main h1"), dest, {
      timeout: limit,
      polling: 40
    }).catch(() => {});
    const result = await p.evaluate(dest => ({
      ok: location.pathname + location.search === dest && !!document.querySelector("main h1"),
      same: !!window.stamp
    }), dest);
    Object.assign(row, result, {
      ms: Date.now() - t
    });
    await wait(90);
    arr.push(row);
    fs.writeFileSync(dir + tag + w + '.json', JSON.stringify(arr));
    if (!row.ok || i % 10 === 9) console.log(w, i, row.ok, row.ms, row.req.filter(r => r.type === 'rsc').map(r => r.status + ' ' + r.end).join(',').slice(0, 90));
    if (!row.ok) await p.goto('/admin', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
  }
  if (p) await p.close();
  const commits = arr.filter(x => x.ok && x.same).length;
  console.log(tag, w, commits + "/" + N, "same-document commits");
  if (commits !== N) process.exitCode = 1;
}

(async () => {
  const b = await chromium.launch({
    args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']
  });
  const a = await open(b, 1440);
  await a.close();
  await Promise.all([1440, 390].map(w => run(b, w)));
  await b.close();
})().catch(e => {
  console.log(e.name);
  process.exit(1);
});
