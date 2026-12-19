# MOB-NAV · Customer navigation

## Audit and device scores

### Before

Worst result across both languages and motion preferences at each height. A second row per device includes the browser bar. Search also uses 55% of that row's height. Scores start at 10. Counts and language codes are badges, not body copy.

| Viewport | Header | Menu | Search | Cart | Bar | Support* | Dock | Picker |
|---|---|---|---|---|---|---|---|---|
| 320×568 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 320×458 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 360×640 | 8 | 8 | 6 | 8 | 9 | 8 | 7 | 8 |
| 360×530 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 375×667 | 8 | 8 | 6 | 8 | 9 | 8 | 7 | 8 |
| 375×557 | 8 | 8 | 6 | 6 | 9 | 8 | 7 | 8 |
| 390×844 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 390×734 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 412×915 | 8 | 8 | 9 | 8 | 9 | 8 | 9 | 8 |
| 412×805 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 430×932 | 8 | 8 | 9 | 8 | 9 | 8 | 9 | 8 |
| 430×822 | 8 | 8 | 6 | 8 | 9 | 8 | 9 | 8 |
| 844×390 | 9 | 7 | 4 | 5 | 9 | 8 | 9 | 5 |
| 844×280 | 9 | 7 | 4 | 5 | 9 | 8 | 9 | 5 |
| 768×1024 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 768×914 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 820×1180 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |
| 820×1070 | 9 | 8 | 8 | 8 | 9 | 8 | 9 | 8 |

### After

| Viewport | Header | Menu | Search | Cart | Bar | Support* | Dock | Picker |
|---|---|---|---|---|---|---|---|---|
| 320×568 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 320×458 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 360×640 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 360×530 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 375×667 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 375×557 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 390×844 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 390×734 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 412×915 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 412×805 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 430×932 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 430×822 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 844×390 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 844×280 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 768×1024 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 768×914 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 820×1180 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |
| 820×1070 | 10 | 10 | 10 | 10 | 10 | 10 | 10 | 10 |

No rubric deductions remained in the measured states. These are implementation ratings. Support uses the fixture described below. Independent verification is separate.

## Issues and changes

### Baseline findings

- Header logo tap area measured 42px on phones. The header, chooser and drawer top lacked explicit inset handling. The drawer footer and picker guidance used 12px text. Short landscape exposed a nested category scroller and clipped the language picker.
- Search used a 14px tablet input and a narrow dropdown. With the keyboard up the landscape list measured 0px high. The dock obscured results on smaller phones. The 320×458 list measured just 37px.
- The cart's size labels and notes were under 14px. At heights up to 620px the entire drawer scrolled, putting the total and checkout out of view. At 844×280 the checkout bottom was 479px below the viewport.
- Announcement text measured 11–12px. The dock clipped cart wording through 375px in Kiswahili and had no reserved page-end space. The floating support button could cover the right edge of product links.
- *Local Docker does not expose WhatsApp. Support evidence uses the real SupportButton rendered in isolation with a non-navigating link and inserted only in the browser. The same fixture displays dictionary announcements because the local shop has a single override. No contact or store data was changed.

### Mobile changes

- The header keeps a 44px logo target and compact language controls. The announcement can wrap. Header and drawer edges account for device insets.
- Search uses a full-width results panel and a 16px field. The visual viewport listener measures space above the keyboard. The list scrolls inside that space, while the dock and support button stay hidden until search closes.
- The menu scrolls as a single region with a fixed Close control and touch feedback. The language gate places both choices side by side on short landscape screens.
- Cart items scroll independently. Checkout and subtotal stay visible, with a separate summary column on landscape phones. The bottom strip reserves room for the full count, price and WhatsApp target. Without a dock the support link follows the footer so it cannot float over cart or checkout actions. The existing menu support link remains available when configured.
- Only `src/components/layout/Header.tsx` and `src/components/layout/mobile-navigation.css` changed in the application. Mobile styles stop at 1023.98px.

## Desktop pixel comparisons

The final controlled run compared **all 15 full desktop views at zero tolerance**. Each number counts pixels with any different RGB channel, before JPEG encoding. No masks or cropping. Both renders used English, the same browser-only cart, reduced motion and paused animations.

| Size | Header | Menu | Search | Cart | Picker |
|---|---|---|---|---|---|
| 1280×800 | 0 | 0 | 0 | 0 | 0 |
| 1440×900 | 0 | 0 | 0 | 0 | 0 |
| 1920×1080 | 0 | 0 | 0 | 0 | 0 |

The first standard Chromium run compared against screenshots captured before editing. It showed 69 changed pixels in each 1280 drawer, 62 in each 1440 drawer and 22 on the 1920 header view. Repeated captures varied. Rebuilding the original Header from `e802edf` without the mobile CSS import reproduced the 69 and 22 counts even before applying the changes again.

For the controlled pair I rebuilt the original and updated versions separately, disabled GPU and partial rasterisation, decoded loaded images and allowed two paint frames plus 500ms to settle. See [comparison log](desktop-results.txt) and the JPEGs named `before-paired-desktop-*` and `after-paired-desktop-*`. The original pre-edit JPEGs remain alongside them. The checks in `check.mjs` use `before desktop paired` followed by `after desktop paired` against the respective builds. The raw PNG buffers are temporary comparison inputs.

## Browser evidence and checks

All five requested checks passed on the updated code. TypeScript and ESLint on src exited cleanly, translations matched across 851 keys, and 1,026 tests passed across 101 files. The local production build generated 224 pages. The local server was stopped by its own PID. The cart lived in browser storage only.

There are 456 JPEGs, each under 150 KB. Normal-motion captures cover every device, browser-bar height and language. Reduced motion has matching measurement records. The separate desktop captures use reduced motion. The device matrix resizes each open state within a phone or tablet browser context. Search heights are reduced a further 45% with the input focused.

The [before measurements](before.json) and [after measurements](after.json) each cover 360 states. There are nine widths, two heights, two languages, two motion settings and five states. Playwright used Chromium mobile emulation with touch and 3× phone or 2× tablet density. JPEGs use CSS pixel dimensions. Measurements use [x, y, width, height, excess width, excess height, font size] in CSS pixels. A scroll area's excess height is intentional.

- At 320×458, keyboard search improved from 37px of list height to 184px. Landscape at 844×280 improved from zero to 86px. Search measured at least 16px and remained focused. [Before](before-en-motion-844x280-search.jpg) · [After](after-en-motion-844x280-search.jpg)
- The short portrait cart now has an independent item list and a 44px checkout action. [Before](before-sw-motion-320x458-cart.jpg) · [After](after-sw-motion-320x458-cart.jpg) · [Landscape](after-en-motion-844x280-cart.jpg)
- [Header and dock](after-sw-motion-320x458-header.jpg) · [Menu](after-sw-motion-844x280-menu.jpg) · [Language picker before](before-en-motion-844x280-picker.jpg) · [Picker after](after-en-motion-844x280-picker.jpg)
- [Support fixture before](before-fixture-sw-320.jpg) · [Support fixture after](after-fixture-sw-320.jpg). This separate geometry check used 3× density, dictionary messages and a browser-only cart with and without the dock.
- Eight additional [interaction checks](interactions.txt) simulated CSS safe-area insets at 320×458, 390×844, 844×280 and 768×914 in each language. They exercised the picker, language return and focus, quantity increase, sticky checkout, typed results and Escape. Device cutouts and keyboards were simulated, not physical devices.
