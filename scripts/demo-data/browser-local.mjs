// Requires a local build and loaded local demo. The child server and browser
// can only use the Docker environment prepared in local.mjs.
import {localStaff} from './verify-local.mjs';
import {spawn} from 'node:child_process';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
const url='http://127.0.0.1:3471';
const browser=await chromium.launch({headless:true});
const server=spawn(process.execPath, ['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3471'], {
  env:{...process.env,NEXT_PUBLIC_SITE_URL:url,NEXT_TELEMETRY_DISABLED:'1'},
  windowsHide:true,stdio:['ignore','pipe','ignore'],
});
const ready=new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('Local server timeout')),30000);
  server.once('error',reject);
  server.once('exit',()=>{clearTimeout(timer);reject(new Error('Local server exited'));});
  server.stdout.on('data',chunk=>{
    if(chunk.toString().includes('Ready in')){ clearTimeout(timer); resolve(); }
  });
});
const banner='Demo data is loaded - 260 demo orders. Remove before launch.';
async function login(role){
  const login=await localStaff(role);
  const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
  page.setDefaultTimeout(15000);
  await page.route('**/*',route=>[url,process.env.NEXT_PUBLIC_SUPABASE_URL].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
  await page.goto(url+'/admin/sign-in',{waitUntil:'networkidle'});
  await page.locator('#email').fill(login.email);
  await page.locator('#password').fill(login.password);
  await page.locator('form button[type="submit"]').first().click();
  await page.waitForURL(url+'/admin',{waitUntil:'networkidle'});
  await page.getByText('Order pipeline',{exact:true}).first().waitFor();
  console.log('Signed in',role);
  return page;
}
async function widths(page,name){
  for(const width of [390,430,768,1024,1440,1920,3440]) {
    await page.setViewportSize({width,height:1000});
    await page.evaluate(()=>document.fonts.ready);
    const excess=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(excess<=1,name+' overflow '+width+' +'+excess);
    if(name==='orders') await page.locator('.admin-order-number:visible').first().waitFor();
    if(name==='overview') await page.getByText(banner,{exact:true}).waitFor();
  }
  console.log('7 widths',name);
  await page.setViewportSize({width:1440,height:1000});
}
try {
  await ready;
  const page=await login('owner');
  const body=await page.locator('body').innerText();
  for(const text of [banner,'Daily trend','Best sellers','Stock watch','Deliveries today','Sales by zone','Payment mix'])assert.ok(body.includes(text),text);
  assert.ok(!body.includes('Try again'));
  await page.evaluate(()=>document.fonts.ready);
  let captured=false;
  for(const quality of [84,76,68,60]) {
    const jpg=await page.screenshot({type:'jpeg',quality,fullPage:true,animations:'disabled'});
    console.log('JPEG',jpg.length,quality);
    if(jpg.length<400000){writeFileSync('docs/demo-data/overview-1440.jpg',jpg);captured=true;break;}
  }
  assert.ok(captured,'Could not fit the proof under 400 KB');
  await widths(page,'overview');
  const toggle=page.getByRole('button',{name:'Collapse sidebar'});
  await toggle.focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button',{name:'Expand sidebar'}).waitFor();
  await widths(page,'overview');
  await page.goto(url+'/admin?lang=sw',{waitUntil:'networkidle'});
  await page.getByText(/Data ya majaribio imepakiwa - maagizo 260/).waitFor();
  console.log('SW, reduced motion and keyboard PASS');
  await page.goto(url+'/admin/orders',{waitUntil:'networkidle'});
  const demoLink=page.locator('tr:visible').filter({hasText:'JU-900260'});
  await demoLink.getByText('DEMO',{exact:true}).waitFor();
  assert.equal(await page.locator('tr').filter({hasText:'JU-000001'}).getByText('DEMO',{exact:true}).count(),0);
  await widths(page,'orders');
  await demoLink.locator('a.admin-order-number').click();
  await page.locator('.admin-page-header').getByText('DEMO',{exact:true}).waitFor();
  await page.getByText('Demo data',{exact:false}).first().waitFor();
  await widths(page,'order detail');
  await page.goto(url+'/admin/customers',{waitUntil:'networkidle'});
  assert.equal(await page.locator('.admin-customer-row').getByText('DEMO',{exact:true}).count(),52);
  await widths(page,'customers');
  await page.locator('.admin-customer-row').filter({hasText:'DEMO'}).first().click();
  await page.locator('.admin-page-header').getByText('DEMO',{exact:true}).waitFor();
  await widths(page,'customer detail');
  await page.close();
  for(const role of ['manager','order_staff']) {
    const p=await login(role);
    assert.equal(await p.getByText(banner,{exact:true}).count(),role==='manager'?1:0);
    await p.close();
  }
  console.log('Role checks PASS');
}finally{server.kill();await browser.close()}
