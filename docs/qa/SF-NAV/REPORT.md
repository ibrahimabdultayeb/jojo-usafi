# SF-NAV storefront audit

## Owner checks

| Item # | Owner's words | What changed (files) | How verified | First check | Recheck | PASS/FAIL |
|---|---|---|---|---|---|---|
| 7 | Search bar: When opened, a scrollbar briefly appears in the dropdown and then disappears. | Header.tsx opts into a stationary fade in AnimatedList.tsx. showroom.css keeps one native scroll area. | Measured excess height during opening and after settling. Scrolled a constrained list at 440px height. | 14px before, 0px after | 0px, list scrolls | PASS |
| 8 | Navigation menu icon: Keep the circular background visible all the time instead of only on hover. Change the background color on hover, as with the cart icon, but don't exactly match the cart icon's color. | Header.tsx uses a blue circle with a darker hover and focus fill. | Compared computed colours and hover frames. | #dbeafe to #b7d6ff | Same, distinct from cart | PASS |
| 9 | Navigation menu: A horizontal scrollbar appears below the categories when hovering over them. | StaggeredMenu.tsx removes row translation, limits grid width and wraps labels. | Compared scroll and client widths on the list and navigation while hovering each link. | Overflow reproduced, then cleared | All fit | PASS |
| 10 | Navigation menu: The space at the top left, beside the Close control, looks too empty. | Header.tsx passes the configured logo through StaggeredMenu.tsx to Logo.tsx. | Checked the localised home URL and clicked the logo to dismiss. | Both home links work | Both work | PASS |
| 11 | Capitalize the first letter of each word in the category titles. | Verification only. No label or case override. | Read actual category strings in both languages. | Laundry care, Usafi wa nyumba | Same | Pending SF-LABELS |
| 12 | Highlight the language section by giving it a background color. | StaggeredMenu.tsx uses white text on deep blue. | Compared computed background with the category panel. | #234f94 | Same | PASS |
| 13 | Give the category section a background color as well. | StaggeredMenu.tsx groups heading and links on pale blue. | Checked panel colour and wrapping. | #edf4ff | Same | PASS |
| 14 | The hover effect on the category items is very bad and inconsistent… The colored rectangle extends too far to the right of the category; remove that effect. On hover, underline only the category words, not the whole row. | StaggeredMenu.tsx applies underline to the label span. | Hovered every category and checked transparent rows. Focused a category by keyboard. | Label underlined | Same | PASS |
| 15 | Replace the green dots beside the category links with up-right-pointing arrows. On hover, the arrow disappears toward the top right, and another arrow appears from the bottom left toward the top right, replacing the first arrow. On unhover, the same forward animation repeats instead of reversing. | ArrowSwap.tsx and ArrowSwap.module.css use two clipped paths and separate forward animations. StaggeredMenu.tsx supplies the group. | Sampled both directions at 0%, 50% and 100%. Checked reduced motion. | Both swaps run | No motion when reduced | PASS |
| 16 | When the language is changed, the menu closes. Keep the menu open after changing the language. | LanguageSwitcher.tsx stores a one-use destination. Header.tsx, StaggeredMenu.tsx and SlideOver.tsx restore the menu and focus. | Switched both ways, checked pressed button focus, dismissed and reloaded. | Open and focused | Reload stays closed | PASS |
| 19 | Cart: Fix the rectangular outline that briefly appears around the Close button when closing the cart. | CartDrawer.tsx removes the pressed inset style and keeps keyboard focus visible. | Compared mouse-down shadows, touch press and keyboard focus. | 2px inset removed | Pointer clear, keyboard ring visible | PASS |

## Evidence and repeat checks

Playwright Chromium used the local production build at `http://127.0.0.3:3001` with a saved language preference and local Docker catalogue. Each pass opens new browser contexts for English and Kiswahili at 390, 768 and 1440 CSS pixels. The baseline is English at 390 and 1440. The 768 checks use assertions only.

JPEG names begin with the phase, language and width. The suffix identifies the check.

- `07` shows the search list. `08-rest` and `08-hover` show the menu trigger.
- `menu` shows items 9–15 together. `15-enter` and `15-leave` show the last link under the pointer and after it leaves.
- `16-start` and `16-end` show the two sides of the language navigation.
- `19` shows the cart before pressing Close, while pressed and after dismissal.
- Frame numbers 0, 1 and 2 indicate start, middle and end. The runner samples browser animations at controlled times. Geometry and computed styles supplement screenshots because headless Chromium can hide native scrollbars.

For hero reuse, put `className="group"` on the button or link and render `<ArrowSwap size={18} />` inside it. The SVG inherits the text colour and is hidden from screen readers.

## Build and limitations

Baseline `f1ec636`. Implementation `5f56a2d` includes setup through `a3d2f96`. The final merge check was up to date. Item 11 is pending SF-LABELS. Recheck the text once that work lands.

- Passed `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check` (858 keys), `npm test --silent` (1,015 tests across 99 files) and `npm run build` (224 pages). The build used the existing Docker-only environment from ADM-TOOLBAR/local.mjs.
- Ran `node docs/qa/SF-NAV/check.mjs after` and then `node docs/qa/SF-NAV/check.mjs recheck`. Six fresh contexts completed per pass. See [browser results](results.txt). All 114 JPEGs verified at their named widths, maximum 113,468 bytes.
- Chromium touch events at 390px are simulated. Keyboard, focus and reduced motion were checked in the browser. No physical-device or screen-reader session was run. Restoring the menu across language layouts requires session storage.
- Local server stopped. No hosted database, reset, seed, migration, push or deployment.
