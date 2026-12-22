# Jojo Usafi on phones | Home and navigation
22 December 2026 · Local production build `a57e32ce` · Audit only

## Five priorities for shoppers
Fieldwork in progress.

## Page length and distance to the first price

The first price belongs to the list under the hero bottles. The first **+** is much further down, after Shop By Need. The table uses English / Kiswahili throughout. Full page height includes the first screen. Scroll distances start at zero after choosing a language, with the announcement visible. One screen means one viewport height.

| Phone | Page (px) | Page (screens) | Scroll to first full price (screens) | Scroll to first full + (screens) | Extra scroll while pinned (px) |
|---|---:|---:|---:|---:|---:|
| 320×568 | 5839 / 5978 | 10.28 / 10.52 | 0.48 / 0.48 | 5.15 / 5.21 | 1250 |
| 360×560 | 5666 / 5892 | 10.12 / 10.52 | 0.47 / 0.47 | 5.12 / 5.19 | 1232 |
| 360×640 | 5923 / 6150 | 9.25 / 9.61 | 0.29 / 0.29 | 4.76 / 4.82 | 1408 |
| 360×800 | 6522 / 6748 | 8.15 / 8.44 | 0.14 / 0.14 | 4.36 / 4.40 | 1760 |
| 375×667 | 6011 / 6177 | 9.01 / 9.26 | 0.22 / 0.22 | 4.64 / 4.70 | 1467 |
| 390×664 | 6026 / 6146 | 9.08 / 9.26 | 0.23 / 0.20 | 4.65 / 4.67 | 1461 |
| 390×844 | 6694 / 6813 | 7.93 / 8.07 | 0.08 / 0.07 | 4.23 / 4.25 | 1857 |
| 412×915 | 6919 / 7082 | 7.56 / 7.74 | 0.06 / 0.06 | 4.09 / 4.13 | 2013 |
| 430×932 | 6991 / 7119 | 7.50 / 7.64 | 0.06 / 0.06 | 4.06 / 4.06 | 2050 |

The first-price estimate uses the bottom of the first price line and allows at least 57 px for the dock to hide on a continuous downward scroll. Compare [first screen](2-home-nav/top.png), [price list](2-home-nav/prices.png) and [shelf after adding two products](2-home-nav/added.png). All three are 320×568 EN.

## Repeated findings and screenshots

S means a local adjustment, M means a component or interaction change, and L means coordinated changes across components. Paths below start at `src/`.

### H1 · The first Add button is several screens past the first price
**High · usability · M** | Home, both languages, all nine sizes, normal motion.

Scroll through the hero list, brands and all five needs until the first shelf price. Each hero row opens a product page. There is no Add control there. Shop By Need then occupies nearly a screen and stays put for **another 2.2 screens**. On 360×640 that alone costs 1,408 px. Shoppers should be able to buy the product beside its first price.

Keep the approved blue scene. Reuse the shelf quantity control in each priced row and let shoppers move past the needs in a normal scroll. See `components/home/Showroom.tsx`, `components/home/need-carousel.css` and `components/home/FeaturedShelf.tsx`.

[Hero prices](2-home-nav/prices.png) · [Pinned section](2-home-nav/needs.png) · [First two quantities](2-home-nav/added.png)

### H2 · Back exits Home while the menu, cart or search is open
**High · usability · M** | Header overlays, 320×568, 360×560, 390×844 and 430×932, EN and SW.

Visit another local URL, open Home, scroll to the shelf and open a panel. Press browser Back once. Repeat separately for each panel. Back took me to the previous URL at the top of the page in all 48 trials. A shopper who only wants to put the panel away has lost their place. The cart contents survived. The visible Close controls worked in these trials.

The first Back should dismiss the top panel and leave the shopper at the same product. Coordinate one temporary history entry across `components/layout/Header.tsx`, `components/ui/SlideOver.tsx` and `components/cart/CartDrawer.tsx`. Handle transfers between menu and search without piling up entries. Test Close, Back and Forward together.

[Cart open](2-home-nav/back-open.png) · [After one Back](2-home-nav/back-result.png). The previous URL was Home with `?from=nav` to make the navigation measurable without leaving the local build.

### H3 · Switching language sends the shopper back to the top
**High · bug · M** | Header EN/SW control, same four sizes as H2, both directions.

Add Multix and Ozone from the shelf. Close the cart and tap the other language in the header. Both items survive but the new page starts at the hero. At 320×568 the scroll position went from 3,045 px to zero. The shopper should still be looking at the same products.

`components/layout/LanguageSwitcher.tsx` carries the path and query through a full page load. Save the current section, first visible product and relative position for that switch. Restore once the translated layout settles. Avoid applying it to a fresh visit.

[Before switching](2-home-nav/language-before.png) · [After switching](2-home-nav/language-after.png)

### H4 · Rotating at the shelf lands on the footer
**High · bug · M** | Home, 320×568, 360×640, 390×664, 390×844 and 430×932, EN and SW, normal motion.

Swipe along the shelf to Softi, turn the phone sideways, wait, then turn it upright. The shelf moves above the screen as the pinned section collapses. In English at 390×844 the shelf top went from 93 px below the top to 1,943 px above it. Back in portrait it was 691 px down. On the three shorter screens the return to portrait recovered the shelf, but landscape still lost it.

Keep the same item visible across rotation. In `components/home/need-carousel.css` and `components/home/HomeMotion.tsx`, reduce the difference in scroll distance across orientations and preserve a visible section or product anchor across the layout change.

[Portrait](2-home-nav/rotate-before.png) · [Landscape](2-home-nav/rotate-side.png) · [Portrait again](2-home-nav/rotate-after.png)

### H5 · The dock loses keyboard focus after Search or Cart
**Medium · bug · M** | Bottom dock, 320×568 and 390×844, EN and SW.

Tab from Shop onto Search. Press Enter, Escape and Tab. Focus goes to EN in the header. Repeat from Cart and focus goes to the first hero bottle. Immediately after Escape the page body or main content has focus. A keyboard user should return to the button that opened the panel and continue along the dock.

`components/layout/MobileDock.tsx` hides the dock during overlays. In `components/layout/Header.tsx` and `components/ui/SlideOver.tsx`, restore focus after the dock is visible again. Check the focus destination after a menu-to-search transfer too.

[Search focused](2-home-nav/focus-start.png) · [Next Tab after Search](2-home-nav/focus-search.png) · [Next Tab after Cart](2-home-nav/focus-cart.png)

const {run,open,wait,log}=require('./base.cjs')
run(async b=>{
for(let i=0;i<6;i++){
let l=i%2?'sw':'en',id='speed'+i
const {p,ctx,at,go,shot,errors,L,cdp,url}=await open(b,390,844,l)
let o={errors,l}
try{
await cdp.send('Network.enable')
await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:500000,uploadThroughput:125000,connectionType:'cellular4g'})
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4})
await p.addInitScript(()=>{
window.d={lcp:[],cls:0,events:[],long:[],shifts:[]};let last=-1e5,start=-1e5,score=0
for(let type of ['largest-contentful-paint','layout-shift','event','longtask'])new PerformanceObserver(list=>{for(let e of list.getEntries()){
if(type==='largest-contentful-paint')d.lcp.push([e.startTime,e.element?.tagName,e.element?.classList[0],e.url?.split('?')[0].slice(-44)])
if(type==='layout-shift'&&!e.hadRecentInput){if(e.startTime-last>1000||e.startTime-start>5000){score=0;start=e.startTime}last=e.startTime;d.cls=Math.max(d.cls,score+=e.value);d.shifts.push([e.startTime,e.value])}
if(type==='event'&&e.interactionId)d.events.push([e.name,e.startTime,e.duration,e.interactionId,e.target?.getAttribute?.('data-qa-anchor')||e.target?.tagName])
if(type==='longtask')d.long.push([e.startTime,e.duration])
}}).observe({type,buffered:true,...type==='event'?{durationThreshold:16}:{}})
})
await p.goto(url,{waitUntil:'domcontentloaded',timeout:75000})
await wait(1600);await shot(id+'early')
await p.waitForLoadState('load',{timeout:65000});await wait(2750)
await shot(id+'ready')
o.load=await p.evaluate(()=>[performance.now(),performance.getEntriesByType('navigation')[0].loadEventEnd,performance.getEntriesByType('resource').filter(e=>e.name.includes('showroom')||e.name.includes('_next/image')).slice(0,12).map(e=>[e.name.split('/').pop().slice(0,43),Math.round(e.responseEnd),e.transferSize]),d])
o.ops=[]
let op=async(n,s)=>{let r=await L(s).boundingBox();o.ops.push([n,await p.evaluate(()=>performance.now())]);await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);await wait(1300)}
await op('menu','[data-qa-anchor=menu]')
await op('close','.drawer-close')
await op('search','[data-qa-anchor=search-toggle]')
o.ops.push(['type',await p.evaluate(()=>performance.now())]);await p.keyboard.type('detergent',{delay:110});await wait(1000)
await op('exit','.showroom-header-search > button')
await at('.showroom-shelf-rail',104,1800);await op('add','.showroom-shelf-price button');await op('cart','[data-qa-anchor=cart]');await shot(id+'cart')
o.final=await p.evaluate(()=>d)
console.log(id,o.load[3].lcp.at(-1),o.final.cls)
}catch(err){console.error(id,err.message.slice(0,160))}finally{log(id,o);await ctx.close()}
}
})
## What I checked and what remains untested
