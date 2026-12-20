// Offline checks for the compiled prototype. No app server, credentials or database.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const url=new URL('../charts.html',import.meta.url)
const path=fileURLToPath(new URL('../../../qa/ADMIN-UI-CHARTS-2/',import.meta.url))
const source=await readFile(url,'utf8')
assert.doesNotMatch(source,/<script[^>]+(?:src|module)|<link .*?stylesheet|<input [^>]*type="date"/)
const errors=new Set()
const browser=await chromium.launch()
const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'no-preference'})
page.setDefaultTimeout(3000)
page.on('pageerror',e=>errors.add(e.message))
page.on('request',req=>{if(!req.url().startsWith('file:'))errors.add(req.url())})
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errors.add(m.text())})
const loc=s=>page.locator('#root '+s)
const attr=(s,name)=>loc(s).getAttribute(name)
const text=s=>loc(s).innerText()
const click=s=>loc(s).click()
const metric=m=>click('#metrics [data-item='+m+']')
const range=r=>click('#ranges [data-item='+r+']')
const wait=ms=>page.waitForTimeout(ms)
const start='[data-trim=start]', end='[data-trim=end]', body='[data-trim=range]'
const point=async s=>{
  const b=await loc(s).boundingBox()
  return [b.x+b.width/2,b.y+b.height/2]
}
const val=async s=>Number(await attr(s,'aria-valuenow'))
async function reset(width=1440) {
  await page.setViewportSize({width,height:width<700?844:1120})
  await page.goto(url.href)
  await loc('#plot').waitFor({state:'attached'})
  await page.mouse.move(1,1)
  await wait(500)
}
async function layout(){
  let count=0
  for(const w of [390,430,768,1024,1440,1920,2560,3440]){
    await reset(w)
    for(const sw of [false,true]){
      if(sw)await click('#lang')
      assert.equal(await page.locator('html').getAttribute('lang'),sw?'sw':'en')
      for(const theme of ['light','dark']){
        await click('#palette [data-item='+theme+']')
        await wait(190)
        assert.equal(await page.locator('html').getAttribute('data-theme'),theme)
        assert.match(await attr(start,'aria-valuetext'),sw?/Desemba/:/December/)
        const failures=await page.evaluate(()=>{
          const fail=[]
          if(document.documentElement.scrollWidth>innerWidth)fail.push('page')
          for(const el of document.querySelectorAll('#root .card,#root .group,#root .mini,#root .stage,#root .range-band,#root header,#root .interval,#root .number,#root .identity')){
            if(el.scrollWidth>el.clientWidth+2)fail.push(el.id||el.className)
          }
          for(const handle of document.querySelectorAll('#root [data-trim]:not([data-trim=range])')){
            const r=handle.getBoundingClientRect()
            if(r.width<43.99||r.height<43.99||r.left<0||r.right>innerWidth)fail.push('grip')
          }
          const ticks=[...document.querySelectorAll('#root .ruler span')].filter(el=>el.offsetWidth)
          if(ticks.some((el,i)=>i&&el.getBoundingClientRect().left<ticks[i-1].getBoundingClientRect().right))fail.push('ruler')
          return fail
        })
        assert.deepEqual(failures,[],w+' '+theme+' '+sw+' '+failures)
        count++
      }
    }
  }
  console.log('Layout combinations',count)
}

async function interrupted(){
  await reset(1440)
  // Reverse a change while the path is still moving. Read in the same frame as
  // the second click and the following frame to catch a restart from the end.
  const result=await page.evaluate(async()=>{
    const bar=()=>document.querySelector('#plot [data-day="2026-12-19"]').getBoundingClientRect().width
    const frame=()=>new Promise(done=>requestAnimationFrame(done))
    const start=bar()
    document.querySelector('#compare').click()
    await new Promise(done=>setTimeout(done,110))
    const midway=bar()
    document.querySelector('#compare').click()
    await frame()
    const retarget=bar()
    await new Promise(done=>setTimeout(done,550))
    return [start,midway,retarget,bar()]
  })
  console.log('Compare reversal',result)
  const [startWidth,midway,resume,finish]=result
  assert.ok(midway>startWidth+1 && midway<49)
  assert.ok(Math.abs(resume-midway)<4 && Math.abs(startWidth-finish)<.1)
  await loc('#plot').focus()
  const before=await loc('#minis .ring').first().boundingBox()
  await page.keyboard.press('Home')
  await wait(120)
  const moving=await loc('#minis .ring').first().boundingBox()
  await wait(400)
  const after=await loc('#minis .ring').first().boundingBox()
  assert.ok(before.x>moving.x && moving.x>after.x)
  await reset(390)
  await click('#lang')
  await click('#palette [data-item=dark]')
  await range('thirty')
  await metric('profit')
  await wait(550)
  const top=(await loc('#plot').boundingBox()).y
  await click('#compare')
  await wait(520)
  const total=await loc('#summary .datum:first-child').boundingBox()
  const best=await loc('#summary .datum:last-child').boundingBox()
  assert.ok(total.y+total.height<=best.y+1)
  assert.ok(Math.abs((await loc('#plot').boundingBox()).y-top)<1)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await range('today')
  await loc(start).press('Home')
  await wait(570)
  assert.equal(await val(start),1)
  assert.equal(await val(end),50)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  console.log('Interrupted motion, mini cursor, full history and Kiswahili summary passed')
}

async function controls(){
  await reset(390)
  assert.equal(await loc('#trim .samples i').count(),50)
  for(const [h,key,n] of [[start,'ArrowLeft',43],[start,'Shift+ArrowLeft',36],[start,'Home',1],
    [start,'End',50],[start,'Home',1],[end,'Home',1],[end,'ArrowRight',2],[end,'Shift+ArrowRight',9],
    [end,'End',50],[start,'ArrowRight',2],[body,'ArrowLeft',1],[body,'ArrowRight',2]]){
    await loc(h).press(key)
    assert.equal(await val(h),n,h+' '+key)
    assert.ok(await val(start)<=await val(end))
  }
  assert.equal(await attr('[data-item=custom]','aria-pressed'),'true')
  await range('week')
  await wait(500)
  await loc(body).press('Shift+ArrowLeft')
  assert.equal(await val(start),37)
  assert.equal(await val(end),43)
  await loc(body).press('End')
  await wait(460)
  const trim=await loc('#trim').boundingBox()
  const [x,y]=await point(body)
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x-trim.width*6/50,y,{steps:6})
  await page.mouse.up()
  assert.equal(await val(start),38)
  assert.equal(await val(end),44)
  assert.equal(await loc('#values tbody tr').count(),7)
  await wait(500)
  const [ex,ey]=await point(end)
  const touch=await page.context().newCDPSession(page)
  for (const [type,dx] of [['touchStart',0],['touchMove',-3],['touchEnd',-3]]) {
    await touch.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:ex+dx*trim.width/50,y:ey}]})
    await wait(50)
  }
  assert.equal(await val(end),41)
  await touch.detach()
  assert.equal(await loc('#values tbody tr').count(),4)
  for (const [name,n] of Object.entries({today:1,last:30,month:20,thirty:30,week:7})){
    await range(name)
    assert.equal(await loc('#values tbody tr').count(),n)
    assert.equal(await attr('#plot','aria-valuemax'),String(n))
    assert.equal(await loc('.mini').count(),4)
    assert.equal(await loc('#stock li').count(),4)
  }
  await metric('profit')
  await loc('#plot').press('Home')
  await loc('#plot').press('ArrowRight')
  await loc('#plot').press('ArrowRight')
  assert.match(await attr('#plot','aria-valuetext'),/Cost unknown.*Not tracked yet/)
  await metric('orders')
  assert.match(await attr('#plot','aria-valuetext'),/16 Dec, 0,/)
  await metric('profit')
  await loc('#plot').press('End')
  assert.match(await attr('#plot','aria-valuetext'),/Today so far/)
  await wait(500)
  const b=await loc('#plot').boundingBox()
  await page.touchscreen.tap(b.x+b.width*4.5/7,b.y+80)
  assert.match(await attr('#plot','aria-valuetext'),/−TSh 72,000/)
  await click('summary')
  assert.ok(await loc('#values').isVisible())
  assert.match(await text('#values'),/Cost unknown/)
  await click('summary')
  const sku=()=>attr('#products li:first-child','data-sku')
  const leader=await sku()
  await click('#ranking [data-item=profit]')
  await wait(460)
  assert.notEqual(await sku(),leader)
  await click('#ranking [data-item=revenue]')
  await wait(460)
  assert.equal(await sku(),leader)
  await reset(768)
  await page.emulateMedia({reducedMotion:'reduce'})
  await wait(110)
  await loc('[data-item=thirty]').evaluate(b=>b.click())
  const fading=await page.evaluate(()=>document.querySelector('.outgoing')?.getAnimations()[0]?.effect.getTiming().duration)
  assert.equal(fading,120)
  await wait(230)
  assert.equal(await page.locator('.outgoing').count(),0)
  await page.emulateMedia({reducedMotion:'no-preference'})
  console.log('Keyboard, grip drag, body drag, touch, presets, day states, rows and reduced fades passed')
}

// Screenshots are taken on the running page. No interpolation of still images.
async function strip(name,trigger){
  const box=await loc('#daily').boundingBox()
  const plot=await loc('#plot').boundingBox()
  const clip={x:Math.floor(box.x),y:Math.floor(box.y),
    width:Math.ceil(box.width),height:Math.ceil(plot.y+plot.height+45-box.y)}
  const frames=[]
  const readings=[]
  const shot=async()=>{
    readings.push(await page.evaluate(()=>{
      const p=document.querySelector('#plot [data-day="2026-12-19"]')
      const at=s=>document.querySelector(s).getBoundingClientRect().x
      return [p?.getBoundingClientRect().width,p?.getBoundingClientRect().height,
        at('[data-trim=start]'),at('#minis .ring'),document.querySelector('#plot .prior')?.getAttribute('opacity')??'off']
    }))
    frames.push(await page.screenshot({clip,type:'png'}))
  }
  await shot()
  const time=Date.now()
  const until=ms=>wait(Math.max(0,ms-(Date.now()-time)))
  await trigger(1)
  await until(137)
  await shot()
  await trigger(2)
  await until(438)
  await shot()
  const index=name==='metric'?1:name==='drag'?2:0
  const values=readings.map(r=>Math.round(100*r[index])/100)
  console.log(name,values)
  assert.equal(new Set(values).size,3,'Missing intermediate geometry for '+name)
  const width=clip.width, height=clip.height, parts=[]
  for (const [i,input] of frames.entries()){
    const left=i*(width+8)
    const label=['0 ms','≈ 150 ms','≈ 450 ms'][i]
    const title=Buffer.from('<svg width="'+width+'" height="38"><text x="17" y="25" font-family="Segoe UI, sans-serif" font-size="17" font-weight="bold" fill="#12233c">'+label+'</text></svg>')
    parts.push({input:title,top:0,left},{input,top:38,left})
  }
  await sharp({create:{width:3*width+16,height:height+38,channels:3,background:'#e8f0ff'}})
    .composite(parts).jpeg({quality:83,mozjpeg:true}).toFile(path+name+'.jpg')
  await wait(230)
}
async function frames(){
  await mkdir(path,{recursive:true})
  await reset()
  const press=sel=>async step=>{if(step===1)await loc(sel).evaluate(el=>el.click())}
  await strip('range',press('[data-item=thirty]'))
  await reset()
  await strip('metric',press('#metrics [data-item=profit]'))
  await reset()
  await strip('compare-off',press('#compare'))
  assert.equal(await loc('#plot .prior').count(),0)
  await strip('compare-on',press('#compare'))
  assert.equal(await loc('#plot .prior').count(),7)
  await reset()
  const [x,y]=await point(start)
  const width=(await loc('#trim').boundingBox()).width
  await page.mouse.move(x,y)
  await page.mouse.down()
  await strip('drag',async step=>{
    await page.mouse.move(x-(step===1?6:14)*width/50,y,{steps:2})
    if(step===2) await page.mouse.up()
  })
  assert.equal(await val(start),30)
  assert.equal(await loc('#values tbody tr').count(),21)
}
try {
  if(!process.argv.includes('--frames-only')){await layout(); await controls(); await interrupted()}
  if(!process.argv.includes('--checks-only'))await frames()
  console.log('Console errors, warnings, unexpected requests', [...errors])
  assert.equal(errors.size,0)
}finally{await browser.close()}
