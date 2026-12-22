# Jojo Usafi on phones | Home and navigation
22 December 2026 · Local production build `a57e32ce` · Audit only

A shopper can see a price with a short scroll. Buying directly from Home takes much longer. On the shortest screens the first **+** is more than five screens down. Once shoppers get there, changing language, turning the phone or using Back can lose their place.

## Five priorities for shoppers

| Priority | What gets in the way | First change to try |
|---|---|---|
| 1 · H1 | The first Add button takes 4.06–5.21 screens of scrolling. | Put Add beside the first prices and shorten the pinned section. |
| 2 · H2 | Back can change the page under a still-open cart. | Close the panel first and keep the same product in view. |
| 3 · H6 | A small reverse scroll moves Next up 56 px and puts Help in its place. | Reserve stable space for the controls above the dock. |
| 4 · H3 | Switching language returns shoppers to the top even with a full cart. | Reopen the same product or section after translation. |
| 5 · H16 | Median responses for Menu, Search and Cart take 356–420 ms in the phone simulation. | Make the tap visible immediately and profile panel opening. |

Also worth seeing are [where rotation lands](2-home-nav/rotate-side.png) and [the partially loaded bottle](2-home-nav/early-en.png). The announcement in these images is local test copy. It does not establish any delivery offer.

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
**High · bug · M** | Header overlays, 320×568, 360×560, 360×640, 390×844 and 430×932, EN and SW.

Tap Help to reach Contact, then the logo to return Home. Scroll to the shelf, add Multix, open Cart and press browser Back once. At 360×640 the page underneath changed to Contact but the drawer stayed open. Closing it revealed Contact at the top. The product stayed in the cart. This happened twice per language. Menu and Search also went to Contact on Back, but their panels disappeared.

On the other four sizes I used two local Home addresses with different query strings. Back took me to the previous address at the top in all 48 trials across the three panels.

The first Back should dismiss the top panel and leave the shopper at the same product. Coordinate one temporary history entry across `components/layout/Header.tsx`, `components/ui/SlideOver.tsx` and `lib/cart.tsx` where drawer visibility persists across pages. Handle transfers between menu and search without piling up entries. Test Close, Back and Forward together.

[Drawer still visible after Back](2-home-nav/back-still-open.png) · [Contact after Close](2-home-nav/back-contact.png) · [Search before Back](2-home-nav/back-search.png) · [Contact after Back](2-home-nav/back-sw.png)

[Two-item cart](2-home-nav/back-open.png) · [Previous Home address after Back](2-home-nav/back-result.png)

### H3 · Switching language sends the shopper back to the top
**High · bug · M** | Header EN/SW control, 320×568, 360×560, 390×844 and 430×932, both directions.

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

[Vehicle Care at the end of the row](2-home-nav/vehicle.png) · [Five-card destination](2-home-nav/all.png) · [Full menu](2-home-nav/menu.png)

### H8 · A sideways swipe works on the shelf but does nothing on the five needs
**Medium · usability · M** | Shop By Need, same five sizes as H7, both languages.

Swipe left across the center of a product picture by roughly two thirds of the screen width. The first card remains selected. Tapping Next advances it. The chips, logos and shelf all invite sideways movement, so the identical gesture feels unreliable here. Vertical scrolling and the arrows still work. With reduced motion the arrows and position bars remain available.

In `components/home/NeedCarousel.tsx`, use a deliberate horizontal swipe to advance the same selection as the buttons. Leave vertical movement to the browser. Pair this with H1 so that reaching the shelf does not require stepping through five needs.

[After swiping](2-home-nav/side-swipe.png) · [After tapping Next](2-home-nav/needs.png) · [Shelf after a swipe](2-home-nav/rotate-before.png)

### H9 · The first ordering instructions change before they are readable
**Medium · usability · M** | Ordering section, 320×568, 360×640, 390×664, 390×844 and 430×932, EN and SW, normal motion.

Scroll until the whole section is comfortable to read. It shows Step 05, Pay On Arrival. The earlier instructions cycle past while the text area is still entering the bottom edge. At 360×640, I moved down in 24 px increments. The first description ended 46 px below the screen in EN and 68 px below in SW. On the next increment Step 02 was already selected and also cut off. Step 03 was the first whose full description fit. Tapping 1 brings Step 01 back, but Tab from the video skips all five numbers and lands on the closing Shop button. The circles are 44 px wide yet are spans with a click listener. A keyboard shopper cannot operate them.

Start on Step 01 and keep the chosen step until the shopper changes it. The reduced-motion list already makes all five instructions readable. Reuse that list or make the choices named keyboard buttons in `components/home/Showroom.tsx` and `components/home/HomeMotion.tsx`. Check `views/showroom.css` for the hidden step text.

[First step below the edge](2-home-nav/step-edge.png) · [48 px later](2-home-nav/step-three.png) · [Section fully visible](2-home-nav/order-five.png) · [After tapping 1](2-home-nav/order-one.png) · [Next focus after video](2-home-nav/order-tab.png) · [Reduced motion in SW](2-home-nav/order-list.png)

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

### H13 · The dock cuts across the first screen
**Medium · design glitch · M** | Hero, 320×568, 360×560 and 360×800, EN and SW.

Leave the announcement open, choose a language and wait at the top. The white dock covers part of the left bottle’s circular link. Only 26 of its 44 px remain above the dock at 320×568 and 34 px at 360×560. At 360×800 the bottles fit but just 10 px of the delivery and payment text row are exposed. One small scroll makes the rest visible, so this is a poor first impression rather than a permanent obstruction.

Plan the hero crop and spacing against the usable height after the announcement, header and dock. Leave a full tap area for each visible arrow and keep the benefit row together. Retain the approved backdrop and separate product cutouts. Check `views/showroom.css`, `components/home/Showroom.tsx` and `components/layout/mobile-navigation.css`.

[320 opening](2-home-nav/top.png) · [After scrolling](2-home-nav/hero-clear.png) · [360×800 opening](2-home-nav/proof-cut.png) · [Revealed row](2-home-nav/proof-clear.png)

### H14 · With simulated screen insets the controls enter the phone’s gesture area
**Medium · design glitch · M** | Announcement, header and Shop By Need, 320×568, 360×560, 390×844, EN and SW. Conditional on nonzero insets.

Simulate 44 px reserved at the top and 34 px at the bottom. Return to the top with the announcement showing, then scroll into the pinned cards. Both the announcement and header reserve 44 px, leaving a second empty band. On 390×844 the controls end at y=837, which is 27 px inside the bottom reserve. At 360×560 they end at y=562. The bottom strip is unsafe to rely on for touch.

Apply the top allowance once at the page top, then keep it on the sticky header as the announcement leaves. Compute the card height using the full occupied header height. Check `components/layout/mobile-navigation.css` and `components/home/need-carousel.css`. Confirm on a physical phone before treating this as a Safari defect.

[Extra space](2-home-nav/inset-top.png) · [Bottom arrows](2-home-nav/inset-need.png) · [Short screen](2-home-nav/inset-short.png)

### H15 · The center bottle appears in pieces on 4G
**High · speed · S** | Hero, 390×844, both languages, throttled.

Start a fresh load with the connection described below. At roughly two seconds, the other two bottles and the stand were present. Only the top of Multix had painted. A second capture at 5.3 seconds showed the complete bottle. I checked image completion either side of the early capture and repeated the load in each language. The center image was still downloading.

The 737 px wide Multix file transfers about 726 KB for a 67 CSS px slot. Its download finished at 3.45–3.75 s across the six timed runs. Serve a smaller transparent version sized for phone pixel density from `components/home/Showroom.tsx` instead of sending the full `public/showroom/multix-5l.webp`. Keep all three products aligned on their pedestals.

[Loading in EN](2-home-nav/early-en.png) · [Loading in SW](2-home-nav/early-sw.png) · [Complete scene](2-home-nav/complete.png)

### H16 · Opening the menu, search and cart feels slow
**High · speed · M** | Header and drawers, 390×844, both languages, throttled.

After Home settles, tap Menu, close it, tap Search, type a product name, close Search, add an item and open Cart. Median time to the next paint was 420 ms for Menu, 400 ms for Search and 356 ms for Cart. The slowest Cart response was 624 ms. The Add tap was quicker at a median of 116 ms.

Show an immediate pressed state and aim for feedback within 200 ms on the same test profile. Profile the work of mounting each panel, rendering results and managing focus before deferring nonessential work. Start with `components/layout/Header.tsx`, `components/layout/MobileSearch.tsx`, `components/ui/SlideOver.tsx` and `components/cart/CartDrawer.tsx`. The exact cause still needs profiling.

[Menu](2-home-nav/menu.png) · [Results](2-home-nav/search.png) · [Cart on a timed run](2-home-nav/speed-cart.png). The screenshots identify the states. The table below records the delays.

### H17 · A tap on Close can stop a cart scroll and leave the drawer open
**Low · usability · S** | Cart drawer, 390×844 EN, Chromium touch emulation. Verify on a handset first.

Add the first two shelf products, open Cart and flick the list upwards about 140 px. Tap Close once after the list appears to stop. In both recorded trials the touch reached Close, the list reported that scrolling had ended and the browser sent no click. The drawer remained open. The same action worked when the list was at rest. Escape also closed it.

The goal is a reliable dismissal once the list settles. Check the nested scrolling areas in `components/cart/CartDrawer.tsx` and the gesture handling in `components/ui/SlideOver.tsx`. Confirm on a physical device before changing any touch behavior. This may be browser handling of momentum. Avoid triggering a second action on touch-down.

[After the first Close tap](2-home-nav/cart-still-open.png)

## Speed on a simulated 4G connection

Six separate Chromium sessions, alternating EN and SW, at 390×844 with a 2× pixel ratio. Each began with an empty browser cache and language already chosen. I simulated a mid-range phone with 4× CPU slowdown, 150 ms latency, 4 Mbps down and 1 Mbps up. This measures local builds under a fixed browser profile. It cannot predict a particular handset or mobile network.

**Median LCP was 1.83 s. Median CLS was 0.000 and the highest was 0.0048.** LCP is the time until the largest visible item paints. That item was the blue backdrop in all six runs. CLS tracks unexpected movement of page elements. One cold English load took 6.73 s and included a 1.74 s main-thread task. I kept this outlier in the results. The other five LCP readings were 1.68–1.87 s. No repeated cause for the outlier was established.

| Run | LCP (s) | CLS | Menu (ms) | Search (ms) | Slowest key (ms) | Close search (ms) | Add (ms) | Cart (ms) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 EN | 6.728 | 0.0000 | 576 | 512 | 216 | 424 | 192 | 336 |
| 2 SW | 1.872 | 0.0000 | 400 | 376 | 152 | 360 | 88 | 376 |
| 3 EN | 1.676 | 0.0048 | 440 | 432 | 240 | 320 | 120 | 504 |
| 4 SW | 1.828 | 0.0000 | 616 | 424 | 224 | 408 | 112 | 272 |
| 5 EN | 1.692 | 0.0048 | 288 | 272 | 152 | 272 | 112 | 296 |
| 6 SW | 1.828 | 0.0000 | 304 | 240 | 192 | 256 | 144 | 624 |

The table uses the longest browser Event Timing duration per action, from input until the next paint. I opened and closed Menu, opened Search, typed “detergent”, closed Search, scrolled to the shelf, added Multix and opened Cart. These are individual lab interactions. A real-world INP value would require field data. The big jumps after Back or rotation do not show up in the load-time CLS result.

## What I checked and what remains untested

**Scope and repeatability.** I fast-forwarded the assigned branch to the local setup branch at `a57e32ce4468d2f6532a021b676c068cb0b2850f`. I ran `. ./scripts/dev/Use-LocalSupabase.ps1`, checked the generated search index with `node scripts/build-search-words.mjs --check`, then ran `node node_modules/next/dist/bin/next build` and `node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3402`. All 225 pages built. The build warned about an unused variable in PdpAddBar and a ref cleanup in PhotoZoom. I used the local catalogue only and blocked nonlocal requests in the test browser. The server on port 3402 was stopped after testing. No app edits, shared-data scripts, accounts, orders, live visits, pushes or deployments.

**Version note.** Setup advanced to `79acfd3d` during the audit. I compared the source changes. They affect the first-visit language chooser and its wording. The chooser screenshot below shows the version I tested at `a57e32ce`. I did not run the new chooser. H3 covers the separate header switch after a shopper has already chosen a language.

**What the tests cover**

- Playwright with touch-enabled Chromium 153.0.8010.12, mobile viewport and 2× pixel density. Two fresh normal-motion sessions per size and language, then one reduced-motion pass per combination. Each finding was repeated at least twice. The two normal passes agreed on page height, first price and pinned distance. I measured the Add button again with the section fully revealed. No page-wide horizontal overflow in the measured sections.
- I inspected individual viewport screenshots after fonts and motion settled, and compared early and late frames for H15. I did not count offscreen copies of logos, deliberately partial carousel cards or pending entrance animations as missing content. Extra touch runs included slow scroll, flick, reverse scroll, sideways drags, arrows, rotation and panel dismissal. The automated checks recorded positions, hit targets, history, focus, network and console events. Screenshots show specific states. The timing and navigation claims come from browser measurements.
- I chose a language on a [first visit](2-home-nav/gate.png), dismissed the announcement, tried both header and dock navigation, opened Menu then Search, entered “detergent”, scrolled the results, checked [no matches](2-home-nav/no-results.png), cleared the field and closed the panel. The field was 16 px. [Search at 320×301](2-home-nav/keyboard.png) simulates the space left above a keyboard. Header overlay tests with direct taps and Escape preserved the underlying scroll position.
- I opened the [empty cart](2-home-nav/empty.png), added two items on Home and checked the drawer count and subtotal. I played the [Surfex clip](2-home-nav/video.png), checked each ordering choice by scrolling and revisited the first by touch. I inspected the [closing band](2-home-nav/closing.png) and [expanded footer](2-home-nav/footer-open.png). The reduced-motion pass removed the extra pinned distance and displayed all five instructions. At 390×844 EN the page shortened from 6,694 to 5,267 px.
- The local configuration had no floating WhatsApp button. Dock Help opened local Contact in both languages. The local page said contact details were coming soon. No external chat was opened. The local announcement overrode the normal rotating messages. These settings limit what the screenshots can establish about other configurations.
- The hero bottle links looked narrow. A hit test across their centers at 360×640 and 390×844 found at least 44 px of usable width once fully visible. H13 describes the separate problem when the dock covers part of the link. I found no other confirmed undersized standard buttons in the sampled states. An automated contrast check on Home at 390×844 in both languages returned no definite failures and left 28 nodes per language undecided. The menu fade was checked visually.
- No repeatable application console errors. One additional SW 320×568 run logged `net::ERR_NO_BUFFER_SPACE` once. A separate 430×932 SW keyboard run timed out after a cart gesture. Fresh runs completed the keyboard check. Neither incident was counted as a separate site defect.

**Limits.** No physical iPhone Safari, Android hardware, screen reader, real mobile network, true on-screen keyboard or real browser chrome. The short heights, landscape resizing, CPU slowdown and safe areas are simulations. I did not test a configured WhatsApp destination, submit checkout, force a database failure or run authenticated end-to-end tests. This is a local Home and navigation audit.

**Next verification.** On a 360 px Android phone and an iPhone with a home indicator, add two items, reverse scroll at Kitchen, rotate at the shelf, switch language and press Back with Cart open. Recheck the control positions, retained product and first-tap response against these screenshots.
