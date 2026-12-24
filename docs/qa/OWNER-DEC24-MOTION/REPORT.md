# Hero labels and category hover · 24 December

## Reproduction and changes

**Pass on the local production build.** All three hero arrows stayed fixed through opening and closing. The maximum number of moving category cards in a frame was **one** in each browser, and **zero** with reduced motion.

I merged `setup/granular-workspace-2026-12-09` at `54e0a32b` first. On that build, Chromium at 1440px showed 56px of horizontal travel on Softi in each language. With a mouse at 340px, pausing at the centre of a card for 170ms started no animation. Visiting three arrows for 105ms each left all three marked as playing.

Implementation commit `8d5f5cc0` keeps the existing artwork and easing.

- In `Showroom.tsx` and `showroom.css`, the right cap and glyph stay in place while the label reveals left over 340ms. Softi has a fixed anchor for each layout, with extra room at the 1200px stage change. Keyboard focus uses the same reveal.
- `CategoryTile` opts into the shared controller in `category-arrow.ts`. Entering any card immediately clears the previous arrow and border. The pointer must settle for 80ms anywhere on the new card. One 620ms pass plays. Moving inside after that cannot restart it. On leaving for empty space, the border resets and any remaining arrow travel finishes forward in under 80ms. A transfer cancels even that finish.
- Keyboard focus plays immediately. Completed taps set `[data-category-tile] [data-playing]` before the navigation handler runs. Search can still show the first frame while closing. The independent press scale was removed. No changes to Header, other links' 9px trigger, the cart, receipt or product pages.


## Hero positions and frame strips

The live sampler checked the SVG x and y coordinates, the label's right edge, intermediate opacity, reveal and return. Each desktop motion run included Softi, Multix and Ozone with both mouse and keyboard focus. The separate screenshot runs below pause the actual CSS transitions at 85ms intervals.

| Browser | English frames | Kiswahili frames | Maximum movement | Smallest gap to copy |
| --- | ---: | ---: | ---: | ---: |
| Chromium | 1,011 | 1,010 | 0px | 10.61px |
| WebKit | 526 | 548 | 0px | 11.56px |

For each language, the geometry check visited 38 window widths from 1024 to 3440px, including both sides of the layout changes. On desktop the full label box stayed inside the viewport, clear of the copy block, heading, text, actions and bottle images. Each arrow centre hit the correct link. Motion was sampled at 1024, 1440 and 1920px in Chromium and at 1032, 1440 and 1920px in WebKit.

WebKit's classic scrollbar took 8px. At 1024, 1025 and 1031px the site's media query still selected the tablet layout, so the check required hidden circles. The first desktop case was a 1032px window. Both browsers also hid circles at 340, 390, 430, 768 and 1023px and with touch emulation at 390, 768, 1024 and 1180px. Reduced motion at 1440px revealed the Kiswahili label immediately without a transition.

![Chromium hero, three products in English and Kiswahili, opening and closing](./chromium-hero.png)

![WebKit hero, three products in English and Kiswahili, opening and closing](./webkit-hero.png)


## Category sweeps and frame strips

On every animation frame, the check examined **all mounted cards** for running or pending animations across each card and its descendants, including border transitions, plus the actual arrow transform. It also counted active borders, playing markers and animation starts. No frame showed two moving cards. Each sweep started only the final card.

| Window and input | Surfaces | Chromium frames | WebKit frames | Peak per browser |
| --- | --- | ---: | ---: | ---: |
| 340px mouse | Home, search, menu, missing page | 1,160 | 1,072 | 1 |
| 768px mouse | Same four | 1,157 | 847 | 1 |
| 1024px mouse | Missing page in both, also the three tablet grids in WebKit | 285 | 730 | 1 |
| 1440px mouse | Missing page | 286 | 219 | 1 |
| 1920px mouse | Missing page | 288 | 204 | 1 |
| 390px touch | All four | 153 | 124 | 1 |
| 340px mouse, reduced motion | Home | 288 | 308 | 0 |
| 390px touch, reduced motion | Search | 30 | 22 | 0 |

The desktop layouts use category cards on the missing page. Home, search and menu have their own desktop controls. The mouse rows include slow entry at the far corner, rest, moving within one card, row sweeps and diagonal passes in both directions, leaving mid-pass for a gap, rapid handoffs, re-entry and focus changes. Each normal grid recorded exactly ten expected starts. Reduced motion recorded none.

At 390px, each tap set the playing marker synchronously, started exactly one pass and reached the selected Shop URL. Search closed correctly, including the reduced-motion case with no playing marker. The ordinary Shop by Need link stayed still 45px from the arrow and played horizontally over the arrow.

The strips use the 340px Home grid. The first row follows one visit. The second transfers from a fresh left-hand pass at 230ms to the right card. The enlarged crops below each row show the moving arrow. These staged screenshots are separate from the live frame counts.

![Chromium category handoff and enlarged arrow frames](./chromium-cards.png)

![WebKit category handoff and enlarged arrow frames](./webkit-cards.png)


## Checks and limits

- Typecheck, ESLint on `src`, the English and Kiswahili check (2,560 keys), Vitest (1,992 tests in 182 files) and the production build (228 generated pages) passed. Eight new ownership tests cover intent, transfer, cancellation, focus, taps, unmounting and both motion preferences. Existing Vite configuration and React test-renderer `prefetch` warnings remain.
- The grid tests used keyboard input followed by focus with scrolling suppressed. In a separate keyboard run, real Arrow Down presses moved through the first two search cards in both engines, with one card moving at most. Tab moved between Home links in Chromium. This Windows WebKit runner skipped links with Tab and Alt+Tab. No change was made to native tab order.
- Playwright ran against local Next.js on 127.0.0.1 port 3406 and local Supabase on 54321. Other origins were blocked. WebKit's test route removed the HTTPS upgrade directive for loopback HTTP only. These are browser assertions and screenshot crops on emulated viewports, without physical-device or live-store testing.
- For a repeat run with that local build and environment, use `node docs/qa/OWNER-DEC24-MOTION/check.mjs chromium` and the same command with `webkit`. Append `strips` to capture the images separately. The harness also accepts `hero`, `cards`, `touch` or `keyboard` for individual checks.
- Port 3406 was stopped. Port 3000 was left alone. No push, deployment or migration.
