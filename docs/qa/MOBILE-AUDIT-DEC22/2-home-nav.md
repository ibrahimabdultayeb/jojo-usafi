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

### H6 · A small reverse scroll puts Help where Next was
**High · usability · M** | Shop By Need, 360×640, 390×664, 390×844 and 430×932, EN and SW, normal motion.

Tap All Categories and advance to Kitchen. Move a finger down 48 px and release. The same slide stays pinned but both arrows jump up 56 px as the dock returns. At 360×640, Next moves from (320, 610) to (320, 554). A hit test at the old center now finds Help. The two bars fit, but a shopper aiming for the next card can leave Home. At 320×568 the arrows move too, with no Help collision at their old centers.

Keep the controls in a stable band above the space the dock can occupy. Check `components/home/need-carousel.css` where the control position follows the live dock height, and `components/layout/MobileDock.tsx` where scroll direction toggles it.

[Before reversing](2-home-nav/direction-down.png) · [After reversing](2-home-nav/direction-up.png)

### H7 · All Categories leaves out Vehicle Care
**Medium · usability · S** | Hero category row, 320×568, 360×640, 390×664, 390×844 and 430×932, EN and SW.

Swipe the chips to the end to find Vehicle Care. Return to the start and tap All Categories. This jumps to the first of five needs. The six shop categories include vehicle products, but none of those five cards leads to them. The shopper has to go back or open the menu.

Either open the complete category list or label this shortcut Shop By Need in both languages. The link and the five-card selection are in `components/home/Showroom.tsx`, with labels in `components/home/showroom-copy.ts`.

[Chip row](2-home-nav/top.png) · [Five-card destination](2-home-nav/all.png) · [Full menu](2-home-nav/menu.png)

### H8 · A sideways swipe works on the shelf but does nothing on the five needs
**Medium · usability · M** | Shop By Need, same five sizes as H7, both languages.

Swipe left across the center of a product picture by roughly two thirds of the screen width. The first card remains selected. Tapping Next advances it. The chips, logos and shelf all invite sideways movement, so the identical gesture feels unreliable here. Vertical scrolling still works and a fast flick can move several cards. With reduced motion the arrows and position bars remain available.

In `components/home/NeedCarousel.tsx`, use a deliberate horizontal swipe to advance the same selection as the buttons. Leave vertical movement to the browser. Pair this with H1 so that reaching the shelf does not require stepping through five needs.

[After swiping](2-home-nav/side-swipe.png) · [After tapping Next](2-home-nav/needs.png) · [Shelf after a swipe](2-home-nav/rotate-before.png)

### H9 · How Ordering Works skips straight to the last instruction
**Medium · usability · M** | Ordering section, 320×568, 360×560, 360×640, 390×844 and 430×932, EN and SW, normal motion.

Scroll until the whole section is comfortable to read. It shows Step 05, Pay On Arrival. The earlier instructions cycle past while the text area is still entering the bottom edge. The first tap target can bring Step 01 back, but Tab from the video skips all five numbers and lands on the closing Shop button. The circles are 44 px wide yet are spans with a click listener. A keyboard shopper cannot operate them.

Start on Step 01 and keep the chosen step until the shopper changes it. The reduced-motion list already makes all five instructions readable. Reuse that list or make the choices named keyboard buttons in `components/home/Showroom.tsx` and `components/home/HomeMotion.tsx`. Check `views/showroom.css` for the hidden step text.

[On arrival](2-home-nav/order-five.png) · [After tapping 1](2-home-nav/order-one.png) · [Next focus after video](2-home-nav/order-tab.png) · [Reduced motion in SW](2-home-nav/order-list.png)

### H10 · The last word of the menu’s delivery message almost disappears
**Low · design glitch · S** | Menu, 320×568, EN and SW.

Open Menu and wait for it to settle. The last word, “areas” or “Salaam”, sits in the white fade just above EN/SW. There are only 16 px of extra scrolling in this 443 px panel, but the fade is 32 px deep. A short upward drag restores the missing contrast.

Keep the whole sentence outside the fade. Tighten the gap above it or suppress the mask for very small overflows in `components/layout/StaggeredMenu.tsx` and `components/layout/mobile-navigation.css`.

[Menu on opening](2-home-nav/menu-fade.png) · [After 16 px](2-home-nav/menu-scroll.png)

### H11 · The cart cuts through a suggestion heading on short screens
**Low · design glitch · S** | Cart drawer, 320×568 and 360×560, EN and SW.

Add the first two shelf products and open Cart. An arrow and divider sit across a partly visible “You May Also Need” heading. On 360×560 in SW only a sliver of the letters shows. Scroll the item list about 35 px and the full label appears. The order subtotal and checkout action remain usable.

Show a whole row or a clean scroll cue before the fixed total. Avoid leaving a narrow strip of text above the cue. Inspect the collapsible suggestions and overflow indicator in `components/cart/CartDrawer.tsx` and spacing in `components/cart/cart-drawer.css`.

[Opening state](2-home-nav/cart-cut.png) · [After a small scroll](2-home-nav/cart-clear.png)

### H12 · Small text is concentrated in navigation and product details
**Low · design glitch · S** | Dock, hero, Surfex and footer, all nine sizes, EN and SW.

Read the dock at the top, then the brand caption, Surfex pack size and footer. Dock labels are 12 px, the hero and brand labels 11 px, the Surfex name 13 px and pack size 12 px. Footer delivery text is 13 px. The dock buttons themselves are at least 64×56 px. The small lettering makes important distinctions harder to scan.

Prioritize 14 px for dock labels, product sizes and delivery copy. Recheck the longest Kiswahili labels at 320 px and keep tap areas intact. See `components/layout/mobile-navigation.css` and `views/showroom.css`.

[Dock](2-home-nav/language-after.png) · [Surfex](2-home-nav/video.png) · [Footer](2-home-nav/footer.png)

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
