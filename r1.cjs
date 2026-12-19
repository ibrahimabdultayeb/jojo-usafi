const {chromium}=require('playwright'),fs=require('fs');
(async()=>{const b=await chromium.launch(),p=await b.newPage({reducedMotion:'reduce'});
await p.addInitScript(()=>localStorage.setItem('jojo-usafi.locale.v1','en'));
await p.route('**/api/events',r=>r.abort());
await p.goto('http://127.0.0.1:3003/',{timeout:90000});
for(const width of [1280,1440,1920]){
await p.setViewportSize({width,height:width===1280?800:width===1440?900:1080});
await p.waitForTimeout(700);
for(const sel of ['.showroom-hero','.showroom-brands','.need-layout']){
const el=p.locator(sel);await el.evaluate(e=>window.scrollBy({top:e.getBoundingClientRect().top-90,behavior:'instant'}));
await el.evaluate(async e=>{await document.fonts.ready;await Promise.all([...e.querySelectorAll('img')].map(i=>i.decode()))});await p.waitForTimeout(550);
let png=await el.screenshot({animations:'disabled'}),path='r1'+width+sel+'.png';
if(process.argv[2]==='before')fs.writeFileSync(path,png);else console.log(path,png.equals(fs.readFileSync(path)))
}}await b.close()})().catch(e=>{console.error(e);process.exit(1)})