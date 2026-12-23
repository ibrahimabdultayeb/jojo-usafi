# TZS-LABEL — storefront money is written TZS, never "TSh"

Owner, 2026-12-23: "instead of TSh, use TZS". Branch `granular/jojo-content-localisation-3dce0b`, merged with `setup/granular-workspace-2026-12-09` (64af6c2d) first. Local only — no live site, push or deploy.

## Result
**Done.** Every amount a shopper reads is now "TZS 34,000" — product cards, product page and its sticky bar, cart drawer, cart, checkout, receipt, Track Order, home shelf and hero list, in English and Kiswahili. A rendered sweep of 84 screens (680 prices) found **no "TSh"**, **no price split from its label, clipped or off-screen**, and **no layout change caused by the wider label**. A new test fails the build if "TSh" comes back.

## What changed
| Where | Change |
|---|---|
| `src/lib/site.ts` | `currency: "TSh"` → `"TZS"`. This one setting feeds every storefront price (`formatPrice`, the card/product-page label), so it fixes them all at once. Now equal to the admin's `CURRENCY_LABEL` (already TZS). |
| `src/lib/sheets/create.ts` | Staff-facing refusal "TSh 128 is too low…" → "TZS 128 is too low…". |
| `scripts/qa-deployed.mjs` | Expected "TSh" on the live shop page — would have failed after this change. Now requires "TZS <amount>" in the visible text (scripts and tags stripped, so the ISO code in JSON-LD cannot fake a pass) and fails on any "TSh". Not run (live site). |
| `scripts/launch-check.mjs`, `tests/db/11-real-sheet-inspection.test.ts` | Printed report lines now say TZS. |
| Comments and test names | `format.ts`, `money.ts`, `delivery.ts`, `sync.ts`, `customers.ts`, admin progress `rules.ts`/`keys.ts`, `label-case.ts`, a few test titles. No behaviour. |
| `src/views/ProductView.tsx`, `src/components/product/pdp-mobile.css`, `src/components/product/PdpAddBar.tsx` | Two phone fixes, see below. |
| **New** `src/lib/currency-label.test.ts` | The guard (14 tests). See "Checks run". |

**Not changed, on purpose:** stored data, migrations, numbers, `CURRENCY_CODE = "TZS"` / `priceCurrency` in structured data (already the ISO code), and `ArrowSwap`, `SlideOver`, `StaggeredMenu`, `mobile-navigation.css` (another worker's files — the guard test stubs ArrowSwap rather than loading it).

Searched and found nothing else to change: both dictionaries, homepage copy, default site content, category/badge labels, `public/`, emails (none are sent), WhatsApp and share messages (they carry the order number, not money), SEO/meta text (no prices), and no `Intl` currency formatting (which would print "TSh" by itself).

## Still accepted on input
People and older Sheet cells still say "TSh", so both readers keep accepting **both**, in any capitalisation:
- typed amounts — `parseMoneyInput` (`src/lib/domain/money.ts`): new test covers "TZS 34,000", "tzs34000", "Tzs 34 000", "TSh 34,000", "Tsh34,000", "TSH 34000", "tsh 34,000";
- Google Sheet prices — `shillings()` in `src/lib/sheets/rows.ts`: `plan.test.ts` now reads "TSh 36,000", "TZS 36,000", "tzs 36000", "Tsh36,000".

A search for "TZS 50000" is also refused as a search label, like "TSh 50000" already was (`search.test.ts`).

## Database and stored content
**Nothing in the database writes "TSh" to the screen — reported, nothing migrated.**
- `supabase/migrations/**`: no "TSh" anywhere, so no function, view or default they create can print it (true for the hosted project too).
- Local database, read-only scan ([db-tsh-scan.sql](db-tsh-scan.sql) → [db-tsh-scan.txt](db-tsh-scan.txt)): 0 functions, 0 views, 0 column defaults, 0 rows across 171 text/JSON columns, with 201 products, 308 orders, 5 zones and the settings row present.
- The database returns money as **numbers** (e.g. `jojo_track_order`); the app adds the label.
- **Not checked:** text the owner typed into the *hosted* project (product descriptions, site settings, announcement bar). This task was local-only. The same `.sql` file is read-only and can be run there.

## Visual check (320 · 360 · 390 · 1440, EN + SW)
Local production build on port 3403 against local Supabase (`. ./scripts/dev/Use-LocalSupabase.ps1`); every other address was blocked, page-view beacons dropped. Tool: [capture.mjs](capture.mjs); raw numbers: [results-en.json](results-en.json), [results-sw.json](results-sw.json).

States per language and width: home hero list, home shelf, shop cards, product page price + sizes, sticky bar (empty and with a cart), cart drawer, cart page, checkout, receipt, Track Order. Stress data: the priciest published product (Zaptic Antiseptic 5L, TZS 50,000) and a cart of 35 items totalling **TZS 1,730,000** (seven digits). Receipt and Track Order use a local **demo** order (JU-900082, TZS 711,800) through the checkout's saved-receipt screen — **no order was placed**.

For every visible "TZS <amount>" the tool checks that the label and its own amount share a line, nothing is cut off or past the edge, and — by swapping the text back to "TSh" in place and re-measuring — whether the wider label moved anything.

| | EN | SW |
|---|---|---|
| Screens / prices checked | 42 / 340 | 42 / 340 |
| "TSh" on page (text or HTML) | 0 | 0 |
| Label split from its amount | 0 | 0 |
| Cut off / past the edge | 0 | 0 |
| Layout moved by TZS vs TSh | 0 | 0 |

The wider label changed no line count and no row height anywhere: on product cards at 320 the Add button already sat below the price with "TSh" and still does.

| | |
|---|---|
| ![Shop cards, EN 320](shots/shop-cards-en-320.png) | ![Cart drawer, SW 320](shots/cart-drawer-sw-320.png) |
| Shop cards, EN 320 | Cart drawer with a seven-digit subtotal, SW 320 |
| ![Home shelf, SW 360](shots/home-shelf-sw-360.png) | ![Hero list, EN 1440](shots/home-hero-en-1440.png) |
| Home shelf, SW 360 | Home hero list, EN 1440 |

Full pages: [receipt, SW 320](shots/receipt-sw-320.png) · [Track Order, EN 320](shots/track-order-en-320.png).

## Two pre-existing phone issues fixed
Both looked the same with "TSh" (the swap test proves it), but they put money on screen badly, so they are fixed here:

1. **Product page size buttons at 320** — three sizes share the row, and "TZS" / "50,000" split onto two lines, left-aligned, in one button. Now the unit and the number are two unbreakable pieces, and on phones the unit is drawn a little smaller — the same small-unit/big-number style as the main price above. Five-digit prices fit on one line; a longer amount (live 20L sizes) can only break *between* unit and number, centred. Nothing changes at 640px and wider.
2. **Sticky bar with items in the cart, at 320 and 360** — a large total showed as "TZS 1,…" because "View Cart · 35 items" took 12rem. Under 390px the button now keeps the Add width and says "View Cart" / "Ona Kikapu" (exactly what the inline Add row already says; the count is right under the total), and under 360px the total is 16px instead of 18px. "TZS 1,730,000" now shows in full at 320. At 390 and wider: unchanged.

| | | |
|---|---|---|
| ![Sizes, EN 320](shots/pdp-sizes-en-320.png) | ![Sticky bar, SW 320](shots/pdp-bar-cart-sw-320.png) | ![Sticky bar, EN 390](shots/pdp-bar-cart-en-390.png) |
| Size prices on one line, EN 320 | Full total + "Ona Kikapu", SW 320 | Unchanged full label at 390 |

## Checks run
All on the final code, local only:

| Check | Result |
|---|---|
| `npm run typecheck` | pass |
| `npm run lint` | 0 errors, 18 warnings (was 19; none from this work — the PdpAddBar one is an older unused `quantity`) |
| `npm run i18n:check` | pass — 2,529 keys, EN + SW in sync |
| `npm test` | 164 files, **1,804 tests pass** |
| `npm run build` (local Supabase env) | pass |
| Rendered sweep (`capture.mjs`) | 84 screens, 680 prices, 0 problems (table above) |

**The guard — `src/lib/currency-label.test.ts`** fails if "TSh" (any capitalisation, or "TShs") reaches:
1. the label setting or any formatter (`site.currency`, `formatPrice`, admin `formatTsh` all write TZS; the admin label must equal the storefront's);
2. any string in the English or Kiswahili dictionary, homepage copy, default site content, category or badge labels (failures name the key);
3. any string, template or JSX text anywhere in `src` (failures name file and line; comments and the parsers' regex are ignored by design);
4. the **rendered** product card, home shelf, hero list and order receipt, EN and SW — which must also show "TZS <amount>" for every price.

Proved it bites: with "TSh" put back in `site.ts` and in one Kiswahili key, 12 of its 14 tests failed and pointed at `src/lib/site.ts:19` and `sw.adminProduct.moneyPrefix`; restored, all pass. Two more source checks in `pdp-phone.test.ts` hold the two phone fixes in place.

**Re-run the sweep:** start the local stack, `. ./scripts/dev/Use-LocalSupabase.ps1`, `npm run build`, start on port 3403, then `node docs/qa/TZS/capture.mjs <receipt.json> [en|sw]`, where `receipt.json` is any local order in the checkout receipt shape (`{ order: { orderNumber, totalTzs, subtotalTzs, deliveryFeeTzs, zoneName, address, paymentPreference, items[] }, name, phone }`). `TZS_SIZES=320` limits the widths.

## Limits and next step
- **Hosted content not scanned** (local-only task): if the owner ever typed "TSh" into a product description, site setting or the announcement bar on the live project, it will still show. Run `db-tsh-scan.sql` read-only there, then fix any hit by editing the text in the admin — no migration needed.
- `scripts/qa-deployed.mjs` was updated but **not run** (it targets the live site).
- Not covered by this sweep: the admin (already TZS since 20 Dec; guarded by the same test), tablets 430–1024px (no layout code changed there apart from the two phone-only fixes), landscape phones.
- With a seven-digit total in Kiswahili at 320, the cart summary's "Jumla Hadi Sasa" label sits on three short lines beside the big total. Same with "TSh", readable, left as is.
- **Next:** merge this branch into the setup branch, then run `qa-deployed.mjs` after the next deploy.
