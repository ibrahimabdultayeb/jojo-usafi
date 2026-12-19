// Local production build only. Start fixture.cjs before building with the loopback fixture URL.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'

const browser = await chromium.launch()
const origin = 'http://127.0.0.2:3001'
try {
  for (const lang of ['en','sw']) for (const width of [1440,390]) {
    const mobile = width === 390
    const page = await browser.newPage({
      viewport:{width,height:mobile?844:960},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',
    })
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('**/*', route=>{
      const req=route.request()
      return req.method()==='GET' && [origin,'http://127.0.0.1:32823'].includes(new URL(req.url()).origin)
        ? route.continue() : route.abort()
    })
    await page.addInitScript(locale=>localStorage.setItem('jojo-usafi.locale.v1',locale),lang)
    const shop=origin+(lang==='sw'?'/sw':'')+'/shop'
    const el=s=>page.locator(s)
    const input=el('.search-pill input')
    const cards=el('main article')
    const tabs=el('[data-qa-anchor=shop-filters] [role=radio]')
    const chip=el('main a[aria-label][href$="/shop"]')
    const open=async()=>{
      if(mobile) await el('[data-qa-anchor=search-toggle]').tap()
      else await input.click()
    }
    const shot=async name=>{
      await page.waitForTimeout(480)
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      const bytes=await page.screenshot({path:fileURLToPath(new URL(name+'-'+lang+'-'+width+'.jpg',import.meta.url)),quality:82})
      assert(bytes.length<1000000)
    }
    async function count(n) {
      await page.waitForFunction(n=>document.querySelectorAll('main article').length===n,n)
    }
    async function restored(){
      await page.waitForURL(shop)
      await count(95)
      assert.equal(await chip.count(),0)
      await page.waitForFunction(()=>document.querySelector('.search-pill input').value==='')
    }
    async function soapy(){
      await open()
      await input.fill('soapy')
      await input.press('Enter')
      await page.waitForURL(shop+'?q=soapy')
      await count(2)
      await chip.waitFor()
    }
    console.log(lang,width)
    await page.goto(shop,{waitUntil:'networkidle'})
    assert.equal(await cards.count(),95,'Expected a fresh local fixture build')
    for (const word of ['kipekee','distinctive']) {
      await page.goto(shop+'?q='+word)
      assert.equal(await cards.count(),1)
      assert(await el('main a[href*="handwash"]').count()>0)
    }
    await page.goto(shop+'?q=sabuni',{waitUntil:'networkidle'})
    console.log(await page.title(),await cards.count(),await chip.count())
    assert(await cards.count()>0)
    assert(await el('main a[href*="handwash"]').count()>0)
    await shot('sabuni')
    await chip.press('Enter')
    await restored()
    await soapy()
    await shot('soapy')
    await open()
    assert.equal(await input.inputValue(),'soapy')
    const x=el('.search-pill button')
    if(mobile) await x.tap()
    else await x.press('Enter')
    await restored()
    await shot('cleared')
    await soapy()
    if(mobile) await tabs.first().tap()
    else await tabs.first().press('Space')
    await restored()
    await open()
    const links=el('.search-categories a')
    await links.first().waitFor()
    const labels=await links.allTextContents()
    assert.deepEqual(labels,(await tabs.allTextContents()).slice(1))
    const kitchen=el('.search-categories a[href$="?need=kitchen"]')
    assert.equal(await kitchen.getAttribute('href'),new URL(shop).pathname+'?need=kitchen')
    const kitchenLabel=await kitchen.innerText()
    await shot('categories')
    await kitchen.click()
    await page.waitForURL(shop+'?need=kitchen')
    await cards.first().waitFor()
    assert.equal(await el('[data-qa-anchor=shop-filters] [aria-checked=true]').innerText(),kitchenLabel)
    console.log('Kitchen',await cards.count(),labels)
    for(const query of ['dawa ya choo','DeTeRgEnT','quack']){
      await page.goto(shop+'?q='+encodeURIComponent(query))
      await cards.first().waitFor()
      console.log(query,await cards.count())
    }
    await page.goto(shop+'?q=soapy&category=laundry-care')
    await chip.waitFor()
    await count(0)
    await tabs.first().click()
    await restored()
    assert.deepEqual(errors,[])
    await page.close()
  }
} finally {await browser.close()}
