const {chromium}=require("playwright"),fs=require("fs"),sharp=require("sharp");
const password=fs.readFileSync('docs/qa/ADM-WEBSITE/seed-local-staff.mjs','utf8').match(/const password = "([^"]+)/)[1];
(async()=>{
const b=await chromium.launch();
try{
await Promise.all(process.argv.slice(2).map(async port=>{
const p=await b.newPage({reducedMotion:'reduce',baseURL:'http://localhost:'+port, timezoneId:"Africa/Dar_es_Salaam"});
p.setDefaultTimeout(30000);await p.addInitScript(()=>localStorage.setItem('jojo-usafi.reduce-motion','true'));
await p.route('**/*',r=>['localhost','127.0.0.1'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());await p.goto('/admin/sign-in');
await p.locator('input[type=email]').fill('proof.owner@example.test');
await p.locator('input[type=password]').fill(password);
await p.locator('input[type=password]').press('Enter');
await p.waitForURL(u=>!u.pathname.includes('sign-in'));
console.log('signed in',port);
for(const width of [1440,390]){
await p.setViewportSize({width,height:width===390?844:900});
for(const [key,route] of Object.entries({overview:"",orders:"/orders",detail:null,products:"/products",settings:"/more/settings"})){
let url=route===null?null:'/admin'+route;
if(key==='detail'){
if(!fs.existsSync('.a2/order'))fs.writeFileSync('.a2/order',url);
url=fs.readFileSync('.a2/order','utf8');
}
await p.goto(url,{waitUntil:'networkidle'});
await p.evaluate(()=>document.fonts.ready);
await p.waitForTimeout(1400);
const dest='.a2/'+port+'-'+width+key+'.png';
await p.screenshot({path:dest,animations:'disabled'});
console.log(port,width,key,await p.locator('h1').allTextContents());
if(false)for(const ref of ['3101','3102']){
const [a,c]=await Promise.all([dest,dest.replace('3001',ref)].map(x=>sharp(x).removeAlpha().raw().toBuffer()));
let n=0;for(let i=0;i<a.length;i+=3)if(a[i]!=c[i]||a[i+1]!=c[i+1]||a[i+2]!=c[i+2])n++;
console.log(ref,n);
}
}
}
await p.close();
}))
}finally{await b.close()}
})()
