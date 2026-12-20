const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('fs'),assert=require('node:assert');
const css=fs.readdirSync('.next/static/css').map(f=>fs.readFileSync('.next/static/css/'+f,'utf8')).filter(x=>/admin-button-content|admin-count|lattice|tailwindcss|--admin-dur-done:/.test(x)).join('\n')
const out='docs/qa/ADM-MOTION-A2/';
const html='<style>'+css+fs.readFileSync('src/components/admin/motion/feedback-motion.css','utf8')+'.item{background:var(--admin-raised);padding:7px 16px;border-bottom:1px solid var(--admin-edge)}body{font:16px Arial!important}</style><body class="admin-root"><div class="admin-workspace" id="root"></div></body>';
(async()=>{
const b=await chromium.launch();
try{
for(const width of [390,1440])for(const reduce of [false,true]){
const height=width===390?844:900
const p=await b.newPage({viewport:{width,height},reducedMotion:reduce?'reduce':'no-preference'})
p.on('pageerror',e=>console.log('ERROR',e.message))
p.setDefaultTimeout(4000)
await p.clock.install({time:new Date('2026-01-01T00:00:00Z')})
await p.clock.pauseAt(new Date('2026-01-01T00:00:01Z'))
await p.setContent(html)
await p.addScriptTag({path:'.a2/dist/proof.js'})
await p.waitForFunction(()=>!!window.act,null,{polling:50})
const act=k=>p.evaluate(k=>window.act(k),k)
const step=async n=>{await p.clock.runFor(n);await p.evaluate(()=>{document.body.offsetHeight;for(const a of document.getAnimations()){a.pause();a.at??=performance.now();a.currentTime=performance.now()-a.at;if(a.currentTime>=a.effect.getComputedTiming().endTime)a.finish()}})}
await step(1);await step(700)
const left=width/2-160;
let start=0
async function strip(name,clip,action,move){
 const frames=[]
 await action()
 let last=0
 for(const ms of [0,60,120,200,400]){
 if(move)await move(ms)
 await step(ms-last)
 last=ms
 const input=await p.screenshot({clip})
 frames.push({input,left:(clip.width+2)*frames.length,top:0})
 }
 const dest=out+width+'-'+(reduce?'reduced':'full')+'-'+name+'.jpg'
 const result=await sharp({create:{width:5*clip.width+8,height:clip.height,channels:3,background:'#555'}}).composite(frames).jpeg({quality:85}).toFile(dest)
 console.log(dest,result.size,new Set(frames.map(x=>x.input.toString('base64'))).size)
 assert(result.size<150000)
 await step(500)
}
const button={x:left-5,y:18,width:330,height:62}
const save=p.getByRole('button',{name:'Save Changes'})
await save.focus()
const focused=async()=>assert(await save.evaluate(el=>document.activeElement===el&&!el.disabled))
await strip('busy',button,()=>act('busy'))
await focused()
await p.keyboard.press('Enter')
assert.equal(await p.evaluate(()=>window.clicks||0),0)
assert(await p.getByRole('button',{name:'Save Changes'}).isDisabled())
await strip('done',button,()=>act('done'))
assert(await p.getByRole('button',{name:'Save Changes'}).isEnabled())
await focused();await strip('failed',button,()=>act('failed'))
await focused();await strip('toast',{x:width===390?10:width-390,y:height-(width===390?151:96),width:370,height:80},()=>act('notify'))
await strip('range-filter',{x:left-4,y:78,width:328,height:144},()=>act('range'))
const row=await p.locator('ul').last().boundingBox()
await strip('remove',{x:left-4,y:Math.floor(row.y)-3,width:328,height:130},async()=>{await act('remove');assert.equal(await p.locator('[aria-hidden=true][inert][data-exiting]').count(),2)})
assert.equal(await p.locator('tr').count(),2)
await p.locator('.admin-button').first().focus()
await act('sheet');await step(1);await step(450);await step(100)
const grip=await p.locator('.admin-sheet-grip').boundingBox()
const box=await p.locator('[role=dialog]').boundingBox()
const clip={x:left-10,y:Math.floor(box.y)-8,width:340,height:Math.min(220,height-Math.floor(box.y)+8)}
if(grip){
 start=grip.y+10
 await p.mouse.move(width/2,start);await p.mouse.down()
 await strip('swipe',clip,async()=>{},async ms=>{
 if(ms<=120)await p.mouse.move(width/2,start+ms)
 if(ms===120)await p.mouse.up()
 })
}else{
 await strip('desktop-close',clip,()=>p.keyboard.press('Escape'))
}
assert.equal(await p.locator('[role=dialog]').count(),0)
assert(await p.evaluate(()=>document.activeElement.classList.contains('admin-button')))
await p.close()
}
}finally{await b.close()}
})()



