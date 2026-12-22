# Jojo Usafi language chooser

**All 144 layouts passed the 1 px centring limit.** [Before and after gallery](index.html) · [Measurements](measurements.json)

## What changed

At 390 × 844 the old card sat 224 px too low. On desktop a reserved scrollbar shifted it 4 px left. With 200% text at 360 × 560, the second option was off screen.

The new card uses the Jojo logo, both headings and equally sized choices. The page language leads. Focus starts on the dialog so neither option looks preselected. The language switch is available in the menu on both phone and desktop.

## Position and text size

Playwright measured the card’s centre against the visible viewport in Chromium. The largest absolute offsets were **0 px horizontally and 0.008 px vertically**. The measurements file lists horizontal then vertical values in CSS pixels.

- Tested English and Kiswahili on Home, Shop and the Multix Lemon Fresh 5L product page at 100% and 200% root text size. Each page was a direct entry in a fresh session, then resized while open. Repeated all 48 home cases as separate first visits.
- Sizes covered 320×568, 360×560, 360×800, 390×844, 430×932, 667×375, 844×390, 768×1024, 820×1180, 1024×1366, 1440×900 and 1920×1080.
- All 36 layouts needing internal scrolling kept both choices reachable. Rotation, height changes, asymmetric simulated safe areas and 125% viewport zoom also passed.

## Interaction and accessibility

- All four language choices from `/` and `/sw` persisted after reload. Shop and product switches kept their paths and queries. Delayed navigation showed progress without resizing either choice.
- Tab and Shift+Tab wrapped inside the card. Enter, Escape, focus restoration, hover and press passed. The header and page stayed still. The 200 ms entrance and in-place exit used only a fade with reduced motion. A language change navigates immediately with progress visible until the new page arrives.
- The dock, header and announcement bar stayed behind the chooser. Local contact settings omit support, so a temporary browser fixture used the support button’s positioning classes. It stayed behind on desktop and was hidden by the existing mobile styles.

## Verification and limits

Compared setup `a57e32ce` with `e6f28fbb`. Used `. ./scripts/dev/Use-LocalSupabase.ps1`, `npm run build` and Next.js production mode on 127.0.0.1 port 3405. The server was stopped and the port checked. No live site, push or deployment.

`npm run typecheck`, `npm run i18n:check` (2,515 keys), `npm run lint` (11 unrelated warnings, zero errors), `npm test` (1,689 passed) and the build passed. An initial unit test timed out during concurrent checks. Both standalone runs passed.

Browser checks used emulation. A physical phone with collapsing browser bars remains a useful final check.
