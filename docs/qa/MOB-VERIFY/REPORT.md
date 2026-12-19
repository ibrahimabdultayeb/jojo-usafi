# Independent customer mobile audit · 80397ba

## Verdict and coverage

**9.91/10 overall · FAIL against the perfect-mobile goal.** Checkout scored 8 and Shop By Need scored 9. The other 31 rows passed the measured checks. No document scrolled sideways. Laptop parity passed. No application changes were made.

The score is the unweighted mean of each row’s lowest device-group rating, 327 ÷ 33. Each cell starts at 10 and uses the worst observation across sizes, languages and motion settings in that group. **10 means PASS. A lower score means FAIL.** The same defect is charged once per row. Labels, badges and brand marks are separate from body copy. Tap checks include enlarged hit areas, such as the hero links’ 44 px pseudo-elements and card links’ full-card spans.

## Scores by device group

| Page or section | Small | Large | Browser bar | Landscape | Tablets |
|---|---:|---:|---:|---:|---:|
| Header | 10 | 10 | 10 | 10 | |
| Announcement bar | 10 | 10 | 10 | 10 | |
| Side menu and language change | 10 | 10 | 10 | 10 | |
| Search with keyboard | 10 | 10 | 10 | 10 | |
| Cart drawer | 10 | 10 | 10 | 10 | |
| WhatsApp support (fixture) | 10 | 10 | 10 | 10 | |
| Mobile dock | 10 | 10 | 10 | 10 | |
| First-visit language picker | 10 | 10 | 10 | 10 | |
| Home · hero | 10 | 10 | 10 | 10 | |
| Brand logos and drag | 10 | 10 | 10 | 10 | |
| Shop By Need | 10 | 10 | **9** | 10 | 10 |
| Curated Shelf and scrollbar | 10 | 10 | 10 | 10 | |
| Surfex | 10 | 10 | 10 | 10 | |
| How Ordering Works | 10 | 10 | 10 | 10 | |
| Closing band | 10 | 10 | 10 | 10 | |
| Footer | 10 | 10 | 10 | 10 | |
| Shop · breadcrumbs and introduction | 10 | 10 | 10 | 10 | |
| Filters and in-button loader | 10 | 10 | 10 | 10 | |
| Sort and brand chip | 10 | 10 | 10 | 10 | |
| Grid, product cards and add | 10 | 10 | 10 | 10 | |
| Count and empty results | 10 | 10 | 10 | 10 | |
| Back scroll restoration | 10 | 10 | 10 | 10 | |
| Product · photo and thumbnails | 10 | 10 | 10 | 10 | |
| Title, breadcrumbs and brand | 10 | 10 | 10 | 10 | |
| Prices, sizes and switching | 10 | 10 | 10 | 10 | |
| Quantity, Add and View Cart | 10 | 10 | 10 | 10 | |
| Delivery and accordions | 10 | 10 | 10 | 10 | |
| Related products | 10 | 10 | 10 | 10 | |
| Cart page | 10 | 10 | 10 | 10 | |
| Checkout | **8** | 10 | **8** | **8** | 10 |
| Track order | 10 | 10 | 10 | 10 | |
| Contact and issue form | 10 | 10 | 10 | 10 | |
| 404 | 10 | 10 | 10 | 10 | |

## Deductions and evidence

### Checkout · focused field partly hidden (−2)

I centered Full Name, tapped it, reduced the height to 55% and waited 850 ms. Focus stayed on the 56 px field. In 32 of 60 runs the lower edge fell below the viewport. All four language and motion combinations reproduced each affected size. Scrolling the field back to center restored visibility in every case. Landscape remained usable, so there is no additional broken-landscape deduction.

| Group | Original dimensions | Visible field height in px, in order | Screenshot |
|---|---|---|---|
| Small | 320×568, 360×640, 375×667 | 17, 21, 23 | [320×312](320-568-en-0-focus.jpg) |
| Browser bar | 320×458, 360×530, 375×557, 390×734 | 12, 16, 17, 26 | [320×252](320-458-en-0-focus.jpg) · [390×404](390-734-en-0-focus.jpg) |
| Landscape | 844×390 | 9 | [844×215](844-390-en-0-focus.jpg) |

### Shop By Need · cramped controls (−1)

At 320×458 with a populated cart, the previous arrow starts about 1.25 px above the bottom edge of the shopping button. Their rounded edges touch. This occurred on Kitchen in English and on Kitchen, Washroom and Personal Care in Kiswahili, in both motion settings. The labels remained readable and all five slides were selectable. I counted this as spacing. See [Kitchen, normal motion](320-458-sw-0-pin1.jpg) and [Washroom, reduced motion](320-458-sw-1-pin2.jpg).

## Test method and limits

Playwright Chromium used mobile and touch emulation at 3× phone density and 2× tablet density. Each viewport ran in English and Kiswahili with normal and reduced motion. The 15 viewports produced 60 combinations.

- Small phones were 320×568, 360×640 and 375×667. Large phones were 390×844, 412×915 and 430×932.
- Browser-bar tests subtracted 110 px from each portrait phone height. Landscape was 844×390. Tablets were 768×1024 and 820×1180.
- [Measurements](measurements.json) use width-height-language-motion keys, with 0 for normal and 1 for reduced. Positions are CSS pixels. The five CTA offsets are vertical differences only. The slide numbers in swipe traces start at zero.
- Touch drags moved the logo strip. Normal portrait and tablet swipes advanced pinned slides. Landscape and reduced motion used manual controls. All 60 runs reached five distinct slides. The shelf responded to rail swipes and thumb drags, and vertical swipes over its bar moved the document. Ordering progress advanced with motion enabled. Reduced motion used static steps.
- Switching language kept the menu open. Search produced eight matches for Multix using the phone toggle or the wider inline field. [Landscape keyboard](844-390-en-0-find.jpg) shows the scrollable results. The Docker catalogue had no configured WhatsApp destination. I rendered the project’s support component with a browser-only placeholder link and icon beside the real populated dock. Its 52 px target had an 8 px gap from the cart button. [Fixture screenshot](320-458-sw-0-dock.jpg). No WhatsApp navigation was tested.
- The shop showed the loader inside the selected filter, offered four sort options and changed to ascending price. The Multix chip and a no-match query were checked separately. Back restored the recorded page offset in all 60 cases. Card Add persisted a browser cart. Switching from Multix Lemon Fresh 5LT to 750ML, increasing to two and tapping Add then View Cart opened the drawer. The product accordion changed state.
- Checkout text fields measured 16 px. The zone picker showed six options. Swiping over the time wheel scrolled the page. In a separate settled-state test, tapping Later advanced the time in all 60 runs. One initial checkout scan caught loading at 320×458 EN normal. A repeat confirmed five fields. No checkout, tracking or contact form was submitted. Order confirmation was outside the requested route list.
- These are emulated viewport and touch measurements with selected visual checks. They do not establish native keyboard panning, physical notch clearance, device frame rates or hosted behavior. The next check is to reproduce the keyboard case on a physical phone and retest both findings after changes.

## Laptop pixel comparison

**PASS · 15 of 15 viewport pairs were identical.** Each entry counts pixels with any changed RGBA channel, with zero tolerance. These are English, reduced-motion top-of-page spot checks. They do not establish equality below the fold.

| Page | 1280 × 800 | 1440 × 900 | 1920 × 1080 |
|---|---:|---:|---:|
| Home | 0 | 0 | 0 |
| Shop | 0 | 0 | 0 |
| Multix Lemon Fresh 5LT | 0 | 0 | 0 |
| Cart | 0 | 0 | 0 |
| Checkout | 0 | 0 | 0 |

I built `2abeebc` in `tmp/base` and `80397ba` in the audit worktree with `npm run build`. I served each in sequence on 127.0.0.1 port 3002 against the same local Docker catalogue. Playwright waited for fonts and visible images, disabled screenshot animations and captured PNGs. Both carts contained one EP01-A02 added through the product page. The baseline worktree was removed after capture.
