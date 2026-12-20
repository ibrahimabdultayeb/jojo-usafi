const fs=require('fs')
let f='.a2/parity.cjs'
let s=fs.readFileSync(f,'utf8').replace('p.setDefaultTimeout(10000)',"p.setDefaultTimeout(30000);await p.addInitScript(()=>localStorage.setItem('jojo-usafi.reduce-motion','true'))").replace('for(const port of process.argv.slice(2)){','await Promise.all(process.argv.slice(2).map(async port=>{').replace('await p.close()\;\n}', 'await p.close();\n}))').replace("if(port==='3001')","if(false)")
fs.writeFileSync('.a2/pair.cjs',s)
f='.a2/snap.cjs'
s=fs.readFileSync(f,'utf8').replace('await step(4000);await step(250);await step(250)',"await p.clock.runFor(4500);await p.waitForTimeout(350);await p.clock.runFor(500);console.log(await p.locator('.admin-toast').evaluateAll(els=>els.map(e=>[e.outerHTML.slice(0,180),e.matches(':hover')])))")
fs.writeFileSync(f,s)