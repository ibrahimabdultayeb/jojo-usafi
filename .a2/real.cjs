const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('fs'),assert=require('node:assert');
const css=fs.readdirSync('.next/static/css').map(f=>fs.readFileSync('.next/static/css/'+f,'utf8')).filter(x=>/admin-button-content|admin-count|lattice|tailwindcss|--admin-dur-done:/.test(x)).join('\n')
const out='docs/qa/ADM-MOTION-A2/';
const html='<style>'+css+'.item{background:var(--admin-raised);padding:7px 16px;border-bottom:1px solid var(--admin-edge)}body{font:16px Arial!important}</style><body class="admin-root"><div class="admin-workspace" id="root"></div></body>';
(async()=>{
const b=await chromium.launch();
try{
for(const width of [390,430,768,819,820,1024,1440,1920,3440])for(const reduce of [false]){
const height=width===390?844:900
const p=await b.newPage({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference'})
p.on('pageerror',e=>console.log('ERROR',e.message))
p.setDefaultTimeout(4000)

await p.setContent(html)
await p.addScriptTag({path:'.a2/dist/proof.js'})
await p.waitForFunction(()=>!!window.act)
const act=k=>p.evaluate(k=>window.act(k),k)
if(width===390)await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate',{rate:4})
await act('sheet')
await p.waitForTimeout(600)
const box=await p.locator('[role=dialog]').boundingBox()
assert.equal(await p.locator('.admin-sheet-grip').isVisible(),width<820)
assert(Math.abs((width<820?box.y+box.height:box.y*2+box.height)-height)<2)
await p.getByRole('button',{name:'Save',exact:true}).focus()
await act('lock')
assert(await p.evaluate(()=>document.activeElement.textContent.includes('Save') && document.activeElement.tagName==='BUTTON'))
await act('lock')
await p.keyboard.press('Escape')
await p.waitForTimeout(350)
console.log(width,'sheet PASS')
if(width!==390){await p.close();continue}
await act('notify')
await p.locator('.admin-toast').hover()
await p.waitForTimeout(4400)
assert.equal(await p.locator('.admin-toast').count(),1)
await p.locator('.admin-toast button').focus()
await p.mouse.move(0,0)
await p.waitForTimeout(4200)
assert.equal(await p.locator('.admin-toast').count(),1)
await p.keyboard.press('Tab')
await p.waitForTimeout(4700)
console.log('after unpause',await p.locator('.admin-toast').count())
assert.equal(await p.locator('.admin-toast').count(),0)
await act('error')
await p.waitForTimeout(4500)
assert.equal(await p.locator('.admin-toast').count(),1)
await p.getByText('Try Again').click()
assert(await p.evaluate(()=>window.retried))
await act('sheet')
await act('lock')
await p.keyboard.press('Escape')
await p.waitForTimeout(350)
assert.equal(await p.locator('[role=dialog]').count(),1)
await act('lock')
await p.keyboard.press('Escape')
await p.waitForTimeout(350)
assert.equal(await p.locator('[role=dialog]').count(),0)
console.log('PASS')
}
}finally{await b.close()}
})()