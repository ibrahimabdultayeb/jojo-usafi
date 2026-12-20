/**
 * From repo root: node docs/qa/MOB-UX-R2-LAPTOP/parity.mjs 2abeebc 3002 32183 tmp/r2p/node_modules/base
 * Arguments: baseline commit, candidate port, baseline port, baseline Git checkout.
 * Build each clean revision separately with npm run build and identical local
 * Supabase (127.0.0.1:54321) variables. Serve with npx next start -p PORT.
 * Keep the baseline out of the candidate TypeScript include tree during build.
 * Requires installed Playwright Chromium and sharp. No DB writes or order submit.
 * Prints JSON lines. Optional EVIDENCE_DIR saves small full-length JPGs.
 * Optional PARITY_ONLY is a comma-separated list of case IDs, e.g. 1440-en-shop.
 * A nonzero difference needs review, even when a repeat also differs.
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import sharp from 'sharp'

const [revision, candidate, baseline, checkout] = process.argv.slice(2)
assert(checkout && /^[a-f0-9]{7,40}$/i.test(revision) && candidate !== baseline,
  'Expected baseline SHA, candidate port, baseline port and baseline checkout')
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim()
const sha = git('.', 'rev-parse', '--verify', revision + '^{commit}')
assert.equal(git(checkout, 'rev-parse', 'HEAD'), sha)
assert.equal(git(checkout, 'status', '--porcelain', '--untracked-files=no'), '')
const roots = [checkout, '.']
const urls = [baseline, candidate].map((port, i) => {
  assert(/^\d+$/.test(port) && +port > 0 && +port < 65536)
  return { baseURL: 'http://127.0.0.1:' + port,
    id: readFileSync(join(roots[i], '.next', 'BUILD_ID'), 'utf8').trim() }
})
const output = process.env.EVIDENCE_DIR
if (output) mkdirSync(output, { recursive: true })
const surfaces = {
  home: '/', shop: '/shop', pdp: '/product/multix-multipurpose-detergent-blue-fresh-5lt',
  drawer: '/shop', checkout: '/checkout', contact: '/contact',
}
const sizes = [[1280,800,'en'], [1440,900,'en'], [1920,1080,'en'], [1440,900,'sw']]
const delay = ms => new Promise(resolve => setTimeout(resolve, ms))

async function open(browser, target, width, height) {
  const page = await browser.newPage({ baseURL: target.baseURL, viewport: { width, height },
    reducedMotion: 'no-preference', deviceScaleFactor: 1 })
  await page.route('**/*', route => {
    const req = route.request()
    return req.method() === 'GET' && new URL(req.url()).hostname === '127.0.0.1'
      ? route.continue() : route.abort()
  })
  await page.addInitScript(() => {
    window.motionLog = []
    for (const type of ['transitionrun','animationstart']) {
      addEventListener(type, e => {
        if (e.target.matches('.cart-count-feedback,.glide-select__label,article')) {
          window.motionLog.push(e.animationName || e.propertyName)
        }
      }, true)
    }
  })
  return page
}

async function visit(page, target, locale, name, path) {
  if (['drawer','checkout','contact'].includes(name)) await page.evaluate(() => localStorage.setItem(
    'jojo-usafi.cart.v1', JSON.stringify([{ sku: 'EP01-D02', quantity: 1 }])))
  const response = await page.goto((locale === 'sw' ? '/sw' : '') + path, { timeout: 60000 })
  assert.equal(response.status(), 200)
  assert((await response.text()).includes(target.id), 'Wrong build on port ' + target.baseURL)
  await page.waitForSelector('h1')
  await page.evaluate(() => document.fonts.ready)
  await delay(850)
  await page.keyboard.press('Escape')
  await delay(500)
  // Trigger each once-only IntersectionObserver reveal before comparing the
  // full grid. A single tall capture can otherwise catch cards mid-stagger.
  if (name === 'shop' || name === 'drawer') {
    await page.evaluate(async () => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      for (let y = 0; y < document.documentElement.scrollHeight; y += Math.floor(innerHeight * .8)) {
        scrollTo({ top: y, behavior: 'instant' })
        await frame()
        await frame()
      }
      scrollTo({ top: 0, behavior: 'instant' })
    })
    await delay(750)
  }
  if (name === 'drawer') {
    await page.click('[data-qa-anchor="cart"]')
    await page.waitForSelector('.slide-over-panel:visible')
    await delay(1000)
  }
  if (name === 'checkout') await page.waitForSelector('#zoneSlug:visible')
  if (name === 'shop') assert(await page.locator('article').count() > 24)
  if (['drawer','contact','checkout'].includes(name)) await page.waitForSelector('.cart-count-feedback:visible')
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager'
    await Promise.allSettled([...document.images].map(img => img.decode()))
  })
  await delay(1250)
  return page.evaluate(() => ({
    title: document.querySelector('h1').innerText, lang: document.documentElement.lang,
    cards: document.querySelectorAll('article').length,
    labels: [...document.querySelectorAll('.glide-select__label')].map(el => el.innerText),
    motion: window.motionLog.splice(0).sort()
  }))
}

async function capture(pages, fullPage = true) {
  return Promise.all(pages.map(page => page.screenshot({ fullPage, timeout: 60000 })))
}

// Compare original 8-bit RGB pixels, never the evidence thumbnails.
async function compare(pair, repeat) {
  const images = await Promise.all([...pair, ...(repeat || [])].map(png =>
    sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true })))
  const { width, height } = images[0].info
  for (const { info } of images) assert(info.width === width && info.height === height, 'Geometry mismatch')
  const [a,b,c,d] = images.map(img => img.data)
  let oldRepeat = 0, newRepeat = 0, cross = 0, stable = 0
  let minY = height, maxY = -1
  const diff = (x,y,i) => x[i] !== y[i] || x[i+1] !== y[i+1] || x[i+2] !== y[i+2]
  for (let i = 0; i < a.length; i += 3) {
    const oldMoves = c && diff(a,c,i), newMoves = d && diff(b,d,i)
    if (oldMoves) oldRepeat++
    if (newMoves) newRepeat++
    if (!diff(a,b,i)) continue
    cross++
    const y = Math.floor(i / 3 / width)
    minY = Math.min(y,minY)
    maxY = y
    if (!oldMoves && !newMoves) stable++
  }
  return { cross, oldRepeat, newRepeat, stable, rows: cross ? [minY,maxY] : [] }
}

async function save(png, file) {
  for (const width of [640,480,320]) for (const quality of [65,40,20,10]) {
    const jpg = await sharp(png).resize({ width }).jpeg({ quality }).toBuffer()
    if (jpg.length < 150000) return writeFileSync(join(output, file + '.jpg'), jpg)
  }
  throw Error('Evidence exceeds size cap')
}

const browser = await chromium.launch()
let failed = false
const pending = new Set(process.env.PARITY_ONLY?.split(',') || [])
try {
  console.log(JSON.stringify({ sha, candidate: git('.', 'rev-parse', 'HEAD'), chromium: browser.version() }))
  for (const [width,height,locale] of sizes) {
    const pages = await Promise.all(urls.map(t => open(browser,t,width,height)))
    const only = process.env.PARITY_ONLY?.split(',')
    if (only) await Promise.all(pages.map(p => p.goto(locale === 'sw' ? '/sw' : '/')))
    for (const [name,path] of Object.entries(surfaces)) {
      if (locale === 'sw' && !['home','shop'].includes(name)) continue
      const id = [width,locale,name].join('-')
      if (only && !only.includes(id)) continue
      pending.delete(id)
      const state = await Promise.all(pages.map((p,i) => visit(p,urls[i],locale,name,path)))
      const load = state.map(({motion}) => motion)
      const [before, after] = state.map(({motion,...content}) => content)
      assert.deepEqual(before, after, id + ' content mismatch')
      // The first full-height resize can reveal offscreen AnimatedList cards.
      // Exercise that resize too, keeping the transition/replay listener active.
      if (name !== 'home') {
        await capture(pages)
        await delay(950)
      }
      const firstView = await capture(pages,false)
      const pair = await capture(pages)
      await delay(650)
      const full = await compare(pair,await capture(pages))
      await delay(500)
      const lastView = await capture(pages,false)
      const viewport = await compare(firstView, lastView)
      const settled = await compare(lastView)
      const events = await Promise.all(pages.map(p => p.evaluate(() => window.motionLog.splice(0))))
      await Promise.all(pages.map(p => p.addStyleTag({ content:
        '*,*::before,*::after{transition-duration:0s!important;transition-delay:0s!important}' })))
      await delay(450)
      const off = await compare(await capture(pages))
      console.log(JSON.stringify({ id, ...full, viewport: viewport.cross, viewportRows: viewport.rows,
        viewRepeats: [viewport.oldRepeat, viewport.newRepeat], settled: settled.cross,
        transitionsOff: off.cross, offRows: off.rows, events, load }))
      if (load.some(log => log.some(name => !['cart-count-pop','gs-swap'].includes(name))) ||
          full.cross || settled.cross || viewport.cross || off.cross || events.some(e => e.length)) failed = true
      if (output) await Promise.all(pair.map((png,i) => save(png,id+(i ? '-new' : '-old'))))
    }
    await Promise.all(pages.map(p => p.context().close()))
  }
} finally { await browser.close() }
// Differences (including Home motion) require human review.
assert.equal(pending.size, 0, "Unknown case ID")
if (failed) process.exitCode = 2
