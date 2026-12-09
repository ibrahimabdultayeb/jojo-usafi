import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

// Never load credentials, log headers/bodies, reuse a signed-in profile or submit an order.
const base = new URL(process.env.QA02_BASE || 'http://localhost:3018');
const out = resolve(process.env.QA02_OUT || dirname(fileURLToPath(import.meta.url)));
const widths = (process.env.QA02_WIDTHS || '390,1440').split(',').map(Number);
const locales = (process.env.QA02_LOCALES || 'en,sw').split(',');
if (widths.some(w => !Number.isInteger(w) || w < 320) || locales.some(l => !['en','sw'].includes(l))) throw Error('Invalid matrix');
const result = { schema: 1, timestamp: new Date().toISOString(), commit: execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(), base: base.origin, widths, locales,
  safety: 'Fresh signed-out contexts; ALL non-GET/HEAD/OPTIONS requests aborted (including read-only quote POST). No form submission, external navigation or order action.',
  methodology: '50ms snapshots; completion = expected assertion plus 500ms request/semantic quiet, max 12s; loaders resampled 3.1s later. Timing is browser automation observation, not paint instrumentation. CLS excludes recent input; raw shift also retained. Repeated product cards inventoried, representative controls exercised.',
  actions: [], inventory: [], links: [], blocked: [], ratings: [], fatal: [] };
await mkdir(out,{recursive:true});
let saving=Promise.resolve();
const persist = () => { const data=JSON.stringify(result,null,2)+'\n'; saving=saving.then(()=>writeFile(resolve(out,'results.json'),data));return saving; };
// Allow only the reviewed, STABLE quote RPC through its exact generated action ID.
// Source changes fail closed until this audit allowlist is reviewed again.
const reviewed = {
  'src/lib/commerce/actions.ts':'043068fb56463dff6354c16d8ca7d526bde1b92a',
  'src/lib/commerce/checkout.ts':'58a83e097fcc2694947ac27606b36e253efab80a',
  'supabase/migrations/20260909140000_commerce.sql':'144045a4c1ea1d38de26cc16fd9def84bf57fc5f'
};
const quoteReviewed=Object.entries(reviewed).every(([file,hash])=>execFileSync('git',['hash-object',file],{encoding:'utf8'}).trim()===hash);
const manifest=JSON.parse(await readFile('.next/server/server-reference-manifest.json','utf8'));
const quoteId=quoteReviewed?Object.entries(manifest.node).find(([,v])=>v.exportedName==='quoteAction')?.[0]:null;
result.safety='Fresh signed-out contexts; all non-read requests blocked except exact reviewed quoteAction (STABLE jojo_quote_order). No order submission or external navigation; exact reviewed read-only tracking action also allowed.';
const trackId=quoteReviewed?Object.entries(manifest.node).find(([,v])=>v.exportedName==='trackOrderAction')?.[0]:null;
result.quoteReadEnabled=Boolean(quoteId);
result.allowedTrackingReads=0;
result.allowedQuoteReads=0;
const browser = await chromium.launch({headless:true});
let pictures = 0;
const checkedLinks = new Map();
function safeURL(url) { const u = new URL(url,base); return u.origin === base.origin ? u.pathname+u.search : u.origin+u.pathname; }
function monitor() {
  window.__qa02 = { cls:0, raw:0 };
  new PerformanceObserver(list => { for (const e of list.getEntries()) { window.__qa02.raw += e.value; if(!e.hadRecentInput) window.__qa02.cls += e.value; } }).observe({type:'layout-shift', buffered:true});
}
function snapshot() {
  const visible = el => { const r=el.getBoundingClientRect(); const s=getComputedStyle(el); return r.width>0 && r.height>0 && s.visibility!=='hidden' && s.display!=='none' && Number(s.opacity)>0; };
  const brief = el => el ? (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0,110) : '';
  const loaders = [...document.querySelectorAll('.action-spinner,.lattice-loader,[class~="animate-spin"],[class~="animate-pulse"]')].filter(visible).filter(el=>!el.parentElement.closest('.action-spinner,.lattice-loader')).map(el=>{
    const r=el.getBoundingClientRect(), parent=el.closest('button,a,[role="status"],main') || document.body, p=parent.getBoundingClientRect();
    return {kind:el.className,host:brief(parent),x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2),
      viewportOffset:{x:Math.round(r.x+r.width/2-innerWidth/2),y:Math.round(r.y+r.height/2-innerHeight/2)},
      contentOffset:{x:Math.round(r.x+r.width/2-p.x-p.width/2),y:Math.round(r.y+r.height/2-p.y-p.height/2)},
      hostTag:parent.tagName, animating:el.getAnimations({subtree:true}).some(a=>a.playState==='running')};
  });
  return {timeOrigin:performance.timeOrigin,motion:[...document.querySelectorAll('dialog,.slide-over-panel')].map(el=>[el.getAttribute('data-entered'),getComputedStyle(el).transform]),url:location.pathname+location.search,text:document.body.innerText.slice(0,18000),
    fields:[...document.querySelectorAll('input:not([type=hidden]),textarea,select')].map(el=>({name:el.name,value:el.value,checked:el.checked})),
    states:[...document.querySelectorAll('[aria-expanded],[aria-checked],[aria-selected],[aria-busy]')].map(el=>[brief(el),el.getAttribute('aria-expanded'),el.getAttribute('aria-checked'),el.getAttribute('aria-selected'),el.getAttribute('aria-busy')]),
    cart:localStorage.getItem('jojo-usafi.cart.v1'),focus:brief(document.activeElement),focusTag:document.activeElement?.tagName,
    dialog:!!document.querySelector('[role=dialog],dialog[open]'),focusInDialog:!!document.activeElement?.closest('[role=dialog],dialog[open]'),
    scroll:{x:scrollX,y:scrollY},cls:window.__qa02?.cls||0,rawShift:window.__qa02?.raw||0,
    horizontalOverflow:Math.max(0,document.documentElement.scrollWidth-innerWidth),loaders,
    heading:[...document.querySelectorAll('h1')].map(brief)};
}
const fingerprint = s => JSON.stringify([s.url,s.text,s.fields,s.states,s.cart,s.dialog,s.focus,s.motion]);
async function run(width,locale) {
  const context = await browser.newContext({viewport:{width,height:900},reducedMotion:'no-preference',serviceWorkers:'block'});
  await context.addInitScript(monitor);
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const errors=[], failed=[], http=[], pending=new Set();
  let sequence=0;
  let lastNetwork=Date.now();
  await context.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    const readQuote=req.method()==='POST' && quoteId && req.headers()['next-action']===quoteId && u.origin===base.origin && /^\/(sw\/)?checkout$/.test(u.pathname);
    if(readQuote){result.allowedQuoteReads++;return route.continue();}
    const readTrack=req.method()==='POST'&&trackId&&req.headers()['next-action']===trackId&&u.origin===base.origin&&/^\/(sw\/)?track-order$/.test(u.pathname);
    if(readTrack){result.allowedTrackingReads++;return route.continue();}
    if (!['GET','HEAD','OPTIONS'].includes(req.method()) || (u.origin===base.origin && /^\/(api|admin)(\/|$)/.test(u.pathname))) {
      result.blocked.push({locale,width,url:safeURL(req.url()),method:req.method(),reason:'read-only guard'});
      return route.abort('blockedbyclient');
    }
    if(req.isNavigationRequest() && u.origin!==base.origin) return route.abort('blockedbyclient');
    return route.continue();
  });
  page.on('console',m=>{if(m.type()==='error') errors.push(m.text().slice(0,500));});
  page.on('pageerror',e=>errors.push(e.message.slice(0,500)));
  page.on('request',r=>{pending.add(r);lastNetwork=Date.now();});
  page.on('requestfinished',r=>{pending.delete(r);lastNetwork=Date.now();});
  page.on('requestfailed',r=>{pending.delete(r);lastNetwork=Date.now();failed.push({url:safeURL(r.url()),error:r.failure()?.errorText});});
  page.on('response',r=>{if(r.status()>=400) http.push({url:safeURL(r.url()),status:r.status()});});
  const path = s => (locale==='sw'?'/sw':'')+(s==='/' ? (locale==='sw'?'':'/') : s);
  const snap = () => page.evaluate(snapshot);
  async function action(flow,name,expected,fn,check,{scrollExpected=false,double=false}={}) {
    const initial = await snap().catch(()=>null);
    const start=Date.now(), e0=errors.length,f0=failed.length,h0=http.length,b0=result.blocked.length;
    let first=null,complete=null,actual=null,exception=null,asserted=false,stable=Date.now(),last='',loaderSamples=[];
    let actionDone=false;
    const operation=Promise.resolve().then(fn).catch(e=>{exception=e.message.slice(0,1800);}).finally(()=>{actionDone=true;});
    const deadline=start+12000;
    while(Date.now()<deadline) {
      try {
        actual=await snap();
        const fp=fingerprint(actual);
        if(first===null && (!initial || fp!==fingerprint(initial) || actual.loaders.length)) first=Date.now()-start;
        if(fp!==last){last=fp;stable=Date.now();}
        if(actual.loaders.length && loaderSamples.length<12) loaderSamples.push({ms:Date.now()-start,loaders:actual.loaders});
        asserted=check ? Boolean(await check(actual,initial)) : false;
        if(actionDone && (asserted || exception) && Date.now()-stable>=500 && (!pending.size || Date.now()-lastNetwork>1500)) {complete=Date.now()-start;break;}
      } catch { /* navigation may replace the execution context */ }
      await page.waitForTimeout(50);
    }
    await operation;
    await page.waitForTimeout(3100);
    actual=await snap().catch(()=>actual);
    const flags=[];
    const offCentre=loaderSamples.flatMap(s=>s.loaders).filter(l=>l.hostTag==='BUTTON' && Math.hypot(l.contentOffset.x,l.contentOffset.y)>12);
    if(offCentre.length) flags.push('P2 button loader off-centre -> UI-15');
    if(exception || !asserted) flags.push('P1 expected reaction failed');
    const stuck=actual?.loaders.filter(l=>l.animating)||[];
    if(stuck.length) flags.push('P1 loader animating 3s after settle -> UI-15');
    const expectedNoop=name==='read-only guard self-check' || name.startsWith('payment ') && initial?.fields.some(f=>f.name==='paymentPreference'&&f.value===name.slice(8)&&f.checked);
    if(!expectedNoop && (first===null || first>300)) flags.push('P2 feedback absent or over 300ms');
    const clsDelta=Math.max(0,(actual?.cls||0)-(actual?.timeOrigin===initial?.timeOrigin?initial?.cls||0:0));
    if(clsDelta>0.1) flags.push('P2 CLS > 0.1');
    if(actual?.horizontalOverflow>1) flags.push('P2 horizontal overflow');
    if(actual?.dialog && !actual.focusInDialog) flags.push('P2 focus outside modal');
    if(actual && initial && !scrollExpected && Math.abs(actual.scroll.y-initial.scroll.y)>150) flags.push('P2 scroll moved >150px (review auto-scroll)');
    const row={id:locale+'-'+width+'-'+(++sequence),locale,width,flow,action:name,expected,passed:asserted&&!exception,
      firstFeedbackMs:first,expectedNoop,completionMs:complete,completionTimedOut:complete===null,exception,
      before:initial?{url:initial.url,cart:initial.cart,focus:initial.focus,scroll:initial.scroll}:null,
      actual,loaderSamples,loaderClears:!actual?.loaders.length,stuckLoaders:stuck,cls:clsDelta,
      rawLayoutShift:Math.max(0,(actual?.rawShift||0)-(initial?.rawShift||0)),
      consoleErrors:errors.slice(e0),failedRequests:failed.slice(f0),httpErrors:http.slice(h0),blockedRequests:result.blocked.slice(b0).filter(r=>r.locale===locale&&r.width===width),
      rapidDoubleActivation:double?'Two pointer activations; compare before/actual cart and reaction':'not exercised for this action',flags};
    result.actions.push(row);
    console.log(JSON.stringify({id:row.id,locale,width,action:name,passed:row.passed,flags}));
    if(flags.some(f=>f.startsWith('P1')) && pictures<6) {
      const shotNumber=++pictures;
      let buffer=await page.screenshot({type:'jpeg',quality:40,fullPage:false});
      if(buffer.length>150000) buffer=await page.screenshot({type:'jpeg',quality:20,fullPage:false});
      if(buffer.length<150000){const name='finding-'+String(shotNumber)+'.jpg';await writeFile(resolve(out,name),buffer);row.screenshot=name;}
    }
    await persist();
    return row;
  }
  async function inventory(label) {
    const elements=await page.locator('a,button,input,select,textarea,[role=radio],[role=option]').evaluateAll(els=>els.map((el,index)=>({
      index,tag:el.tagName,role:el.getAttribute('role'),name:el.getAttribute('aria-label')||el.textContent?.trim().slice(0,100)||el.getAttribute('name'),
      href:el.getAttribute('href'),type:el.getAttribute('type'),disabled:el.disabled||false,visible:!!(el.getBoundingClientRect().width&&el.getBoundingClientRect().height),
      coverage:'inventory; match named actions for exercised controls; repeated instances not individually activated'
    })));
    result.inventory.push({locale,width,page:label,url:safeURL(page.url()),elements});
    for(const el of elements.filter(e=>e.href)) {
      const u=new URL(el.href,page.url());
      if(u.origin!==base.origin || !/^\/(sw\/?)?(shop|product\/[^/]+|cart|checkout|contact|track-order)?$/.test(u.pathname)) continue;
      if(!checkedLinks.has(u.href)) {
        checkedLinks.set(u.href,null);
        const response=await context.request.get(u.href,{timeout:15000,maxRedirects:0}).catch(()=>null);
        const record={url:safeURL(u.href),status:response?.status()||0};
        checkedLinks.set(u.href,record);result.links.push(record);
      }
    }
  }
  async function visit(route,flow='browse',label=route) {
    let status;
    await action(flow,'visit '+label,'Route and meaningful content render',async()=>{status=(await page.goto(base.origin+path(route),{waitUntil:'domcontentloaded'}))?.status();},
      s=>s.heading.length>0 && !s.loaders.length,{scrollExpected:true});
    result.actions.at(-1).documentStatus=status;
    await inventory(label);
  }
  await page.goto(base.origin+path('/'),{waitUntil:'domcontentloaded'});
  await page.locator('[role=dialog] button[lang="'+locale+'"]').waitFor();
  await action('language switch','first-visit language gate','Choice closes gate and releases focus',()=>page.locator('[role=dialog] button[lang="'+locale+'"]').click(),s=>!s.dialog);
  await inventory('home');
  await action('navigation and back','open header cart','Cart drawer opens with focus inside',()=>page.locator('[data-qa-anchor=cart]').dblclick({delay:60}),s=>s.dialog&&s.focusInDialog,{double:true});
  if(!await page.locator('dialog[open]').count()) await page.locator('[data-qa-anchor=cart]').click();
  await inventory('cart drawer empty');
  await action('navigation and back','Escape cart','Drawer closes, focus returns to trigger',()=>page.keyboard.press('Escape'),s=>!s.dialog&&/cart|kikapu/i.test(s.focus));
  if(width<1024){
    await action('navigation and back','mobile menu open','Menu dialog opens and receives focus',()=>page.locator('[data-qa-anchor=menu]').click(),s=>s.dialog&&s.focusInDialog);
    await inventory('mobile menu');
    await action('navigation and back','mobile menu Escape','Menu closes',()=>page.keyboard.press('Escape'),s=>!s.dialog);
  }
  await visit('/cart','cart edit','empty cart');
  await visit('/checkout','checkout form','empty checkout');
  await visit('/shop');
  const filters=await page.locator('[data-qa-anchor=shop-filters] [role=radio]').allTextContents();
  for(let i=1;i<filters.length;i++){
    await action('search/filter/sort','category '+filters[i].trim(),'Selected category reflected in URL and checked tab',
      ()=>page.locator('[data-qa-anchor=shop-filters] [role=radio]').nth(i).click(),
      async s=>(/[?&](category|need)=/.test(s.url))&&await page.locator('[data-qa-anchor=shop-filters] [role=radio]').nth(i).getAttribute('aria-checked')==='true',
      {scrollExpected:true});
    await inventory('category '+filters[i].trim());
  }
  await visit('/shop');
  for(const index of [1,2,3,0]){
    await action('search/filter/sort','sort option '+index,'Sort popup opens',()=>page.locator('[data-qa-anchor=shop-sort] [role=combobox]').click(),async()=>await page.getByRole('listbox').isVisible());
    await action('search/filter/sort','choose sort '+index,'Chosen sort applied to URL and popup closed',()=>page.getByRole('option').nth(index).click(),s=>s.url.includes('sort='+['featured','price-asc','price-desc','name'][index]));
  }
  if(width<768) await action('search/filter/sort','open mobile search','Search input receives focus',()=>page.locator('[data-qa-anchor=search-toggle]').click(),s=>s.focusTag==='INPUT');
  const search=page.locator('input[type=search]:visible').first();
  await action('search/filter/sort','search unmatched text','Typed text visible',()=>search.fill('qa02-no-such-product-xyz'),s=>s.fields.some(f=>f.value==='qa02-no-such-product-xyz'));
  await action('search/filter/sort','submit read-only search','Filtered-empty state rendered',()=>search.press('Enter'),s=>s.url.includes('q=qa02-no-such-product-xyz')&&!s.loaders.length);
  await inventory('search filtered empty');
  await action('navigation and back','browser Back','Previous shop URL restored',()=>page.goBack(),s=>!s.url.includes('q=qa02'));
  await action('navigation and back','browser Forward','Search URL restored',()=>page.goForward(),s=>s.url.includes('q=qa02'));
  await visit('/shop');
  await action('add to cart','card add button','Card expands to quantity stepper and local cart contains item',
    ()=>page.getByRole('button',{name:/^(Add .* to cart|Weka .* kikapuni)$/}).first().click(),s=>JSON.parse(s.cart||'[]').length>0,{scrollExpected:true});
  await action('cart edit','card reduce to zero','Card returns to add button and cart is empty',
    ()=>page.getByRole('button',{name:/^(Reduce quantity|Punguza idadi)/}).first().click(),s=>JSON.parse(s.cart||'[]').length===0,{scrollExpected:true});
  const product=await page.locator('a[href*="/product/"]:not([aria-hidden=true])').first().getAttribute('href');
  await action('product','open first product','Product heading and details render',()=>page.locator('a[href*="/product/"]:not([aria-hidden=true])').first().click(),s=>s.url===product&&s.heading.length>0,{scrollExpected:true});
  await inventory('product');
  if(!page.url().includes('/product/')) await page.goto(base.origin+product);
  const add=page.locator('main button').filter({hasText:/Add to cart|Weka kikapuni/i}).first();
  await action('add to cart','add product','Local cart contains one or more units',()=>add.click(),s=>JSON.parse(s.cart||'[]').length>0,{scrollExpected:true});
  await action('add to cart','rapid quantity increment','Two increments handled deterministically',()=>page.getByRole('button',{name:/^(Increase quantity|Ongeza idadi)/}).first().dblclick({delay:60}),
    (s,b)=>JSON.parse(s.cart||'[]')[0]?.quantity===JSON.parse(b.cart||'[]')[0]?.quantity+2,{double:true,scrollExpected:true});
  await action('cart edit','open populated drawer','Drawer shows selected item and contains focus',()=>page.locator('[data-qa-anchor=cart]').click(),s=>s.dialog&&s.focusInDialog);
  await inventory('populated cart drawer');
  await action('cart edit','drawer keyboard focus cycle','Tab stays inside drawer',async()=>{for(let i=0;i<10;i++) await page.keyboard.press('Tab');},s=>s.focusInDialog);
  await action('cart edit','drawer close button','Close button restores opener',()=>page.locator('dialog .slide-over-panel button').first().click(),s=>!s.dialog,{scrollExpected:true});
  await visit('/cart','cart edit','populated cart');
  await action('cart edit','reduce quantity','Quantity decreases by one',()=>page.getByRole('button',{name:/^(Reduce quantity|Punguza idadi)/}).first().click(),
    (s,b)=>JSON.parse(s.cart||'[]')[0]?.quantity===JSON.parse(b.cart||'[]')[0]?.quantity-1,{scrollExpected:true});
  await visit('/checkout','checkout form','checkout with item');
  for(const [name,value] of Object.entries({fullName:'QA02 LOCAL ONLY',phone:'000',email:'qa02@example.invalid',address:'LOCAL INPUT ONLY - NEVER SUBMIT',instructions:'Read-only QA'})){
    const el=page.locator('[name="'+name+'"]:visible');
    if(await el.count()) await action('checkout form','fill '+name,'Field retains input; no submission',()=>el.fill(value),s=>s.fields.some(f=>f.name===name&&f.value===value),{scrollExpected:true});
  }
  const zone=page.locator('main [role=combobox]').first();
  if(await zone.count()){
    await action('checkout form','open delivery selector','Delivery choices visible',()=>zone.click(),async()=>await page.getByRole('listbox').isVisible(),{scrollExpected:true});
    await action('checkout form','choose first delivery area','Area selected and popup closes',()=>page.getByRole('option').filter({hasNot:page.locator('[aria-disabled=true]')}).nth(1).click(),async()=>!await page.getByRole('listbox').isVisible(),{scrollExpected:true});
  }
  for(const radio of await page.locator('input[type=radio]').all()) {
    const value=await radio.getAttribute('value');
    await action('checkout form','payment '+value,'Radio selected locally',()=>radio.check(),async()=>await radio.isChecked(),{scrollExpected:true});
  }
  result.actions.push({locale,width,flow:'checkout form',action:'final order submission',status:'SKIPPED SAFETY',expected:'Never activate final order button'});
  await inventory('checkout filled; final submit untouched');
  await action('checkout form','validate required fields locally','Native validation reports missing or invalid input without submission',
    async()=>{await page.locator('main [name=fullName]').fill('');await page.locator('main form').evaluate(f=>f.reportValidity());},async()=>await page.locator('main form').evaluate(f=>!f.checkValidity()),{scrollExpected:true});
  await visit('/cart','cart edit');
  await action('cart edit','remove item','Empty cart rendered',()=>page.getByRole('button',{name:/^(Remove |Ondoa )/}).first().click(),s=>JSON.parse(s.cart||'[]').length===0,{scrollExpected:true});
  await visit('/track-order','track order');
  for(const [name,value] of [['orderNumber','QA02-NOT-AN-ORDER'],['phone','000']]){
    await action('track order','fill '+name,'Input retained without server submission',()=>page.locator('main [name="'+name+'"]').fill(value),s=>s.fields.some(f=>f.name===name&&f.value===value),{scrollExpected:true});
  }
  if(trackId) {
    await action('track order','track invalid phone','Read-only validation displays localized error',()=>page.locator('main button[type=submit]').click(),async()=>await page.locator('main [role=alert]').isVisible(),{scrollExpected:true});
    const oldError=await page.locator('main [role=alert]').textContent();
    await page.locator('main [name=phone]').fill('0700000000');
    await action('track order','track unknown order','Read-only lookup returns unavailable/not-found, not customer data',()=>page.locator('main button[type=submit]').click(),async()=>await page.locator('main [role=alert]').isVisible()&&await page.locator('main [role=alert]').textContent()!==oldError,{scrollExpected:true});
  } else result.actions.push({locale,width,flow:'track order',action:'tracking submission',status:'BLOCKED SOURCE REVIEW',expected:'Source allowlist must match'});
  await visit('/contact');
  await visit('/qa02-nonexistent','404');
  await action('404','404 recovery link','Branded localized recovery link returns to shop',()=>page.locator('main a:visible:not([aria-hidden=true]):not([inert] a)[href="'+path('/shop')+'"]').first().click(),s=>s.url===path('/shop'),{scrollExpected:true});
  await visit('/shop?q=soap&sort=price-asc');
  await action('add to cart','add before language switch','A real product remains in local cart',()=>page.getByRole('button',{name:/^(Add .* to cart|Weka .* kikapuni)$/}).first().click(),s=>JSON.parse(s.cart||'[]').length>0,{scrollExpected:true});
  const other=locale==='en'?'sw':'en';
  if(width<1024) await page.locator('[data-qa-anchor=menu]').click();
  await action('language switch','switch to '+other,'Same query and route in other locale',()=>page.locator('button[lang="'+other+'"]:visible').first().click(),
    (s,b)=>s.url===(other==='sw'?'/sw':'')+'/shop?q=soap&sort=price-asc'&&s.cart===b.cart,{scrollExpected:true});
  await page.emulateMedia({reducedMotion:'reduce'});
  await action('navigation and back','keyboard Tab reduced motion','Keyboard focus reaches an interactive control',()=>page.keyboard.press('Tab'),s=>['A','BUTTON','INPUT'].includes(s.focusTag));
  await action('navigation and back','read-only guard self-check','Synthetic POST is aborted before reaching any server',async()=>{
    await page.evaluate(()=>fetch('/api/qa02-block-probe',{method:'POST'}).catch(()=>null));
  },()=>result.blocked.some(r=>r.locale===locale&&r.width===width&&r.url==='/api/qa02-block-probe'));
  await context.close();
}
try {
 const runs=await Promise.allSettled(widths.flatMap(width=>locales.map(locale=>run(width,locale))));
 for(const r of runs) if(r.status==='rejected'){result.fatal.push(r.reason.message);process.exitCode=1;}
} finally {
  await browser.close();
  const flows=['browse','product','add to cart','cart edit','checkout form','language switch','navigation and back','search/filter/sort','404','track order'];
  result.ratings=flows.map(flow=>{
    const rows=result.actions.filter(a=>a.flow===flow&&a.id);
    const p1=rows.filter(a=>a.flags.some(f=>f.startsWith('P1'))).length, p2=rows.filter(a=>a.flags.some(f=>f.startsWith('P2'))).length;
    const safetyLimited=(flow==='track order'&&!trackId) || (flow==='checkout form'&&!quoteId);
    return {flow,score:rows.length?Math.max(1,Math.min(safetyLimited?6:flow==='track order'?8:10,10-(p1?4:0)-(p2?2:0))):null,actions:rows.length,failed:rows.filter(r=>!r.passed).length,p1,p2,
      reason:!rows.length?'Not exercised':safetyLimited?'Local fields only; read action source allowlist did not match':p1+' P1 / '+p2+' P2 action observations; inspect flags'};
  });
  result.actions.sort((a,b)=>a.width-b.width||a.locale.localeCompare(b.locale));
  result.inventory.sort((a,b)=>a.width-b.width||a.locale.localeCompare(b.locale)||a.page.localeCompare(b.page));
  result.links.sort((a,b)=>a.url.localeCompare(b.url));
  result.overall=Number((result.ratings.filter(r=>r.score!==null).reduce((n,r)=>n+r.score,0)/result.ratings.filter(r=>r.score!==null).length).toFixed(1));
  if(result.actions.some(a=>a.flags?.some(f=>f.startsWith('P1')))) process.exitCode=process.exitCode||2;
  await persist();
  await (await import('./report.mjs')).writeReport(result,out);
  console.log(JSON.stringify({overall:result.overall,ratings:result.ratings,fatal:result.fatal}));
}
