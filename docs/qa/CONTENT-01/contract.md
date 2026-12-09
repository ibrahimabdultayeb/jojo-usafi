# CONTENT-01 — Homepage section & selection contract

Audit row **C1** · Priority P2 · Base `dd96ea9` · Author: Content & Localisation.
Companion files: [runtime-evidence.md](./runtime-evidence.md) ·
[fixtures.md](./fixtures.md) · [questions.md](./questions.md) ·
[implementation-brief.md](./implementation-brief.md) · [i18n-coverage.md](./i18n-coverage.md).

## 1. Scope and evidence

**Screen:** More → Website, `src/components/admin/website/WebsiteSettings.tsx`.
**Storefront:** `src/views/HomeView.tsx` and the components it renders.
**Data path:** `shop_settings` → `src/lib/site-content.ts` (`resolveContent`) → `HomeView`.

Evidence used (see `runtime-evidence.md`):

- **Source** — every path and line cited below at base `dd96ea9`.
- **Unauthenticated runtime** — `/` and `/sw` on the local server (port 3007), which read the
  hosted development database. All section switches are at their default `true`;
  `promo_banner_visible=false`.
- **Read-only data** — 95 public products; **0 flagged Featured**; 19 flagged Best seller.

Not exercised: toggling switches at runtime (would write the shared development row), and the
admin screen while signed in.

### Important correction to the brief's framing: there are no admin dictionary keys

The admin interface is **English-only**. Its labels are hard-coded strings inside
`WebsiteSettings.tsx`; there is **no** Kiswahili label and **no** dictionary key for any
switch. Only the *customer-facing* section headings are bilingual, and those live in
`src/components/home/showroom-copy.ts` (`showroomCopy(locale)`), **not** in
`src/lib/i18n/dictionaries`. The tables below therefore give: the admin label (EN, file:line),
and the storefront heading it controls (EN + SW, `showroomCopy` key). Making the admin
bilingual is not part of this task and is not proposed.

## 2. Definitions found in source

Only what existing code or documents already say. Anything else is in `questions.md`.

| Term | Where defined | What it actually means today |
| --- | --- | --- |
| **Featured** (product flag) | `products.featured`; Sheet column `FEATURED` — "Merchandising flag." (`src/lib/sheets/columns.ts:157`); product editor toggle "Featured — *Highlighted on the homepage.*" (`ProductEditor.tsx:384-386`) | A per-product yes/no set by staff in the editor or the Sheet. **Its only storefront effect** is a "Featured" badge on product cards (`queries.ts:53`, `ProductCard.tsx:27`). It selects nothing on the homepage. **0 products** carry it. |
| **Best seller** (product flag) | `products.best_seller`; Sheet column `BEST SELLER` — "Merchandising flag." (`columns.ts:156`); editor "Best seller — *Shown in the Best sellers row.*" (`ProductEditor.tsx:394-396`) | A staff-set yes/no — **not computed from sales**. Effects: "Best Seller" badge (`queries.ts:52`), and first place in the shop's default sort, which the customer sees labelled "Featured first / Maarufu kwanza" (`format.ts:35`, `en.ts:145`, `sw.ts:154`). **19 products** carry it. |
| **Best sellers row** (selection rule) | `getBestSellers(limit = 8)` — "The master's BEST SELLER column, one pack size per family so the row varies." (`src/lib/catalogue/queries.ts:213-224`) | A complete, existing selection rule: flagged products, catalogue order (`sort_priority`, then SKU), one pack size per family, at most 8. **No component calls it.** |
| **Category product row** (selection rule) | `getCategoryRail(categoryId, limit = 8)` (`queries.ts:226-250`) | Best sellers first, one pack per family, backfilled with other sizes, at most 8. **No component calls it; no approved design draws it.** |
| **"Featured products — A curated shelf."** (homepage section) | `FeaturedShelf.tsx:16-23, 52-55`; `showroomCopy.featured` / `.featuredTitle` | Six SKUs fixed in code, each paired with an approved showroom cutout (`/showroom/*.webp`), shown in that order if they are on the public shelf. Independent of both flags: 4 of the 6 carry neither. |

**Conclusion:** the word "Featured" names two unrelated things — a product flag no homepage
section reads, and a hand-picked shelf no flag controls. "Best sellers" has a full selection
rule in source but no section. Which of these the homepage *should* use is a merchandising
decision (**Q1**). The contract below makes every control honest **without** deciding it.

## 3. Switch-by-switch: today vs proposed contract

Legend — **Off** = behaviour when the switch is off; **Default** = behaviour with the shipped
defaults (all section switches `true`, which is also what the database holds today).

### 3.1 Switches that work and need only truthful hints

| # | Admin label (EN, file:line) · column | Storefront section it controls (component:line) · customer heading EN / SW (`showroomCopy` key) | Today | Proposed contract |
| --- | --- | --- | --- | --- |
| S1 | "Show the strip" — hint "Customers see it above the header." (`WebsiteSettings.tsx:150-151`) · `show_announcement` | `AnnouncementBar`, every storefront page (`StorefrontLayout.tsx:91`) | Works. | **Keep.** Off: no strip on any storefront page. Default: strip shows the designed announcement. No change. |
| S2 | "Show the promotion band" — hint "Customers see it on the homepage." (`:216-217`) · `promo_banner_visible` | `<p class="showroom-promo">` after the hero (`HomeView.tsx:17`) | Works, **but** the band renders only when the switch is on **and** a promotion is written; on + both boxes empty shows nothing while the hint says customers see it. | **Keep.** Off: absent. On with no words: absent, and the hint must say so (see brief, copy A2). Default: off. |
| S3 | "Shop by category" — hint "The row of category tiles" (`:247`) · `show_categories` | `ShopByNeed` (`Showroom.tsx:126-170`), five tiles incl. the brand-based Kitchen tile · "Shop by need" / "Nunua kulingana na hitaji" (`needs`). Also switches the hero's "Browse categories" link from `#shop-by-need` to `/shop` (`Showroom.tsx:95`). | Works. Label names a heading customers never see. | **Keep.** Rename to the customer-visible name. Off: section absent; hero link goes to Shop. Default: five tiles (fewer if a category has no public products — the Kitchen tile is always kept, see C3 fixture F-K). |
| S6 | "Why shop with us" — hint "The three promises band" (`:250`) · `show_trust` | `WhyJojo` (`Showroom.tsx:175-237`) — **two** sections: "Why Jojo" / "Kwa nini Jojo" (`why`) **and** "How it looks — Three moments from an order." / "Jinsi inavyoonekana" (`proof`) | Works. Hint omits the second band. | **Keep.** Hint names both. Off: both absent. Default: both present. |
| S7 | "Delivery area banner" — hint "The green delivery band" (`:251`) · `show_delivery_banner` | `ClosingShowroom` (`Showroom.tsx:263-282`) — the dark-blue closing band "Jojo Usafi — One order. Whole house sorted." / "Agizo moja. Mahitaji ya nyumba nzima." (`closeLabel`, `closeTitle`) with Shop all + Track an order | Works, **but label and hint describe a band that no longer exists** (the old green band used `t.home.delivery*`, now unrendered). Background is navy (`showroom.css:427`). | **Keep the switch, relabel** to what it controls. Off: closing band absent. Default: present. |
| S8 | "Brands we stock" — hint "The brand tiles" (`:252`) · `show_brands` | `BrandMarquee` → `LogoLoop` (`Showroom.tsx:117-124`) · "The EcoPlus family of brands" / "Familia ya chapa za EcoPlus" (`brandFamily`) | Works. It is a moving logo strip, not tiles. | **Keep.** Hint fix. Off: absent. Default: logos of brands that have public products; absent if none. |
| S9 | "How ordering works" — hint "The three-step dark band" (`:253`) · `show_how_it_works` | `OrderingJourney` (`Showroom.tsx:239-261`) · "How ordering works — From your cart to your doorstep." / "Jinsi ya kuagiza" (`ordering`, `orderingTitle`) | Works. It has **five** steps on a **light** background (`showroom.css:410`). | **Keep.** Hint fix. Off: absent. Default: present. |

### 3.2 Dead or misleading controls (the C1 finding)

| # | Admin label · column | Today (source + runtime) | Proposed contract (no business decision needed) |
| --- | --- | --- | --- |
| S4 | "Best sellers" — hint "Products marked Best seller" (`:248`) · `show_best_sellers` | **Dead.** Only read in `HomeView.tsx:22` as `featured \|\| bestSellers`. `show_featured` is `true` and has no switch, so this switch can never hide anything. Its hint is also false: the shelf it appears to control is not chosen by the Best seller flag. | **Remove from the screen** (keep the column — the precedent stated at `WebsiteSettings.tsx:239-244`: "a switch that changes nothing is worse than a missing one"). Re-add only if the Owner answers Q1 with "a Best sellers row". |
| S5 | "Category product rows" — hint "One product row per category" (`:249`) · `show_category_grids` | **Dead.** `sections.categoryGrids` is read nowhere; no section exists; `getCategoryRail` is unused. | **Remove from the screen**; keep the column. A new section would need approved design (Q3). |
| S10 | *(no switch)* · `show_featured` | **Hidden but live.** Gates the "Featured products" shelf (`HomeView.tsx:22`, jointly) **and** the Surfex video story (`HomeView.tsx:25`, `SurfexStory.tsx:77`, "Featured in action — See Surfex in action." / "Bidhaa ikitumika — Ona Surfex ikitumika."). Staff cannot change it. | **Add one switch** bound to `show_featured`, labelled for what it really controls: the hand-picked shelf **and** the Surfex video. Gate the shelf on `featured` **alone**. Off: both absent. Default (`true`): page identical to today. |

**Product selection must agree with the label (S10).** Until Q1 is answered, the shelf keeps its
six fixed SKUs and cutouts (the approved composition). The *admin* label and hint must say the
products are hand-picked in the website design and are **not** chosen by the Featured or Best
seller product switches. The customer heading "Featured products / A curated shelf."
is left as designed pending Q1 (changing customer copy there is part of that decision).

**Shelf empty/partial behaviour (unchanged, now documented):** a fixed SKU that is not on the
public shelf (hidden, archived, out of `product_shelf`) is skipped; if none remain the section
renders nothing (`FeaturedShelf.tsx:30-33, 44`). The Surfex story is skipped if `EP18-A07` is
not public (`HomeView.tsx:11, 25`).

### 3.3 Not switches (for completeness)

The text pairs — Announcement, Headline, Supporting line, Button words, Promotion — and "Where
the button goes" are overrides of designed copy, already proven by `src/lib/site-content.test.ts`.
`category_order` has no control on this screen; `ShopByNeed` honours it if set
(`Showroom.tsx:135-138`). None is changed by this contract.

## 4. Product-level switches that make homepage promises

These sit in the product editor, not on the Website screen, but they make the promises C1 is
about ("product selection agrees with its label").

| Control | Today's hint | Truth | Proposed hint (EN admin) |
| --- | --- | --- | --- |
| Product editor "Featured" (`ProductEditor.tsx:384-386`) | "Highlighted on the homepage." | Adds a "Featured" badge on product cards. Selects nothing on the homepage. | "Adds a Featured label on the product card. The homepage shelf is chosen separately." |
| Product editor "Best seller" (`ProductEditor.tsx:394-396`) | "Shown in the Best sellers row." | There is no Best sellers row. Adds a "Best Seller" badge and lists it first in the shop's default order. | "Adds a Best Seller label and lists it first in the shop's default order." |
| Shop sort "Featured first" / "Maarufu kwanza" (`en.ts:145`, `sw.ts:154`, used by `format.ts:35`) | — | Sorts **Best seller** products first; ignores the Featured flag. SW "Maarufu kwanza" (popular first) is already accurate; EN is not. | EN → "Best sellers first"; SW unchanged. |

If Q1 makes either flag drive a homepage row, these hints are updated in the same change.

## 5. Acceptance mapping (brain/TASKS.md, CONTENT-01)

| Acceptance | How this contract meets it | Proven by |
| --- | --- | --- |
| Each visible staff switch controls an identifiable section | S1–S3, S6–S10 each map to one named component; S4/S5 are removed | Fixtures F-01…F-17, unit test over the `HomeView` section list |
| Disabling it works with default settings | Shelf gated on `featured` alone; each other flag gates exactly one component | F-01 (defaults) + single-switch fixtures F-02, F-03, F-07–F-10, F-17 |
| Product selection agrees with its label | S10 label states "hand-picked", product-editor hints corrected, shop sort EN corrected | C-02, C-03, C-04 (empty/partial selections, flags without curation) |
| Flags, empty selections, non-curated products in fixtures | `fixtures.md` + `fixtures/*.json` | Frontend tests |
| Missing merchandising decision asked once | `questions.md` (Q1–Q4), separate from dead-control fixes | Owner reply |
