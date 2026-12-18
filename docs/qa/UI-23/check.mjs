// Run against a local build backed only by fixture.cjs.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch()
try {
  for (const width of [1440,390,768,1024,1920,430,3440]) {
    const mobile = width < 768
    const sw = [430,1024].includes(width)
    const page = await browser.newPage({viewport:{width,height:mobile?844:720}, hasTouch:mobile})
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort())
    await page.addInitScript(locale=>localStorage.setItem('jojo-usafi.locale.v1',locale),sw?'sw':'en')
    const base='http://127.0.0.1:32824'+(sw?'/sw':'')
    await page.goto(base+'/contact',{waitUntil:'networkidle'})
    const el=s=>page.locator(s)
    const shot=name=>page.screenshot({path:fileURLToPath(new URL(name+'-'+width+'.jpg',import.meta.url)),quality:86})
    const box=s=>el(s).boundingBox()
    const key=k=>page.keyboard.press(k)
    const wait=ms=>page.waitForTimeout(ms)
    const input=el('.search-pill input')
    const trigger=el('[data-qa-anchor=search-toggle]')
    const thumb='.liquid-thumb'
    console.log(width,await page.title(),await box('.search-pill'),await box(thumb))
    await shot('header')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    assert.equal(await el(thumb).isVisible(),!mobile)
    const resting=await box('.search-pill')
    const cart=await box('.showroom-cart-button')
    if(mobile) await trigger.click()
    else await key('/')
    await wait(250)
    assert(await input.evaluate(e=>e===document.activeElement))
    assert.equal((await box('.search-pill')).height,44)
    assert.equal(await input.evaluate(e=>getComputedStyle(e).boxShadow),'none')
    if(!mobile) assert((await box('.search-pill')).width>resting.width)
    assert.deepEqual(await box('.showroom-cart-button'),cart)
    const links=el('.search-categories a')
    assert(await links.count()>=3 && await links.count()<=6)
    await shot('focus')
    await key('ArrowDown')
    assert(await links.first().evaluate(e=>e===document.activeElement))
    await key('ArrowUp')
    await key('/')
    assert.equal(await input.inputValue(),'/')
    await el('.search-pill button').click()
    assert.equal(await input.inputValue(),'')
    await key('Escape')
    assert.equal(await links.count(),0)
    if (mobile) {
      assert(await trigger.evaluate(e=>e===document.activeElement))
      await trigger.click()
      await el('form[role=search] > button').click()
      assert(!await input.isVisible())
    }
    if(width===1440) {
      await page.mouse.move(400,300)
      const scroll=async y=>{await page.evaluate(y=>scrollTo({top:y,behavior:'instant'}),y);await wait(260)}
      await scroll(110)
      console.log('light',await box(thumb),await page.evaluate(()=>[scrollY,document.body.scrollHeight]))
      assert.equal((await box(thumb)).width,6)
      assert.equal((await box(thumb)).height,56)
      await shot('light')
      await wait(1350)
      assert.equal((await box(thumb)).width,3)
      await shot('idle')
      const y=(await box(thumb)).y+28
      await page.mouse.move(width-8,y)
      await wait(220)
      assert.equal((await box(thumb)).width,8)
      await shot('hover')
      await page.mouse.down()
      await page.mouse.move(width-8,710,{steps:6})
      await page.mouse.up()
      await page.mouse.move(400,300)
      await wait(260)
      assert(await el('.liquid-scroll').evaluate(e=>e.hasAttribute('data-dark')))
      assert.equal(await el('.liquid-scroll').evaluate(e=>getComputedStyle(e).boxShadow),'none')
      await shot('footer')
      await key('Home')
      await wait(200)
      assert.equal(await page.evaluate(()=>scrollY),0)
      await page.mouse.click(width-8,500)
      await wait(220)
      assert.equal(await page.evaluate(()=>scrollY),await page.evaluate(()=>Math.min(648,document.documentElement.scrollHeight-innerHeight)))
      await page.emulateMedia({reducedMotion:'reduce'})
      await wait(160)
      assert.equal(await el(thumb).evaluate(e=>getComputedStyle(e).transitionProperty),'none')
    }
    if ([390,1024].includes(width)) {
      if(mobile) await trigger.click()
      await input.fill('lemon')
      await shot('query')
      await key('Enter')
      await page.waitForURL(base+'/shop?q=lemon')
    }
    if(width===768) {
      await input.click()
      const target=await links.first().getAttribute('href')
      await links.first().click()
      await page.waitForURL('http://127.0.0.1:32824'+target)
    }
    await page.close()
  }
} finally {await browser.close()}
