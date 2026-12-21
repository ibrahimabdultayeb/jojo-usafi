# Glide Select across Jojo Usafi

All seven remaining dropdowns now use Glide Select. The only native select left in `src` is the hidden field that submits values and handles required choices. The other search hit is the unchanged StableText comment.

[Compare closed and open menus](index.html) · [Check results](checks.json) · [Form and keyboard results](actions.json)

## What changed

- Matched [React Bits Glide Select](https://reactbits.dev/micro/glide-select) for corner placement, the 180 ms opening, 120 ms closing, 220 ms highlight and three sizes. The checked row rests at 60% highlight. Jojo colours, icons, scrolling, viewport placement, validation and keyboard support remain. After merge f9f52adc, [Products sort in Chromium at 1440 × 388](scrollbar-1440.png) used the shared 8 px scrollbar with a rounded thumb (999 px radius) and scrolled through all 33 px of overflow.
- Replaced the issue type, goal measure and start date, Products filters and sort, Orders filters and sort, and the shared page size picker. On phones the four Orders shortcuts now occupy two rows. The original multi-select filter panel remains available.
- Fixed a cut-off Kiswahili sort label and a tap that moved focus away from disabled choices. Updated the React Bits credit. The downloaded source stayed in ignored `tmp/`.

## Local checks

App commit `92a32396` includes setup `819a607c`. TypeScript, the build, 1,679 unit tests and 2,475 English and Kiswahili translation keys passed. ESLint reported no errors and 11 warnings outside the changed files. The tests also printed existing Vite configuration and mock-link warnings.

Chromium used a private local Supabase stack with synthetic orders and signed-in Owner and order staff accounts. The issue form rejected a missing choice, saved the selected kind and reset. The Owner saved a goal with the chosen measure and date. Order staff had no goal editor. Tests covered repeated filters, a zone containing a comma, default sort, page reset and saved page size.

Tab, Shift+Tab, Enter, Space, arrows, Home, End, typeahead and Escape passed. [Separate component checks](component.json) covered tags, dragging, position memory, long lists, busy and disabled controls.

## Screenshots and motion

[88 comparisons](screens.json) use 42 shared closed views and 88 open views at 390 and 1440 pixels in both languages. [Additional width checks](widths.json) cover 430, 768, 1024, 1920 and 3440 pixels.

[28 opening and selection sequences](frames.json) sampled 2,368 frames. Measured dropdown slots, headings, surrounding fields and page controls moved **0 pixels**. Results and active filter chips were allowed to update. Reduced motion removed the pop and glide.

## Limits and next steps

These are local Chromium results. No live database, push or deployment was involved. Review the phone Orders shortcuts in the gallery before integrating the branch.
