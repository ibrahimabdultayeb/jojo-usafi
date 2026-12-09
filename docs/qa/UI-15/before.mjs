import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const browser = await chromium.launch();
const page = await browser.newPage({viewport:{width:1440,height:900}});
await page.addInitScript(() => {localStorage.setItem('jojo-usafi.locale.v1','en'); sessionStorage.setItem('jojo-usafi.locale.applied.v1','1');});
await page.goto('http://localhost:3015');
await page.waitForTimeout(3200);
await page.keyboard.press('Escape');
const cart=await page.locator('[data-qa-anchor=cart]').evaluate(el=>({html:el.outerHTML,animations:el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length}));
await page.screenshot({path:'docs/qa/UI-15/before-storefront.jpg',type:'jpeg',quality:50});
await page.route('**/*',async route=>{
 if(route.request().headers()['rsc']==='1' && route.request().url().includes('/shop')) await new Promise(r=>setTimeout(r,2500));
 await route.continue();
});
await page.locator('[data-qa-anchor=nav-shop]').click();
await page.waitForTimeout(350);
await page.screenshot({path:'docs/qa/UI-15/before-navigation.jpg',type:'jpeg',quality:50});
await page.waitForTimeout(3000);
await page.goto('http://localhost:3015/admin/sign-in');
await page.locator('input[name=email]').fill('ui15@example.invalid');
await page.locator('input[name=password]').fill('not-a-real-password');
await page.route('**/admin/sign-in',async route=>{
 if(route.request().method()==='POST') {await new Promise(r=>setTimeout(r,2000)); await route.abort();} else await route.continue();
});
await page.locator('[data-qa-anchor=admin-sign-in-submit]').click();
await page.waitForTimeout(300);
await page.screenshot({path:'docs/qa/UI-15/before-auth.jpg',type:'jpeg',quality:50});
writeFileSync('docs/qa/UI-15/baseline.json',JSON.stringify({cart},null,2));
await browser.close();
