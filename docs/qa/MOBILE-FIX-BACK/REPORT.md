# Keeping shoppers in place

## Back and Forward

The first Back closes Menu, Cart, mobile Search, Filter & Sort or photo zoom. The next Back navigates. Menu can hand over to Search or Cart using the same history step. Forward reopens that panel. Refresh reopens it without adding a step. The first-visit language prompt still lets Back leave the page.

The local tests also covered Escape, close buttons, a backdrop click, simulated swipes, rapid reopening, following links, submitting a search and applying a sort. Cart contents, applied filters and typed search survived panel dismissal.

## Language and keyboard focus

The header and menu remember the visible product or section for one language change. Home also keeps the sideways shelf position. Both browsers followed hash links normally and ignored a stale return record.

Search and Cart returned keyboard focus to the dock button that opened them. The browser controls where Tab goes next. On WebKit it skipped the Help link after Cart.

## Local verification

[Browser results](index.html) cover 60 direct visits across Home, filtered Shop and a product page in English and Kiswahili. Chromium and WebKit ran at 320×568, 390×844, 844×390, 768×1024 and 1440×900.

All 260 measured panel dismissals kept the page at its original position (0 px movement). All 120 language changes kept the same product or section visible. On WebKit the Home shelf could finish up to 56 px higher or 20 px lower after translation. Run `node docs/qa/MOBILE-FIX-BACK/check.mjs` to repeat the main checks on the local build.

On `67cfd7eb`, `npm run typecheck`, `npm run i18n:check`, `npm test` (1,694 tests) and `npm run build` passed. `npm run lint` reported 13 warnings in unchanged files and no errors.

Playwright ran on Windows, without physical phones. WebKit’s test setup allowed local HTTP. Only local Supabase and the production build on port 3405 were used. The server was stopped after testing.

## Combined with checkout and rotation

Build `839b46aa` includes setup `b2f1b42a` and keeps the toolbar styling. On rotation, Back closed the sheet and kept the same product in view, even at item 46. Forward and refresh reopened the sheet. At 390, 1024, 1440 and 1920 px, one Back after Apply or offline Try Again restored the previous list within 2 px. Forward restored the filtered list.

All three checkout steps kept the active field visible, the draft and payment choice intact, and Back and Forward in order across language changes. Menu and Cart closed independently. The translated receipt fixture survived Menu and Back. No order was placed.

Local Playwright passed [60 Back visits](check.mjs), [28 rotations](../../../tests/qa/mobile-rotate.mjs), [7 combined Shop tests](shop.test.mjs) and [6 checkout tests](../MOBILE-FIX-CHECKOUT-1/checkout.test.mjs). One run counted a form after Menu. Revision `16a0fd38` checks for its absence before and after Menu. Both full checkout reruns passed.

Tests used local Supabase and `JOJO_QA_PORT=3405`. Typecheck, ESLint (13 existing warnings), translation checks (2,524 keys), 1,710 unit tests and the build (225 pages) passed. Port 3405 was stopped.
