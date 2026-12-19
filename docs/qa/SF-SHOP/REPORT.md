# SF-SHOP storefront review

19 December 2026 · Local review only · Base `f1ec636`

## Audit results

| Item # | Owner's words | What changed (files) | How verified | First check | Recheck | PASS/FAIL |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | Product cards: Keep the background glow on hover, but remove the card's upward movement. | `ProductCard.tsx` and `card-controls.test.ts` keep the hover shadow and drop the vertical translation. The homepage has separate CSS. | Measured the card top before and after hover and compared shadows. | Shop and related cards stationary. Homepage still moves 4 px. | Grid and related 0 px. Shelf 4 px. Preview 0 px. | **FAIL on homepage** |
| 17 | Products page: Returning from a product detail page takes me back to the top. Restore the previous scroll position so I return to where I was. | `ShopReturn.tsx`, `LoadingLink.tsx`, `ShopView.tsx` and the Shop link in the `ProductView.tsx` breadcrumb preserve the listing URL, scroll offset and product focus. | Opened a deep product, returned via Back and the Shop breadcrumb, then repeated with category, brand, sort and search together. | Exact URL and position. | Matched in EN and SW at all three widths. | **PASS** |
| 18 | Buttons: Remove the Start shopping button's animation from normal buttons throughout the website. | Native buttons and links in `CartView`, `CheckoutView`, `TrackOrderView`, `ShopView`, `CartDrawer`, `ReportIssue` and `RecoverySurface`. Static gradient in `globals.css`. | Checked all source uses and counted animated borders in Chromium. | Only the hero has one. | One on the hero, zero on standard actions. | **PASS** |
| 20 | Category filter: Show the loading animation on the category that was clicked, rather than beside the sort control. | `FilterTabs.tsx` and `FilterTabs.css` use the existing PendingContent lattice and a live status. The hidden label keeps its width. | Delayed the local category response by 950 ms for an observable loading frame. There is no artificial delay in the app. | Click, in-place loader, restored label. | Enter key, same three widths and stable label. | **PASS** |
| 21 | Breadcrumbs: Make the text a little larger. Keep breadcrumb items as links, not buttons, and use a subtle color change on hover. | Shared `Breadcrumbs.tsx` and `globals.css` across Shop, Cart, Checkout, Track Order and Contact. Product uses the same styles within its existing nav. | Checked actual anchors, current page, size, hover colour and overflow. | 15 px text, 36 px Shop link height. | One current page and no link smaller than 24 px. | **PASS** |

## Display and navigation checks

Tested the production build on `127.0.0.4:3004` against the shared local Docker catalogue. No order was placed. There was no reset, seed, migration, hosted connection, push or deployment. The local review server was stopped. Other workers' servers were left alone.

- Before edits, the shop card moved up 4 px. On returning from the title link, the measured offsets changed from 11,060 to 10,371 px at 390 and 5,279 to 5,182 px at 1440. The original run showed drift without reproducing a full reset to zero. Playwright can also scroll a title link into view, so final runs clicked the visible card centre and checked the exact offset.
- The full catalogue had 95 cards. The 60th card was opened from a name-sorted list. Browser Back and the product's Shop link were checked separately. The current grid renders every result, with no load-more or page counter. Filtered checks used a product's category, brand and first name word with ascending price sort.
- First pass used pointer input. The second pass started new browser contexts with reduced motion and activated the category by keyboard. One exploratory run hit a 12-second grid wait. The full runs used a 25-second timeout and compared both offsets and URLs.
- Category measurements in CSS pixels were identical across all three screen widths.

| Language | Label | Spinner | Restored label |
| --- | ---: | ---: | ---: |
| English | 122.828125 | 122.828125 | 122.828125 |
| Kiswahili | 82.71875 | 82.71875 | 82.71875 |

- The selected category, resting category, action gradient at its lightest endpoint and breadcrumb hover colours measured 5.40:1, 5.31:1, 6.93:1 and 7.13:1. Axe can leave layered or gradient text unresolved. The storefront's native scrollbar remains `#2b5fae` on `#e8eef6`.
- `npx tsc --noEmit`, `npx eslint src --quiet`, `npm run i18n:check`, `npm test --silent` and `npm run build` passed. The shop fixture in `home-sections.test.ts` now loads the breadcrumb and grid wrapper. All 1,016 tests in 99 files passed.

### Measurements

[Both browser runs](measurements.json) cover English and Kiswahili at 390, 768 and 1440 px. No horizontal page overflow was detected. The Back and Shop link offsets below matched the starting positions in both runs.

| Width | Deep list EN and SW | Filtered EN | Filtered SW |
| --- | ---: | ---: | ---: |
| 390 | 11,052 | 2,968 | 3,000 |
| 768 | 8,003 | 2,383 | 2,383 |
| 1440 | 5,271 | 1,700 | 1,700 |

The 36 targeted axe scans covered product breadcrumbs, category controls and empty cart actions. No colour-contrast violations were reported. Axe marked 96 node checks inconclusive across the repeated scans. The checks cover these components, without a full audit of every page state.

## Before and after

48 JPEGs, all below 150 KB. English Chromium captures at 390 and 1440 CSS pixels. Both languages were checked numerically at all three widths.

| Item and state | Before | After |
| --- | --- | --- |
| 3 · Hover | [390](before-en-390-03-hover.jpg) · [1440](before-en-1440-03-hover.jpg) | [390](after-en-390-03-hover.jpg) · [1440](after-en-1440-03-hover.jpg) |
| 17 · Before opening | [390](before-en-390-17-deep.jpg) · [1440](before-en-1440-17-deep.jpg) | [390](after-en-390-17-deep.jpg) · [1440](after-en-1440-17-deep.jpg) |
| 17 · Back | [390](before-en-390-17-back.jpg) · [1440](before-en-1440-17-back.jpg) | [390](after-en-390-17-back.jpg) · [1440](after-en-1440-17-back.jpg) |
| 18 · Empty cart | [390](before-en-390-18-cart.jpg) · [1440](before-en-1440-18-cart.jpg) | [390](after-en-390-18-cart.jpg) · [1440](after-en-1440-18-cart.jpg) |
| 20 · Label | [390](before-en-390-20-label.jpg) · [1440](before-en-1440-20-label.jpg) | [390](after-en-390-20-label.jpg) · [1440](after-en-1440-20-label.jpg) |
| 20 · Pending | [390](before-en-390-20-loading.jpg) · [1440](before-en-1440-20-loading.jpg) | [390](after-en-390-20-loading.jpg) · [1440](after-en-1440-20-loading.jpg) |
| 20 · Loaded | [390](before-en-390-20-ready.jpg) · [1440](before-en-1440-20-ready.jpg) | [390](after-en-390-20-ready.jpg) · [1440](after-en-1440-20-ready.jpg) |
| 21 · Shop | [390](before-en-390-21-shop.jpg) · [1440](before-en-1440-21-shop.jpg) | [390](after-en-390-21-shop.jpg) · [1440](after-en-1440-21-shop.jpg) |
| 21 · Product | [390](before-en-390-21-product.jpg) · [1440](before-en-1440-21-product.jpg) | [390](after-en-390-21-product.jpg) · [1440](after-en-1440-21-product.jpg) |

Additional breadcrumb and action checks

| Route | After |
| --- | --- |
| checkout | [390](after-en-390-21-checkout.jpg) · [1440](after-en-1440-21-checkout.jpg) |
| contact | [390](after-en-390-21-contact.jpg) · [1440](after-en-1440-21-contact.jpg) |
| track-order | [390](after-en-390-21-track-order.jpg) · [1440](after-en-1440-21-track-order.jpg) |
| shop-empty | [390](after-en-390-21-shop-empty.jpg) · [1440](after-en-1440-21-shop-empty.jpg) |

## Homepage handoff

The featured shelf is a separate implementation in `src/views/showroom.css`. The homepage edit boundary limits this branch to StarBorder usage there. The current shelf retains its original 4 px lift. The [two-rule patch](featured-shelf.patch) is for the homepage worker. It changes the transition to shadow only and replaces the lift with a soft blue glow. It passed `git apply --check` against this checkout.

The proposed state below is a **browser-only CSS preview**. The screenshot is separate from the shipped-source checks above. The preview measured zero vertical movement.

| Current shelf | Proposed shelf |
| --- | --- |
| [390](shelf-current-390.jpg) · [1440](shelf-current-1440.jpg) | [390](shelf-proposal-390.jpg) · [1440](shelf-proposal-1440.jpg) |
