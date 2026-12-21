# Staff admin lists and alignment

**20 December 2026 · Local review**

The “to collect” caption now sits on the same baseline as the amount at all three screen widths. Rows grow and fade in as they enter view. Failed zone saves and invitations keep the draft and offer **Retry**.

**One currency handoff remains.** The admin formatter now shows **TZS 32,200**. The only visible “TSh” found in the final page checks was in the separately owned Overview KPI card. The Overview worker can now use `CURRENCY_LABEL` from `src/lib/admin/format.ts`. I left those files alone.

## What changed on screen

| Alignment | Before | After |
| --- | --- | --- |
| Amount and caption | ![Previous centre alignment](original-pill.jpg) | ![Shared baseline](aligned-pill.jpg) |

The close-ups compare the old and new alignment rules on the same amount in the browser, keeping the TZS label constant. The measured baseline difference fell from 0.83 px to 0 px at 390, 1440 and 2560 px. The kit’s currency units and figures also measured 0 px apart vertically at their baselines.

The pairs below are screenshots from the original and updated local builds. Names and phone numbers in Orders are masked.

| View | Before | After |
| --- | --- | --- |
| Stat tiles and currency at 390 px | [Before](before-kit-390.jpg) | [After](after-kit-390.jpg) |
| Inventory columns at 390 px | [Before](before-inventory-390.jpg) | [After](after-inventory-390.jpg) |
| Orders and counts at 1440 px | [Before](before-orders-1440.jpg) | [After](after-orders-1440.jpg) |
| Product prices, quantities and switches at 2560 px | [Before](before-products-2560.jpg) | [After](after-products-2560.jpg) |
| Editing a zone after an interrupted save | [Before](before-zone-390.jpg) | [After](after-zone-390.jpg) |
| Inviting a staff member after an interrupted save | [Before](before-invitation-1440.jpg) | [After](after-invitation-1440.jpg) |

I centred filter counts, badge text and switch thumbs, aligned labels with icons and gave amount and quantity columns equal-width digits and a shared right edge. The four inventory quantities also share a horizontal line when a heading wraps.

## Row entrances and keyboard control

![Four frames of the Inventory entrance](list-entrance.jpg)

These are timed frames from the actual 390 px Inventory view. I paused the browser animations at the times shown. Rows start at 70% size, with 24 ms between starts up to a 120 ms maximum. Each group settles together at 440 ms. Reduced motion uses a 120 ms fade without scaling or stagger.

The existing shared list now applies this treatment to Orders, Order Issues, Products, Inventory, Customers and the customer timeline, Activity Log, Team & Permissions, Delivery Zones, Catalogue Sync history and Media Library. Reports, More and other lists using the shared component also benefit. The storefront retains its original entrance style. The [React Bits Animated List](https://reactbits.dev/components/animated-list) adaptation and credit are documented in `THIRD_PARTY_NOTICES.md`.

- Up and Down highlight adjacent rows. Home and End jump to the limits. Enter uses the row’s existing link, edit button or disclosure. Read-only rows have no invented action. Arrow navigation does not select destructive buttons.
- At phone and desktop widths, Enter opened the intended order and zone editor. Sorting and changing pages kept the 25-row table intact. The previous rows exited and the new page had one table body.
- A [55-row cost preview](1440-preview.jpg) showed a fade only where more rows were available. End reached the last row. This was an unsaved local CSV preview.
- The local Catalogue Sync history was empty. A separate browser-only fixture with 20 examples checked the populated history, fades and keyboard navigation at 390 and 1440 px. No sync was started.

## Phone performance

One visibility observer watches all rows in a list. Scrolling does not measure individual rows. The first implementation restarted a partially visible row as it shrank past the viewport edge. After the fix, a phone scroll that started 17 entrances for six rows started exactly six.

I measured a repeated 1,490 px scroll on a warmed 25-row page in Chromium at 390 × 844 with 4× CPU throttling. The table shows the range of two final runs over 940 ms each. Layout counts are for the whole page.

| Page | Rows entering | Script time | Layouts | Style recalculations |
| --- | ---: | ---: | ---: | ---: |
| Inventory | 6 | 2.03–2.20 ms | 2 | 12–13 |
| Orders | 5 | 1.31–2.46 ms | 2 | 9 |

Finishing animations together cut the earlier staggered version’s layout counts from seven to two on Inventory and six to two on Orders. A first Inventory scroll while the full audit was running measured 26 ms of script and 19 layouts. The warmed figures do not represent initial loading or a physical phone.

## Failed saves and invitations

The [browser regression test](retry.mjs) interrupted requests before they reached the server. It covered a new inactive zone, an edited zone and a staff invitation at 390 and 1440 px in English and Kiswahili. All 12 cases showed **Retry** or **Jaribu Tena**, retained their entries and let staff change the draft before retrying. Each click made one attempt. No invitation was sent and no zone was changed.

## Currency and storefront follow-up

Both staff dictionaries and the Catalogue Sync price comparison now use TZS. The parser still accepts both TSh and TZS. The Overview worker should also update the old currency check in `JourneySummary.test.ts` alongside `KpiCard.tsx`.

The public shop still uses `src/lib/site.ts` and `src/lib/format.ts`. Its current display locations are listed here for the owner’s decision.

| Area | Files |
| --- | --- |
| Product and home displays | ProductView, ProductCard, PdpAddBar, QuickProduct, FeaturedShelf, Showroom |
| Cart and checkout | CartView, CartDrawer, CheckoutView, OrderReceived |
| Other customer pages | ContactView, TrackOrderView |

## Verification

The local build used only Supabase at `127.0.0.1:54321`. The server on port 3014 was stopped after testing. I checked all 26 admin routes or page states in English at 390 × 844, 1440 × 960 and 2560 × 960, plus 11 Kiswahili pages at 390 px. All 89 visits per pass loaded without page-wide horizontal overflow or console errors. Protected pages were checked without editing their files. The phone checks used browser emulation.

| Check | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npx eslint src` | Passed with three existing warnings in QuickAdvance, PdpAddBar and PhotoZoom |
| `npm test` | 1,136 passed in 120 files |
| `npm run i18n:check` | 1,736 keys matched |
| `npm run build` | Passed |

The merge was clean at `0583818c`. Changes were committed locally through `2fa38c44` before the evidence commit. Nothing was pushed or deployed.
