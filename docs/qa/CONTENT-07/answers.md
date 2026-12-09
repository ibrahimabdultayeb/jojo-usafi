# CONTENT-07 — Content's answers to UX-02 (Kiswahili storefront)

Status: complete. Owner: Jojo — Content & Localisation. Answers `docs/qa/UX-02/review.md` Q1–Q5.
Base: main `setup/granular-workspace-2026-12-09` @ `8837067`, merged by fast-forward. Module commit: `3bcb743`.

## Summary

| Q | Answer |
| --- | --- |
| **Q1** | Category names now have a home: `src/lib/catalogue/category-labels.ts`, with EN and SW for all 5 categories, keyed by slug. The English follows the footer and tiles: **"Laundry care"** and **"Washroom"**. The Kiswahili reuses Kufulia, Bafuni, Usafi wa nyumba and Kujitunza, plus a **new** "Usafi wa magari" for Vehicle care 🗣. Not wired |
| **Q2** | A shorter badge is acceptable **only if** the layout fix isn't enough. The preferred option for native review is **"Maarufu"**, already the shop's word for best sellers ("Maarufu kwanza"). `labels.ts` is unchanged |
| **Q3** | **Yes.** Kitchen keeps its homepage position (after Laundry) in the footer and the filter strip, as one shared order that follows the Owner's tile order |
| **Q4** | **Menyu kuu** (main nav, and the mobile nav too), **Mahali ulipo** (breadcrumb), **Inapakia…** (loading, already used in 3 components) |
| **Q5** | The caption is hard-coded, so it is left to Frontend. It **misnames the product**: it should read **"Surfex Surface Sanitizer · 500ML"** in **both** languages, because it is a product name |

🗣 = needs a native Kiswahili reviewer. **Evidence:** source and catalogue snapshot, plus UX-02's captures and measurements. I didn't capture or run anything new in a browser.

## Q1 / K-1 — Category names

**Delivered:** `src/lib/catalogue/category-labels.ts` (commit `3bcb743`), built on the same pattern as the badge labels in `labels.ts`. It is a render-time map keyed by category **slug**, so the cached catalogue stays locale-free. `categoryLabel(category, locale)` returns the label, or the data's own `category.name` for a slug it doesn't know. The module is covered by `npm run i18n:check` (as `categories`, 5 keys) and by `category-labels.test.ts` (7 tests). It is **not wired** into any component.

| Slug | Product Master name (unchanged in data) | **English shown** | **Kiswahili shown** | SW status |
| --- | --- | --- | --- | --- |
| `laundry-care` | Laundry Care | **Laundry care** | **Kufulia** | Reused from the footer and tile 🗣 |
| `washroom-and-surface-care` | Washroom & Surface Care | **Washroom** | **Bafuni** | Reused from the footer and tile 🗣 |
| `housekeeping` | Housekeeping | **Housekeeping** | **Usafi wa nyumba** | Reused from the footer and tile 🗣 |
| `personal-care` | Personal Care | **Personal care** | **Kujitunza** | Reused from the footer and tile 🗣 |
| `vehicle-care` | Vehicle Care | **Vehicle care** | **Usafi wa magari** | **New** 🗣 |

🗣 = needs a native Kiswahili reviewer. The four reused words now also appear in new places (filter tab, breadcrumb such as "Mwanzo › Bidhaa › Bafuni", and the shop heading), so the reviewer should confirm them there too.

**Where the slugs come from.** They are read from the catalogue snapshot (`generated/catalogue.json`), not guessed. They are the same slugs `Footer.tsx` lines 18–19 and the homepage tiles already key on, and Design saw those footer labels render on the live site, so the first four match the live database. `vehicle-care` is confirmed by the snapshot only; UX-02 recorded the live tab's text, not its link. If the live slug ever differed, the module would show the database name: nothing breaks, it just stays English.

**Canonical English: why these spellings.**
- **Sentence case** ("Laundry care", not "Laundry Care"):
  - It matches the footer and homepage tiles, which already ship it.
  - It matches the labels sitting in the same strip: "All products" (`shop.filterAll`) and "Best sellers first".
  - Title Case is the Product Master's data style and stays in the data.
- **"Washroom", not "Washroom & Surface Care":**
  1. It says the same as the Kiswahili **Bafuni**, so the two languages name the same thing.
  2. Two of the three places (footer, tile) already say it.
  3. It is true of everything on sale in that category today: four Toilet Cleaner scents, Drain Flow Liquid, and Acidic Tile & Grout Cleaner. The only "surface" line, Scouring Powder (9 SKUs), has no approved photos and isn't on sale.
  4. It is the shortest option, and the tab strip already overflows at 390 px (K-4, UX-01b N-1).

  The tile's heading carries the detail ("Toilets, tiles & surfaces"). **Revisit** when Scouring Powder goes on sale (Content task).
- **"Vehicle care"** keeps the Product Master's words, in sentence case.

**Kiswahili for Vehicle care: "Usafi wa magari"** ("vehicle cleaning"). It mirrors "Usafi wa nyumba", and it is true of the only line in the category, Car Wash Shampoo. I chose it over "Utunzaji wa magari", which can read as mechanical servicing (oil, parts) the shop doesn't sell, and over bare "Magari", which can read as selling cars.

**Kitchen is not in this module.** It is a collection (`?need=kitchen`), not a catalogue category, so it keeps its words in `showroom-copy.ts` (`categories[1]`: "Kitchen" / "Jikoni").

**One name per language, guarded.** A test asserts that the module equals the footer and tile words (`showroomCopy(locale).categories[0, 2, 3, 4][0]`) in both languages, so the two can't drift before Frontend points the footer and tiles at this module.

**Two more places show English category names on `/sw`** that UX-02 didn't list:
- **`MobileMenu.tsx` line 96** is live (the phone menu's category list).
- **`CategoryStrip.tsx` line 66** is not rendered anywhere today. It is dead code: if it is ever revived, it must use `categoryLabel`.

**The footer leaves out Vehicle care entirely.** Its list is four hard-coded slugs (`Footer.tsx` lines 17–20), while the filter strip shows Vehicle care when it has products.

## Q2 / K-2 — A shorter best-seller badge?

**Yes, a shorter badge is acceptable, but only as a fallback.** First, Frontend's K-2 fix (`whitespace-nowrap` pills in a wrapping row) must have been measured and found not to be enough at 390, 430 and 768. `labels.ts` is **not** changed now.

Options, **for native review only**:

| Option | Letters | Width at 390 | Meaning | Content's view |
| --- | --- | --- | --- | --- |
| "Inayouzwa zaidi" (today) | 15 | 124 px (measured, UX-02) | "the one that sells most" | Keep it if the layout fix is enough |
| **"Maarufu"** | 7 | about 60–65 px (estimate) | "popular" | **Preferred fallback.** It is already the shop's word for best sellers: the sort "Best sellers first" is "Maarufu kwanza" (`sw.ts` line 174). It is a softer claim than "best-selling", and still true of a best seller |
| "Inauzwa sana" | 12 | about 100 px (estimate) | "sells a lot" | Keeps the sales meaning, but saves only about 25 px |

- Widths are estimates, scaled from the measured 124 px for 15 capital letters. They were not rendered.
- **Not** "Bora" or "Bora zaidi" ("best"). That is a quality claim, against the shop's "no best" rule (`docs/content/description-guide.md`).
- English stays "Best Seller".
- If a switch is made, it is a one-line change in `labels.ts`, and its test and `i18n:check` follow automatically.

## Q3 / K-4 — Where Kitchen sits

**Recommendation: yes. Use one order everywhere: the homepage tiles, the footer list and the shop filter strip.**

> All products → Laundry care → **Kitchen** → Washroom → Housekeeping → Personal care → Vehicle care
>
> Vehicle care has no tile, so it goes last.

Reasons:
1. **Recognition.** Shoppers arrive at Kitchen from a tile numbered "02" and from the footer. If they find it in the same place in the filter strip, they see at once where they are.
2. **It helps K-4 on phones.** At 390 px only about the first three tabs are visible (`sw-390-shop-kitchen.jpg`: "Bidhaa zote | Housekeeping | Laundry Ca…"). In this order, and with the shorter Kiswahili names from Q1, the start of the strip reads "Bidhaa zote | Kufulia | Jikoni", so Kitchen is likely in view. That is an estimate, not a measurement. It does **not** replace K-4's scroll-into-view fix, because any category can be the active one.
3. **"Kitchen last" was never decided.** It is how the code happens to add it, after the database list (`ShopControls.tsx` line 76).
4. **Follow the Owner's order, not a second list.** The Owner can reorder the homepage tiles (`shop_settings.category_order`, `Showroom.tsx` lines 142–145). The footer and the strip should use that same resolved order, so one reorder moves all three together.

**Side note (source only):** the Kitchen tile has no slug (`Showroom.tsx` line 30), so once the Owner sets a `category_order`, Kitchen sorts after every category the Owner placed. "Kitchen is 02" only holds while no order is set. Frontend needs a stable key for Kitchen in that list (for example `"kitchen"`) when it builds the shared order.

## Q4 / K-5 — Accessible labels in Kiswahili

Wording only. Frontend adds the dictionary keys.

| Where | Today | **Proposed EN** | **Proposed SW** | Notes |
| --- | --- | --- | --- | --- |
| `Header.tsx` line 84 | `aria-label="Main"` | Main navigation | **Menyu kuu** 🗣 | Builds on "Menyu" already in the dictionary (`header.menuTitle`, "Fungua menyu"). An everyday word, rather than the technical "urambazaji" |
| `MobileMenu.tsx` line 51 | `aria-label="Mobile"` | **Main navigation** (the same) | **Menyu kuu** (the same) 🗣 | It is the same menu with the same links, and the two never show together: the header nav is `hidden … lg:flex`, and the menu opens only below `lg`. If Frontend wants distinct names anyway: "Mobile navigation" / **"Menyu ya simu"** 🗣 |
| `ShopView.tsx` line 55, `ProductView.tsx` line 51, `CheckoutView.tsx` line 129 | `aria-label="Breadcrumb"` | Breadcrumb | **Mahali ulipo** 🗣 | "Where you are", which says what the trail is for. Alternative: "Njia ya ukurasa" ("page path") |
| `FilterTabs.tsx` line 14 | sr-only "Loading…" | Loading… | **Inapakia…** | **Already in use:** `PageRecovery.tsx` line 26, `LoadingLink.tsx` line 25 and `PageLoading.tsx` line 6 each hard-code `sw ? "Inapakia…" : "Loading…"`. It matches "Inapakia kikapu chako" and "Inapakia katalogi" |

🗣 = new wording, needs native review.

**Suggested keys:** use Design's names, or existing equivalents. There is no `a11y` or `common` group in `en.ts` today, so Frontend creates it:
- `a11y.mainNav`
- `a11y.breadcrumb`
- `a11y.mobileNav` (only if distinct names are kept)
- `common.loading`

One `common.loading` key can replace all four "Loading…" literals. `npm run i18n:check` picks up any new dictionary key automatically.

## Q5 — The Surfex caption

**The caption is hard-coded** in `SurfexStory.tsx` line 96, not in `showroom-copy.ts`, so I left the component (and the copy module) for Frontend.

**The bigger problem is the English itself: it misnames the product.**

| Source | Says |
| --- | --- |
| Caption today | "Surfex Surface **Cleaner &** Sanitizer · 500 ML" |
| The bottle in the poster (`public/showroom/surfex-poster.webp`) | "SURFEX SURFACE SANITIZER", 500ML |
| Product Master (`EP18-A07`, slug `surfex-surface-sanitizer-500ml`) | brand Surfex, "Surface Sanitizer", pack "500ML" |

It is a product name plus a pack size, and those are **never translated** (`docs/I18N.md`; UX-02 also excludes them from leaks). So the correct caption is **the same in both languages**:

| | Proposed |
| --- | --- |
| **EN** | `Surfex Surface Sanitizer · 500ML` |
| **SW** | `Surfex Surface Sanitizer · 500ML` |

- **Preferred:** render it from the product, not as copy. `HomeView.tsx` line 12 already finds `EP18-A07`; pass its name and `packSize` to `SurfexStory`, so the caption can never drift from the Product Master.
- **If it stays as copy:** add `surfexCaption` to `showroom-copy.ts` with identical EN and SW values, and add `"showroom.surfexCaption"` to `SHARED_ON_PURPOSE` in `scripts/i18n-check.mjs` (it is a product name). Otherwise the check reports it as untranslated.
- The pack size is written "500ML", as the Product Master and the product cards print it ("750ML", "5LT").
- No Kiswahili wording is needed here, so there is nothing to send for native review.

**Related, and now more visible:** the Surfex section's link "Explore surface care" / "Tazama bidhaa za kusafisha sehemu" opens `?category=washroom-and-surface-care` (`SurfexStory.tsx` line 88). But Surfex (`EP18-A07`) is in **Housekeeping** (noted in CONTENT-02). With Q1's label, the link now lands on a page headed "Washroom" / "Bafuni", which doesn't contain Surfex. Recommendation: point it to `?category=housekeeping`. The copy can stay; Design or the Owner may prefer to rename the link instead.

## For Frontend

1. **K-1: category names.** `import { categoryLabel } from "@/lib/catalogue/category-labels";` then call `categoryLabel(category, locale)` at:
   - `src/components/shop/ShopControls.tsx` line 75 (`label`);
   - `src/views/ShopView.tsx` line 46 (`heading`);
   - `src/views/ProductView.tsx` line 65 (breadcrumb) and line 198 (category row);
   - **`src/components/layout/MobileMenu.tsx` line 96** (not in UX-02).

   The module also exports `CATEGORY_LABELS`, `isKnownCategorySlug` and the type `CategorySlug`.
2. **One name per language.** In `Footer.tsx` lines 17–20 and the homepage tiles (`Showroom.tsx` line 161, eyebrow), use `categoryLabel` for the four category slugs instead of `showroomCopy(locale).categories[i][0]`. The test proves they are equal today. Add **`vehicle-care`** to the footer list (last) when it has products. Kitchen keeps `showroomCopy(locale).categories[1][0]`.
3. **K-4 / Q3: order.** Use one shared order in the footer list and the filter strip: All → Laundry care → Kitchen → Washroom → Housekeeping → Personal care → Vehicle care. It should follow `content.categoryOrder` when the Owner sets one, which means Kitchen needs a stable key such as `"kitchen"`. Keep the scroll-into-view fix too.
4. **K-5 / Q4: accessible labels.** Add `a11y.mainNav` ("Main navigation" / "Menyu kuu") and `a11y.breadcrumb` ("Breadcrumb" / "Mahali ulipo"). Optionally add `a11y.mobileNav` ("Mobile navigation" / "Menyu ya simu"), or reuse `mainNav`. Add `common.loading` ("Loading…" / "Inapakia…") and use it in `FilterTabs.tsx` line 14, `PageRecovery.tsx` line 26, `LoadingLink.tsx` line 25 and `PageLoading.tsx` line 6.
5. **Q5: Surfex caption.** In `SurfexStory.tsx` line 96, render `Surfex Surface Sanitizer · 500ML` from the `EP18-A07` product data (preferred), or from a `showroom.surfexCaption` key with identical EN and SW values plus a `SHARED_ON_PURPOSE` entry.
6. **Surfex link.** In `SurfexStory.tsx` line 88, point "Explore surface care" to `?category=housekeeping`, where Surfex actually is, unless Design prefers to rename the link.
7. **Dead code.** `src/components/home/CategoryStrip.tsx` isn't rendered anywhere and shows `category.name`. Either delete it, or use `categoryLabel` if it is ever revived.
8. **Q2 (only if needed):** if the K-2 layout fix measures short, ask Content to switch `labels.ts` to the natively reviewed shorter badge. Don't edit it directly.

## Checks and limitations

**Checks run on this branch:**
- `npm run lint` passed.
- `npx tsc --noEmit -p .` passed.
- `npx vitest run` passed: 39 files, 505 tests, including the 7 new ones.
- `npm run i18n:check` passed: 348 keys, now including `categories 5`.
- `git diff --check` was clean.

**Limitations:**
- No browser capture was taken. Widths and visibility in Q2 and Q3 are estimates.
- `vehicle-care` is checked against the snapshot, not the live database.
- Every 🗣 term needs native sign-off, and the four reused category words need it in their new places.
- No database writes were made.
