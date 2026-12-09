# UX-02 — Kiswahili storefront check

Reviewer: Jojo — Design Critic · 2026-12-09 · branch `granular/jojo-design-critic-a108f3`,
merged with main `setup/granular-workspace-2026-12-09` at `70e4b50` (CONTENT-02 + UI-03 included).
Judged against `docs/qa/UX-01/acceptance-spec.md` and `brain/DESIGN.md`. No ratings.

## Scope and evidence

**Captured:**

- Local `next dev -p 3005`, normal development data, signed out, read-only.
- Playwright Chromium at real viewports, no zoom:
  - `/sw` at 390×844, 768×1024 and 1440×900;
  - `/en` at 390 and 1440 for comparison (`/en` 768 measured only, no images).
- Routes:
  - home (hero, *Shop by need*, shelf, footer);
  - `/shop`;
  - `/shop?need=kitchen` (Kitchen is offered: 18 products);
  - the badged product `multix-multipurpose-detergent-lemon-fresh-750ml`;
  - the cart drawer with one item.
- The only interactions: a client-only add-to-cart (localStorage) and opening the drawer. No sign-in, no form submission, no database writes.

**Files:**

- 47 JPEG images at quality 72 (largest 121 KB, total 2.28 MB) in `img/`.
- `measurements.json` (compact).
- Scripts `capture.mjs` and `capture-extra.mjs`; `summarize.mjs` prints the cited numbers.

**Evidence labels:**

- **Observed:** measured or seen in this run (screenshot or DOM).
- **Simulated:** a real card's DOM was edited in the browser to show a state that today's data doesn't contain. Labelled `SIMULATED` in file names and in the JSON.
- **Source:** read in code only.

**Harness caveats:**

- `bypassCSP` was required, because `next dev` still can't hydrate under the app CSP (UX-01 DEF-1, still open).
- The dev server hit its intermittent "Unexpected end of JSON input" / chunk `SyntaxError` twice. Both affected pages were re-captured, and the final set has 0 page errors.
- The round "N" badge in the images is the Next.js dev indicator.
- The sticky header seen over section tops in the region captures is the header, not overlap.

## Answers to (a)–(d)

**(a) Does "Inayouzwa zaidi" fit at 390?** Yes, on its own.

| Where (390) | Badge width | Container | Lines | Clipped |
|---|---|---|---|---|
| Product card (shop, Kitchen, "Goes well with") | 124 px (EN "Best Seller" 94) | card 166 px; badge row 142 px (75% of card; EN 57%) | 1 | no |
| Product page, beside brand | 124 px | 343 px | 1 | no |

- It stays at 124 px at 768 (55% of a 224 px card) and 1440 (48% of a 256 px card).
- It sits over the top edge of the photo area, as the English badge does, and doesn't hide the product (`sw-390-shop.jpg`).
- "Imechaguliwa" (Featured) measures 110 px (66% of the card at 390, one line). No product in today's data carries that badge.
- **It does not fit when the card is also sold out (K-2)**: shown by simulation.

**(b) English text on `/sw`** (product and brand names, SKUs and place names excluded; they are never translated by design):

| String on `/sw` | Seen | Source |
|---|---|---|
| "Housekeeping", "Laundry Care", "Personal Care", "Vehicle Care", "Washroom & Surface Care" | Observed: shop and Kitchen filter tabs; product breadcrumb and category row ("Housekeeping") | DB `category.name`: `ShopControls.tsx:75`, `ProductView.tsx:65`, `ProductView.tsx:198`. Source-only: `ShopView.tsx:46` heading for `?category=` |
| `aria-label="Main"` (header nav) | Observed (DOM) | `src/components/layout/Header.tsx:84` |
| `aria-label="Breadcrumb"` | Observed (DOM) on shop and product | `src/views/ShopView.tsx:55`, `src/views/ProductView.tsx:51`. Source-only: `src/views/CheckoutView.tsx:129` |
| `aria-label="Mobile"` (open mobile menu) | Source-only | `src/components/layout/MobileMenu.tsx:51` |
| sr-only "Loading…" while a filter is pending | Source-only | `src/components/ui/FilterTabs.tsx:14` |
| "Surfex Surface Cleaner & Sanitizer · 500 ML" | **Confirmed** (DOM, `/sw` home at 390 and 1440) | `src/components/home/SurfexStory.tsx:96`. Already known to Content; not re-reported |

- **Not leaks:**
  - "Lipa ukipokea", which is intentional Kiswahili on both languages;
  - the EN/SW switch labels;
  - the hidden width-reserver copies in nav/tabs/sort (`StableText.tsx`: `visibility:hidden` plus `aria-hidden`, so neither shown nor announced).
- Everything else on the captured `/sw` pages is in Kiswahili, including breadcrumbs, the sort ("Maarufu kwanza"), the add button, the drawer, the footer and the announcement bar.

**(c) Do Kitchen's entry points agree?** Yes on presence, wording and destination. Kitchen is public, with 18 products on `/sw/shop?need=kitchen`.

| Entry point | `/sw` | `/en` | Link |
|---|---|---|---|
| Footer | "Jikoni" | "Kitchen" | `?need=kitchen` |
| Homepage tile | eyebrow "02 · JIKONI", heading "Kuosha vyombo na kuondoa mafuta" | "02 · KITCHEN", "Dishwashing & degreasing" | `?need=kitchen` |
| Shop filter tab | "Jikoni" | "Kitchen" | `?need=kitchen` |
| Kitchen page heading and breadcrumb | "Jikoni" | "Kitchen" | — |

All four read `showroomCopy(locale).categories[1]` and `hasKitchenCollection`, consistent at every width.

Two weaker points, in both languages:

- On a phone you can't *see* that the Kitchen tab is active (K-4).
- The *other* categories are named differently in the filter (English DB names) than in the footer and tiles (K-1).

**(d) Layout differences caused by longer Kiswahili:**

- **Hero:** heading 3 lines in both languages at 390, 768 and 1440. The primary button is 179 vs 172 px at 390 and 213 vs 205 px at 1440, one line in both.
- **Header nav and sort control:** identical widths in both languages, because `StableText` / `WidthReserver` reserve the widest label (nav 71/97/106/81 px at 1440; sort 207 px). Switching language moves nothing.
- **Section heading:** "Anza na kazi unayotaka kufanya." takes 3 lines at 1440 (English 2) in the left column, with nothing overlapping.
- **Needs tiles:** headings take 3–4 lines at 390 (English 2) and 2–3 at 1440 (English 2).
  - The 390 laundry tile is the exception: its Kiswahili heading stays on **one** line and runs **37×26 px** into the Ozone cut-out (K-3).
  - At 768/1440 no tile text touches a cut-out.
- **Product page:** the "Weka kikapuni" button is the same size as "Add to cart" (343×56 at 390). The badge and "Chagua ukubwa" fit.
- **Cart drawer:** full-height panel (375 px at 390; 448 px from 768), fully translated, no clipping. "Kamilisha Agizo" is 343×56 and "Ona kikapu kizima" 343×48.
- **Announcement bar:** at 768 each message wraps to 2 lines in *both* languages and still fits the 38 px bar (3 px spare). Not Kiswahili-specific; noted only.
- **No horizontal overflow** on any captured page, in either language.
## Findings

| ID | Priority | Evidence | Finding | Where | Acceptance condition |
|---|---|---|---|---|---|
| K-1 | P2 | Observed (`sw-390-shop.jpg` tab row y≈325–372; `sw-390-product.jpg` breadcrumb y≈143; DOM on shop/Kitchen/product at 390 and 1440). Source for the `?category=` heading | **Category names appear in English on `/sw`.** The filter tabs show "Housekeeping, Laundry Care, Personal Care, Vehicle Care, Washroom & Surface Care", and the product breadcrumb and category row show "Housekeeping". The footer on the same pages uses Kiswahili (Kufulia, Bafuni, Usafi wa nyumba, Kujitunza), so one category has two names on one screen. | `src/components/shop/ShopControls.tsx:75`, `src/views/ProductView.tsx:65,198`, `src/views/ShopView.tsx:46` (all render DB `category.name`) | On `/sw` at 390 and 1440, no category label in the tabs, breadcrumb, category row or shop heading matches its English text. Each category reads the same in the filter tab, the footer and the homepage tile on the same page (`measurements.json` `sharedWithEn` contains no category names). |
| K-2 | P2 | **Simulated** on a live card (`sw-390-SIMULATED-badge-soldout.jpg`, `en-390-SIMULATED-badge-soldout.jpg`; `badgeSimulation` in JSON). Today's data has no sold-out best seller | **A best-seller badge plus a sold-out pill don't fit a phone card in Kiswahili.** At 390 "INAYOUZWA ZAIDI" is squeezed to 89 px and 2 lines (38 px tall, covering more of the photo), and "IMEISHA" is pushed 20 px past the row and **8 px past the card edge, where the card cuts it off**. At 768 the badge still wraps to 2 lines. English at 390 wraps both pills but stays inside the card. | `src/components/product/ProductCard.tsx:38-54`: one `flex justify-between` row, pills without `whitespace-nowrap` | With both pills present at 390, 430 and 768, in both languages: each pill is one line; both are fully inside the card (pill right ≤ card right − 12 px, nothing clipped); neither pill is taller than 23 px. Wrapping to a second *row* of pills is acceptable. |
| K-3 | P2 | Observed (`sw-390-home-needs.jpg`, laundry tile heading y≈313–338, Ozone cut-out from x≈213; `needsTileText` in JSON) | **At 390 the Kiswahili laundry tile heading runs under the product cut-out.** "Fua, lainisha, anika." fits on one line and overlaps the Ozone bottle's box by 37×26 px; the English heading wraps to 2 lines and is clear. Breaks DESIGN.md "product images … never cover text". The housekeeping tile also touches its Multix can at 390 in both languages (Kiswahili 13×20 px, English 20×20 px), so that part predates Kiswahili. | `src/views/showroom.css:524` (`.showroom-tile-copy { max-width: 82% }` below 640 px) with the tile art in `Showroom.tsx:166-170` | At 390 and 430, in both languages, no text line of any tile (eyebrow, heading, brand line, CTA) intersects a tile cut-out box (`capture-extra.mjs` → every `overlapsImageBox` is `null`). 768 and 1440 already pass. |
| K-4 | P3 | Observed (`sw-390-shop-kitchen.jpg`, `en-390-shop-kitchen.jpg`, tab row y≈305–352) | **On a phone the active Kitchen tab is off-screen.** Arriving at `?need=kitchen` from the footer or tile shows "Bidhaa zote | Housekeeping | Laundry Ca…" with nothing selected; "Jikoni" is the last tab, scrolled out of view. Same in English. | `src/components/shop/ShopControls.tsx:76` (Kitchen appended last); `src/components/ui/FilterTabs.tsx` / `RubberSegment.tsx` (active item not scrolled into view) | At 390 and 430, on first paint of any filtered shop URL, the active tab's box lies fully inside the visible tab strip, in both languages. |
| K-5 | P3 | Observed (DOM) for `Main` and `Breadcrumb` on shop and product. Source for the rest | **English accessible names on `/sw`:** `aria-label` "Main", "Breadcrumb" (×3) and "Mobile", and sr-only "Loading…". Screen-reader users on `/sw` hear English. | `Header.tsx:84`; `ShopView.tsx:55`; `ProductView.tsx:51`; `CheckoutView.tsx:129`; `MobileMenu.tsx:51`; `FilterTabs.tsx:14` | Every accessible name and sr-only string on `/sw` comes from the dictionary and is Kiswahili; none of these six literals remain in `src/` outside `admin/`. `npm run i18n:check` covers the new keys. |

**Not findings (checked and passing):**

- (a) "Inayouzwa zaidi" alone at 390/768/1440;
- (c) Kitchen agreement;
- nav/sort width stability;
- hero, product page, cart drawer and footer in Kiswahili;
- no horizontal overflow.

**Confirmed, not re-reported:**

- `SurfexStory.tsx:96` caption (Content owns it);
- UX-01 DEF-5 (card titles cut with "…", e.g. `sw-390-shop.jpg`);
- UX-01 DEF-6 (15 px uncovered drawer strip);
- UX-01b N-1 (tab strip cut at 390).

## Fixes for Frontend

1. **K-1 (after Content answers Q1).** Translate category labels at render time, the way CONTENT-02 did badges (`src/lib/catalogue/labels.ts`): a locale map keyed by category **slug**, so the cached catalogue stays locale-free.
   - Use it in `ShopControls.tsx:75`, `ShopView.tsx:46` and `ProductView.tsx:65,198`.
   - Let `Footer.tsx` and `ShopByNeed` read the same map, so each category has one name per language.
   - Add the module to `npm run i18n:check`.
2. **K-2.** In `ProductCard.tsx:38-54`, give both pills `whitespace-nowrap` and let the row wrap (`flex-wrap`, `gap-1`), so a second pill drops to a new row instead of squeezing or being cut off.
   - Re-check with `capture.mjs`; its `badgeSimulation` measures exactly this case.
3. **K-3.** In `src/views/showroom.css` (phone block, line 524), limit the tile copy width so it stops before the cut-out area on the wide laundry tile and the two-column tiles. Change the shared rule, not per-language overrides.
   - Verify with `node docs/qa/UX-02/capture-extra.mjs`: `overlapsImageBox` must be `null` for all tiles at 390 in both languages.
4. **K-4.** On mount and on change, scroll the active filter item into view inside the tab strip (`FilterTabs` / `RubberSegment`), without moving the page scroll. Optionally order Kitchen by its tile position (Q3).
5. **K-5.** Move the six literals to the dictionaries (`t.a11y.mainNav`, `t.a11y.breadcrumb`, `t.a11y.mobileNav`, `t.common.loading` or the existing equivalents) and pass them through.

## Questions for Content

- **Q1 (blocks K-1).** Kiswahili names for the five catalogue categories, including **"Vehicle Care"**, which has no footer link, homepage tile or showroom wording in either language. Should the shop filter use the same words as the footer and tiles (Kufulia, Bafuni, Usafi wa nyumba, Kujitunza)?
  - English has the same split: "Laundry care" / "Laundry Care" and "Washroom" / "Washroom & Surface Care". Which spelling is canonical?
- **Q2 (K-2, only if needed).** If the layout fix in Frontend item 2 isn't enough on the smallest phones, is a shorter best-seller badge acceptable? "Maarufu" would echo the sort label "Maarufu kwanza". I'm not proposing a wording, only asking whether the badge may be shorter than "Inayouzwa zaidi".
- **Q3 (K-4).** Should Kitchen keep its homepage position (02, after Laundry) in the footer list and the filter strip, instead of coming last?
- **Q4 (K-5).** Kiswahili wording for the accessible labels "Main navigation", "Breadcrumb", "Mobile navigation" and "Loading…".
- **Q5.** For your existing `SurfexStory.tsx:96` item, this run confirms the English caption is still shown on `/sw` at 390 and 1440. No new action from Design.
