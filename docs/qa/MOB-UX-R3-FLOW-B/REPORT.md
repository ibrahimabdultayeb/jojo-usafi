# Mobile Home, menu and 404

At 360×640 the Multix pack, its product link and the first two 404 category links now fit above the dock. At 844×390 the menu’s first category row clears the fade by 42 px. The cart count and selected language survived both directions of the switch.

## Before and after

These are my estimates for the three changed surfaces, using the [independent Round 3 scores](../MOB-UX-R3-RATE/REPORT.md) as the starting point. They do not update the independent whole-site rating. Each criterion has equal weight.

|Criterion|Home|Menu and language|404|
|---|---|---|---|
|First impression|9 → 9|8 → 9|8 → 9|
|Hierarchy|9 → 9|9 → 9|9 → 9|
|Navigation and findability|9 → 9|9 → 9|9 → 9|
|Thumb reach|8 → 9|9 → 9|9 → 9|
|Readability|8 → 8|9 → 9|8 → 9|
|Product presentation|8 → 9|8 → 8|8 → 9|
|Purchase path|8 → 9|8 → 9|8 → 9|
|Feedback and delight|9 → 9|9 → 9|8 → 8|
|Consistency and polish|9 → 9|9 → 9|9 → 9|
|Perceived performance|7 → 8|9 → 9|9 → 9|
|**Mean**|**8.4 → 8.8**|**8.7 → 8.9**|**8.5 → 8.9**|

### Home

[Before](before-360-en-home.jpg) · [After](new-360-en-home.jpg) · [Kiswahili](new-360-sw-home.jpg) · [After advancing the strip](new-360-en-strip.jpg)

The shorter heading and tighter gaps moved the pack bottom from y=629 to 549. Its arrow starts at 401. The dock starts at 584. The entire pack is now tappable. The 44 px category arrow advances the row and points back to the start at the end. Swiping and keyboard focus still work. The short layout keeps a dense three-line introduction, so I held readability at 8.

Shop By Need requested two of five images on initial phone load, down from five. Native lazy loading now skips distant slides while the current and adjacent images stay available. The next image loaded in all 12 runs. At 390 the section measured 2,641 px with motion and [784 px with reduced motion](new-390-en-rm-need.jpg). The performance score reflects fewer initial requests. No real handset timing or field speed measurement was taken.

### Menu

[Before](before-844-en-menu.jpg) · [After](new-844-en-menu.jpg) · [After switching to Kiswahili](new-844-en-switch.jpg) · [Back to English](new-844-sw-switch.jpg)

Four shortcuts now share one row in short landscape. Their minimum height is 44 px. The first category row ended at y=331 before and 247 after. Fading starts at 289. The existing language selector stayed pinned, with the correct pressed state and cart count of two. The menu is still mostly text, so product presentation stays at 8.

### Missing page

[Before](before-360-en-404.jpg) · [After](new-360-en-404.jpg) · [Kiswahili](new-360-sw-404.jpg) · [390 px](new-390-en-404.jpg)

Shop remains the first, strongest action. Contact uses a full-width 44 px row. On short phones the category cards become compact rows with images. Laundry ends at y=505 instead of 845. Kitchen also fits. At intermediate heights the larger cards stay, with tighter gaps. At 390 the first pair ends at 736, above the dock at 788. Recovery feedback is unchanged. The compact rules only apply to missing pages, leaving error and retry screens alone.

## Touch checks

Tested Chromium with touch and DPR 1 in English and Kiswahili at 360×640, 390×844, 412×915, 844×390 and 768×1024, plus 390×844 with reduced motion. All 12 language and viewport runs completed without horizontal page overflow. [412 Home](new-412-en-home.jpg) · [Tablet menu](new-768-en-menu.jpg) · [Reduced-motion Kiswahili](new-390-sw-rm-home.jpg)

- At 360, tapping Multix opened the linked Lemon Fresh 5LT page. Enter advanced the category strip. Shift+Tab brought the final category fully into view. The menu and 404 laundry links opened the correct category. Shop and Contact opened their respective routes in both languages.
- During 5,652 Home frames and 1,177 missing-page frames, the visible dock, product Add and checkout bar count never exceeded one. No underlying bar was visible in the open menu. The shared bottom-bar code is unchanged.
- Production builds used local Supabase at 127.0.0.1:54321. Browser requests were restricted to loopback GETs. The two items came from browser storage. No orders or accounts were created.

## Laptop parity

**No reproducible new differences against local setup `46db2ab1`.** With CSS animations and transitions off, the final build matched the reference exactly on all three changed surfaces. Counts below compare original RGB pixels at DPR 1 without masks. Both builds also repeated each capture with zero differences.

|Width|Home|Open menu|404|
|---|---:|---:|---:|
|1024|0|0|0|
|1280|0|0|0|
|1440|0|0|0|
|1920|0|0|0|

At 1024 the JavaScript brand loop still moved when only CSS animation was disabled. I also set the browser to reduced motion there. Home and 404 used full-page screenshots. The open menu used the viewport.

I ran [the supplied comparison](../MOB-UX-R2-LAPTOP/parity.mjs) on `60766c98` with the local setup build, before the final phone-only 404 spacing change. It covers 18 EN cases plus SW Home and Shop at 1440. The script does not cover the menu or 404, so I compared all three changed surfaces separately on the final build as shown above.

- Normal-motion Home differed by 1,353 / 695 / 1,891 full-page pixels at 1280 / 1440 / 1920, and 1,525 at 1440 SW. No pixels remained stable against both builds’ repeats.
- All non-Home cases matched on the full page and in both viewport captures. The raw run flagged five Shop or drawer comparisons with transitions disabled. A targeted diagnostic timed out waiting for the cart badge. I reran the affected cases with Shop loaded before the drawer and with both CSS animations and transitions disabled. All five then matched exactly. The extra 1440 EN Shop warm-up differed by 1,233,291 pixels, all present in the baseline repeat. The precise source of that capture variability remains unconfirmed.

## Checks and handoff

All five passed on the final source. The Home test harness now loads the real category strip.

|Check|Result|
|---|---|
|`npx tsc --noEmit`|Passed|
|`npx eslint src --quiet`|Passed|
|`npm run i18n:check`|908 matching keys|
|`npm test`|1,043 passed in 106 files|
|`npm run build`|Passed with existing warnings|

Code checkpoints are `7fd08723` (menu), `5fca79d9` (short 404), `60766c98` (Home) and `702679f8` (intermediate 404). The 16 linked JPGs are each below 150 KB. The largest is 61,474 bytes. No physical phone, live service or other browser engine was tested.
