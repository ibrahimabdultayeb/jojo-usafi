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
