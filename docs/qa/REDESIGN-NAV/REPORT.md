# Mobile navigation review

## Compact tiles and search quantities

[Review the 18 new screenshots](index.html) in English and Kiswahili. Choose 320, 390 or 820 px to see Menu and Search. At 1180 px the original desktop menu stays in place. The isolated cart and local product prices are test data.

- Menu and Search now use the compact CategoryTile. The navigation link closes the panel through the shared history step. Recovery pages continue to use the default link.
- Search uses FamilyCard’s CardStepper. The bin at one removes the line. On phones the name sits above the price and the reserved control space. On tablets the price and quantity stay beside the name.

### Follow-up checks

The local production build used port 3405 and local Supabase. Chromium and WebKit ran in English and Kiswahili with isolated browser carts. The WebKit test browser allowed local HTTP for these checks.

- All 24 cases in [tiles.mjs](tiles.mjs) passed. At 320, 390 and 820 px, one tap opened the category and started the arrow once. Back returned directly to Home and Forward reopened the category. The same route worked by keyboard with reduced motion and zero arrow starts. Search releases focus and scroll lock immediately, so navigation can finish before the arrow does.
- At 320, 360, 390, 430 and 820 px, Add, increase, decrease and removal left all four rows, names and prices in place. Keyboard navigation skipped the hidden button and returned to Add after removal. The 404 page kept its five regular tiles.
- At 1180 px both browsers retained the desktop menu and search. Nine Chromium comparisons at 1024, 1440 and 1920 px showed identical headers and at most 2/255 difference per drawer colour channel.
- All 168 route, 28 interaction, 60 Back and language-position, and four scroll-lock checks passed. The reload test now waits for Shop requests to finish, avoiding a WebKit cancellation during the saved-cart check.
- With a delayed first reply, Search showed the latest term and Add saved the line. Subsequent searches took 16–53 ms from input to a matching frame. Chromium used 4× CPU slowdown for those subsequent inputs.
- All 16 drawer and arrow cases and five extra cue checks passed. The [3,977 samples](compact-frames.csv) cover the arrow and both drawers. The motion test checks that each tile clips its glow and keeps the label and arrow fully inside.
- In an isolated Chromium run at 4× CPU slowdown the first menu and cart openings averaged 52 and 51 fps. The next four averaged 58–60 fps. Median frame time was 16.7 ms, with a 116.8 ms gap on the first menu opening. These measurements use browser emulation.
- Production build, typecheck, all 2,549 translation keys and 1,853 unit tests passed. ESLint reported 17 warnings outside the changed files and no errors.

Port 3405 is stopped. All tests were local. Nothing was pushed or deployed.

## What changed in the initial redesign
Phones under 600px use the logo and search header with Home, Shop, Cart, Help and Menu along the bottom. The Home announcement scrolls away. The phone header slides out on the way down and returns on the way up. Product, cart and checkout actions take priority over the bottom navigation. Tablets put language, cart and menu in the header. Checkout keeps its existing header.

Search groups packs by product and adds the size shown. The compact cart has one quantity control per line, with a bin at one, and one Checkout button.

## Earlier visual comparisons
Expand Earlier mockup comparisons in the [gallery](index.html) for the original 16 pairs, captured before the final tiles and stepper. Home content below the header belongs to the separate page redesign. The announcement and prices come from local test data.

[English at 390px](routes-en.webp) and [Kiswahili at 320px](routes-sw.webp) show the top and bottom edges of Home, Shop and Product above Cart, Checkout and Contact.

## Initial redesign checks
The local production server ran on 127.0.0.1 port 3405 with local Supabase and an isolated browser cart. Chromium and WebKit covered English and Kiswahili across 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024 and 820×1180.

- All 168 page checks and 28 interaction checks passed. They exercised scroll direction, the single bottom bar, language, focus return, search, adding and removing items, Shop navigation and saved cart state.
- All 60 Back and language-position cases and four scroll-lock cases passed.
- Desktop Chromium comparisons at 1024, 1440 and 1920px matched the original headers exactly. Drawer differences were confined to edge pixels, at most 2 out of 255 per colour channel.
- Build, typecheck, translation checks and 1,808 unit tests passed. ESLint reported 17 warnings outside the changed files and no errors.

All 16 motion cases passed in isolation after a concurrent run missed WebKit samples. [4,390 frame samples](frames.csv) cover arrows and both drawers. Six opens under 4× CPU slowdown in Chromium averaged 55–60 fps per run, with a median frame interval of 16.7ms and a longest gap of 83.4ms. These are browser measurements on this computer.

Contact showed placeholder details. Staff preview, external analytics and live WhatsApp were not exercised. The server is stopped. Nothing was pushed or deployed.
