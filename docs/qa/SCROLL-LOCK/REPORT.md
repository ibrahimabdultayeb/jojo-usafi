# Background scrolling in modal pop-ups

## What changed

The language chooser, menu, cart, mobile search, Filter & Sort, photo zoom, admin dialogs and Store Settings leave prompt now share one scroll lock. The last pop-up to close releases it. Lists inside can still scroll. Glide Select stays non-modal. The owner’s rule is in `brain/DESIGN.md` under Common standards.

## Browser checks

Before the fix, opening mobile search with the older scrollbar layout and trying to scroll moved a page from 900 px to 1,570 px in Chromium and 2,055 px in WebKit.

**The page moved 0 px in all 1,920 checks.** The chooser was within 0.01 px of centre, including checks after rotation with doubled text. [Results by pop-up](index.html) cover both browsers, five screen sizes, English and Kiswahili, both motion settings, normal and simulated older scrollbars, and the top, middle and bottom of a long page.

Each case tried the wheel, trackpad, momentum, touch, scrollbar drag, arrows, Space, Page Up, Page Down, Home and End. Scrolling inside the pop-up worked without moving the page at either end.

Switching from menu to search or cart and stacking dialogs kept the page locked. We checked typing, pinch zoom, rapid reopening and scrolling after close, Back, rotation, navigation, language changes and component removal. The Home dock, sticky header and pinned section stayed in place. Filtering moved Shop to the top only after the sheet closed.

## Limits and local checks

**No real iPhone was tested.** Playwright ran on Windows. Touch was emulated in Chromium and scripted in WebKit. Trackpad, momentum and cache-restore events were simulated. Actual Back navigation reloaded the pages. Admin dialogs used isolated components without signing in. Tests opened phone-only controls programmatically at desktop width and applied the mobile search layout there. The WebKit test removed the HTTPS upgrade directive for local HTTP only.

Application `88defc11` passed `npm run typecheck`, `npm run lint` (10 existing warnings), `npm run i18n:check`, `npm test` (1,694 tests) and `npm run build`. The repeatable smoke test `node docs/qa/SCROLL-LOCK/check.mjs` passed for both languages and browsers. Local Supabase only, production build on port 3405. The server was stopped after testing.
