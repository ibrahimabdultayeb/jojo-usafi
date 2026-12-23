# Family card review · 23 December 2026

[All three cards with quantities](quantity-controls.png) · [Before and after at 390px](compact-comparison.png) · [Stock states in Kiswahili](after-compact-360-sw.png)

Regular and list cards used to show a cart note after Add. All three now use the desktop quantity control. The blue plus stays under the thumb while the pill grows to the left. At one, a bin replaces minus. Removing the last item restores the plus. Each size remembers its own quantity. There is no extra cart note or pop-up.

## Motion

Each sheet shows three cards before opening, at 75, 170 and 300ms, then at 50 and 300ms while closing. English shows a regular stock item. Kiswahili shows low stock.

| Viewport | English | Kiswahili |
|---|---|---|
| 360px | [Frames](frames/stepper-360-en.png) | [Frames](frames/stepper-360-sw.png) |
| 390px | [Frames](frames/stepper-390-en.png) | [Frames](frames/stepper-390-sw.png) |
| 820px | [Frames](frames/stepper-820-en.png) | [Frames](frames/stepper-820-sw.png) |
| 1440px | [Frames](frames/stepper-1440-en.png) | [Frames](frames/stepper-1440-sw.png) |

The 300ms spring uses `cubic-bezier(0.34,1.45,0.64,1)`. The count and bin fade in after 100ms. On removal the count clears in 50ms, before the plus reaches it. The compact stock tag returns after 160ms. Reduced motion skips the spring. Only the card being operated animates.

The plus and minus each have a 44 × 44px target. The whole strip blocks taps through to the photo. Two and three column phone grids use the photo corner. The control fits beside the price on list cards from 316px wide and other tablet or laptop cards from 232px wide. Narrower cards use the photo.

## Grid

| Viewport | Columns | Compact card | Height ÷ width | Screenshots |
|---|---:|---:|---:|---|
| 320px | 2 | 140 × 218 | 1.56 | [Before](before-compact-320.png) · [After](after-compact-320.png) |
| 360px | 3 | 104 × 179 | 1.72 | [Before](before-compact-360.png) · [After](after-compact-360.png) |
| 390px | 3 | 114 × 192 | 1.68 | [Before](before-compact-390.png) · [After](after-compact-390.png) |
| 1440px | 5 | 184 × 263 | 1.43 | [Before](before-compact-1440.png) · [After](after-compact-1440.png) |

At 320px three columns would leave just 3px between the two targets for the quantity. The review grid uses two columns below 360px.

[Regular before](before-regular-390.png) · [Regular after](after-regular-390.png) · [List before](before-list-390.png) · [List after](after-list-390.png).

The first three rows at 390px save 231px. Compact names reserve two lines and use an ellipsis when necessary. The link retains the full name and size.

## Local checks

Merged setup through `0c58a227`. Code checkpoints `c3f8c251` and `e665a2cc`. Used `. ./scripts/dev/Use-LocalSupabase.ps1` and port 3402 with 48 real families and 95 sizes.

- `check.mjs` at 320, 360, 390, 430, 820, 1180 and 1440px, then `--touch` through 1180px. All three densities, EN and SW, defaults, low stock, sold out, mixed carts and stock limits. **14,976 measurements across 7,728 rows** including singletons. Maximum difference **0.029px** against 0.5px allowed across photos, pack bottoms, names, sizes, prices, buttons and card edges.
- `motion.mjs` captured 144 browser frames. One mounted pill, zero measured movement of cards, text or plus buttons during transitions and rapid taps. No bounce on saved-cart load or another card showing the same size. Adding from 98 reached 99 and disabled the plus.
- `interactions.mjs` passed keyboard focus, size changes, live-region text, stock limits, sold-out selection, reduced motion and all 95 product destinations without JavaScript in both languages.
- Typecheck, 2,547 translation keys, 1,824 unit tests, ESLint and the production build passed. All 17 lint warnings were outside the changed files. The Home test also logged a warning about `prefetch` on its mock link.
- Both local production requests to `/dev/family-card` (default and Kiswahili stock view) returned 404 with noindex and no card markup. Port 3402 stopped.

## Reuse

Home’s existing `AddToCartControl` inherits the pill. The development examples exercised that wrapper and standalone `CardStepper` controls for search and cart suggestions on one SKU. Search can pass its history callback as `onAdd`. Its current `QuickProduct` still uses its own button. Cart suggestions were tested as an example only. No FamilyCard placement on Shop or Home.

Local Chromium emulation only. No physical device, screen reader, authenticated checkout or analytics delivery check. No database writes, push or deployment.
