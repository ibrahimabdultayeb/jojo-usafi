# Mobile navigation review

## What changed
Phones under 600px use the logo and search header with Home, Shop, Cart, Help and Menu along the bottom. The Home announcement scrolls away. The phone header slides out on the way down and returns on the way up. Product, cart and checkout actions take priority over the bottom navigation. Tablets put language, cart and menu in the header. Checkout keeps its existing header.

Search groups packs by product and adds the size shown. The compact cart has one quantity control per line, with a bin at one, and one Checkout button.

## Visual comparisons
[View the 16 comparisons](index.html) with the approved mockup on the left and local Chromium on the right. Home content below the header belongs to the separate page redesign. The announcement and prices come from local test data.

[English at 390px](routes-en.webp) and [Kiswahili at 320px](routes-sw.webp) show the top and bottom edges of Home, Shop and Product above Cart, Checkout and Contact.

## Checks
The local production server ran on 127.0.0.1 port 3405 with local Supabase and an isolated browser cart. Chromium and WebKit covered English and Kiswahili across 320×568, 360×800, 390×844, 430×932, 844×390, 768×1024 and 820×1180.

- All 168 page checks and 28 interaction checks passed. They exercised scroll direction, the single bottom bar, language, focus return, search, adding and removing items, Shop navigation and saved cart state.
- All 60 Back and language-position cases and four scroll-lock cases passed.
- Desktop Chromium comparisons at 1024, 1440 and 1920px matched the original headers exactly. Drawer differences were confined to edge pixels, at most 2 out of 255 per colour channel.
- Build, typecheck, translation checks and 1,808 unit tests passed. ESLint reported 17 warnings outside the changed files and no errors.

All 16 motion cases passed in isolation after a concurrent run missed WebKit samples. [4,390 frame samples](frames.csv) cover arrows and both drawers. Six opens under 4× CPU slowdown in Chromium averaged 55–60 fps per run, with a median frame interval of 16.7ms and a longest gap of 83.4ms. These are browser measurements on this computer.

Contact showed placeholder details. Staff preview, external analytics and live WhatsApp were not exercised. The server is stopped. Nothing was pushed or deployed.

## Remaining handoff
The current links in [NavCategories.tsx](../../../src/components/layout/NavCategories.tsx) are ready for the separate CategoryTile work. Menu uses two columns. Tablet search uses three as in the mockup.
