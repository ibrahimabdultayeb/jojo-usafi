# CONTENT-01 — Implementation brief for Frontend

**Goal:** every homepage switch controls a real, named section and says truthfully what it
controls. **No new policy, no schema change, no migration, no change to the approved homepage
design or to `FeaturedShelf`'s composition.** With default settings (all on — the live state)
the storefront must render byte-for-byte the same sections as today.

Contract: [contract.md](./contract.md). Tests: [fixtures.md](./fixtures.md). This brief
implements **Part 1** of [questions.md](./questions.md) only. Q1–Q4 answers come later as a
separate change.

## File scope (exactly these)

| Path | Change |
| --- | --- |
| `src/views/HomeView.tsx` | 1 |
| `src/components/admin/website/WebsiteSettings.tsx` | 2, 3 |
| `src/components/admin/products/ProductEditor.tsx` | 4 |
| `src/lib/i18n/dictionaries/en.ts` | 5 |
| new test, e.g. `src/views/home-sections.test.ts` (+ optional pure helper) | 6 |

**Do not touch:** `FeaturedShelf.tsx`, `Showroom.tsx`, `SurfexStory.tsx`, `showroom-copy.ts`,
`sw.ts`, `site-content.ts` types, `settings.ts`, `owner-actions.ts`, any migration, the catalogue,
or `queries.ts` (badge labels are CONTENT-02).

## Change 1 — the shelf obeys one switch (fixes D1/D3 behaviour)

`src/views/HomeView.tsx:22`

```diff
-      {(content.sections.featured || content.sections.bestSellers) && (
+      {content.sections.featured && (
         <FeaturedShelf locale={locale} products={products} />
       )}
```

Line 25 (`content.sections.featured && surfex && <SurfexStory …/>`) is unchanged. Result: the
`show_featured` column controls the shelf **and** the Surfex story; `show_best_sellers` and
`show_category_grids` are no longer read by the storefront (columns kept).

Optional, recommended for testing: move the section gating into a pure function, e.g.
`homeSections(content: SiteContent, catalogue: Pick<Catalogue, "products" | "brands" | "categories">): SectionId[]`,
and have `HomeView` render from it. Keep the render order identical.

## Change 2 — the switch list matches the page (D1–D7)

`src/components/admin/website/WebsiteSettings.tsx:237-268`. Replace the comment at 239-244 and
the array at 246-254. List in **page order**. The admin is English-only (no dictionary keys
exist for it); the IDs below are for review only.

```tsx
{/*
  One switch per section the homepage actually draws, in page order.
  "Best sellers" and "Category product rows" are not here: no such sections
  exist, and a switch that changes nothing is worse than a missing one. Their
  columns stay for if they are ever built (CONTENT-01 questions Q1, Q3).
*/}
{(
  [
    ["showBrands", A3, A3h],
    ["showCategories", A4, A4h],
    ["showFeatured", A1, A1h],
    ["showTrust", A5, A5h],
    ["showHowItWorks", A6, A6h],
    ["showDeliveryBanner", A7, A7h],
  ] as const
).map(/* unchanged */)}
```

| ID | Field | Label (EN) | Hint (EN) |
| --- | --- | --- | --- |
| A3 | `showBrands` | Brand logos | The moving strip of brand logos under the top of the page. |
| A4 | `showCategories` | Shop by need | The “Shop by need” tiles: Laundry, Kitchen, Washroom, Housekeeping and Personal care. When off, the “Browse categories” link at the top opens the shop instead. |
| A1 | `showFeatured` | Featured products and Surfex video | The shelf of six hand-picked products and the Surfex video below it. These products are chosen in the website design, not by the Featured or Best seller switches on a product. |
| A5 | `showTrust` | Why Jojo | The “Why Jojo” promises and the dark “How it looks” band below them. |
| A6 | `showHowItWorks` | How ordering works | The five steps from cart to doorstep. |
| A7 | `showDeliveryBanner` | Closing band | The dark-blue “One order. Whole house sorted.” band at the bottom, with Shop all and Track an order. |

Customer-facing headings these refer to, for reviewers (unchanged, `showroom-copy.ts`):
`brandFamily` "The EcoPlus family of brands" / "Familia ya chapa za EcoPlus" · `needs` "Shop by
need" / "Nunua kulingana na hitaji" · `featured` "Featured products" / "Bidhaa zilizochaguliwa"
· `inAction` "Featured in action" / "Bidhaa ikitumika" · `why` "Why Jojo" / "Kwa nini Jojo" ·
`proof` "How it looks" / "Jinsi inavyoonekana" · `ordering` "How ordering works" / "Jinsi ya
kuagiza" · `closeTitle` "One order. Whole house sorted." / "Agizo moja. Mahitaji ya nyumba nzima."

`saveWebsiteAction` still receives the full draft, so `showBestSellers` and `showCategoryGrids`
are saved unchanged. No server change.

## Change 3 — the promotion hint tells the truth (D7)

`WebsiteSettings.tsx:217`

```tsx
hint={
  !draft.promoBannerVisible
    ? "Hidden."
    : (draft.promoBannerEn ?? "").trim() || (draft.promoBannerSw ?? "").trim()
      ? "Customers see it just below the top of the homepage."   // A2a
      : "Switched on, but nothing appears until a promotion is written below." // A2b
}
```

The strip switch (`:150-151`) is accurate; leave it.

## Change 4 — product switches stop promising homepage placement (D8)

`src/components/admin/products/ProductEditor.tsx`

| Line | Now | New (EN admin) | ID |
| --- | --- | --- | --- |
| 386 | "Highlighted on the homepage." | "Adds a Featured label on the product card. The homepage shelf is chosen separately." | B1 |
| 396 | "Shown in the Best sellers row." | "Adds a Best Seller label and lists it first in the shop’s default order." | B2 |

Labels "Featured" / "Best seller" stay (they match the Sheet columns `FEATURED` / `BEST SELLER`).

## Change 5 — shop sort label matches its order (D9)

| Key | EN now → new | SW |
| --- | --- | --- |
| `shop.sortFeatured` (`en.ts:145`, `sw.ts:154`) | "Featured first" → **"Best sellers first"** | "Maarufu kwanza" — unchanged (already means popular first) |

Key name and sort value `"featured"` stay, so URLs (`?sort=featured`) do not break.

## Change 6 — tests

Using `docs/qa/CONTENT-01/fixtures/*.json` (copy into the test or import by relative path):

- **F-01…F-17** → section ids in order (`expect.proposed`). F-03 must fail on `dd96ea9` and pass
  after Change 1; F-04 and F-06 prove no visible effect.
- **C-01…C-04, C-08** → shelf SKUs and order, empty/partial selection, flagged non-curated
  products excluded.
- **C-05** → the shelf image `src` is `/showroom/<cutout>.webp`, never `product.image`.
- Existing `src/lib/site-content.test.ts` stays green unchanged.

## Verification Frontend should report

1. `npm run typecheck`, `npm run lint`, `npm test`, `npm run i18n:check` (read-only).
2. Local server: `/` and `/sw` with the live (all-on) settings show the same nine sections in
   the same order as `runtime-evidence.md` — evidence that the default design is unchanged.
3. Admin Website screen (signed in, read-only look): 2 + 6 switches, in page order, with the
   wording above. **Do not toggle switches against the shared development database** until QA-01
   provides a safe target; the on/off behaviour is proven by the fixture tests.

## Out of scope (named so nobody does it by accident)

- Choosing the shelf's products from flags (Q1), cut-out policy (Q2), category rows (Q3),
  Best-seller wording (Q4), a separate Surfex switch (needs a column).
- English "Best Seller"/"Featured" badge labels on Kiswahili pages, showroom copy coverage in
  the i18n check, Kitchen-tile honesty, cutout ↔ SKU mapping — **CONTENT-02** (C2, C3, C4).
