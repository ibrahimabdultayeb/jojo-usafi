# CONTENT-02 — Evidence and handoff (2026-12-09)

Branch `granular/jojo-content-localisation-3dce0b`. Starts from `2d15e02` (CONTENT-01).
Evidence level: **source, plus unit tests, plus unauthenticated runtime** (local dev server on
port 3007, reading the hosted development catalogue through the public storefront, GET only).
Nothing was written to any database or Sheet.

## 1. Changes

| Acceptance | Change | Files |
| --- | --- | --- |
| 1 — labels follow locale | New bilingual label source; the data layer stores the English label as an identifier; pages render `badgeLabel(badge, locale)` | **new** `src/lib/catalogue/labels.ts`; `src/lib/catalogue/queries.ts` (badge labels only, `badgesFor`); rendering: `src/components/product/ProductCard.tsx:45`, `src/views/ProductView.tsx:112` |
| 2 — check covers live copy | `scripts/i18n-check.mjs` also checks `src/components/home/showroom-copy.ts` and `src/lib/catalogue/labels.ts` (transpiled in memory with the installed TypeScript; still read-only). `showroom.closeLabel` ("Jojo Usafi") is allowed to be identical in both languages | `scripts/i18n-check.mjs` |
| 3 — Kitchen only when stocked | New pure helper used by ShopView (filter) and Footer (link). `ShopByNeed` takes `kitchenAvailable`; see §4 for the one-line wiring | **new** `src/lib/catalogue/collections.ts`; `src/views/ShopView.tsx`, `src/components/layout/Footer.tsx`, `src/components/home/Showroom.tsx` (`ShopByNeed` only) |
| 4 — cut-out mapping | Mapping, test and replacement process | [`cutout-mapping.md`](./cutout-mapping.md), **new** `src/components/home/cutouts.test.ts` |
| tests | | **new** `src/lib/catalogue/labels.test.ts`, `src/lib/catalogue/collections.test.ts` |

**Scope note:** `src/views/ProductView.tsx` isn't in the owned list. It's the second place
`badge.label` was rendered raw (product page), so the Kiswahili product page would still show
English without it. The change there is one expression plus one import.
`FeaturedShelf.tsx`, `HomeView.tsx`, the dictionaries, the admin screens, cut-out files and
catalogue data weren't touched.

## 2. Kiswahili label wording — for review

| Key | EN (unchanged identifier) | SW (new) | Derived from approved wording |
| --- | --- | --- | --- |
| `badges.bestSeller` | Best Seller | **Inayouzwa zaidi** | `home.bestSellers` SW "Zinazouzwa zaidi" (`sw.ts:81`), made singular because a badge sits on one product |
| `badges.featured` | Featured | **Imechaguliwa** | `showroom-copy` `featured` SW "Bidhaa zilizochaguliwa", in singular form |

These are derived, not previously approved strings. **Please have a Kiswahili reviewer or the
Owner confirm them.** Change them in `labels.ts` only; the check covers them. Product names stay
in Product Master English, as before.

## 3. Checks (exact commands, results)

```
> npm run typecheck          → tsc --noEmit, exit 0
> npm run lint               → eslint ., exit 0   (first run flagged `module` as a variable
                               name in i18n-check.mjs; renamed; re-run clean)
> npm test                   → Test Files 25 passed (25), Tests 276 passed (276), exit 0
> npx vitest run src/lib/catalogue/collections.test.ts src/lib/catalogue/labels.test.ts src/components/home/cutouts.test.ts
                             → cutouts 5, collections 7, labels 4 — 16 passed
> npm run i18n:check         → i18n check passed — 325 keys (dictionaries 275, showroom 48, badges 2), en + sw in sync.
```

The key count rose from **275 to 325**. The dictionary share is still 275, so nothing in the
dictionaries changed.

**Negative proof for the checker:** temporarily setting `labels.ts` SW `featured` to "Featured"
made `node scripts/i18n-check.mjs` fail with
`untranslated (identical to English): badges.featured — "Featured"` and exit 1. The value was
restored, and the check passed again before commit.

## 4. Runtime (`node docs/qa/CONTENT-02/tools/verify-pages.mjs`, GET only)

```
200 /                         badges: Best Seller=0 Featured=0 Inayouzwa zaidi=0 Imechaguliwa=0   kitchen: footerLink=true homeTile=true  featuredShelf=true
200 /sw                       badges: Best Seller=0 Featured=0 Inayouzwa zaidi=0 Imechaguliwa=0   kitchen: footerLink=true homeTile=true  featuredShelf=true
200 /shop                     badges: Best Seller=19 Featured=0 Inayouzwa zaidi=0 Imechaguliwa=0  kitchen: footerLink=true
200 /sw/shop                  badges: Best Seller=0 Featured=0 Inayouzwa zaidi=19 Imechaguliwa=0  kitchen: footerLink=true
200 /shop?need=kitchen        badges: Best Seller=5 …            kitchen: footerLink=true
200 /sw/shop?need=kitchen     badges: … Inayouzwa zaidi=5 …      kitchen: footerLink=true
200 /product/multix-…-5lt     badges: Best Seller=3 …
200 /sw/product/multix-…-5lt  badges: … Inayouzwa zaidi=3 …
no problems
```

What this shows:

- The 19 Best-seller products show **"Best Seller"** in English and **"Inayouzwa zaidi"** in
  Kiswahili. No English badge appears on any `/sw` page, and no Kiswahili badge on any English
  page. "Featured" is 0 everywhere because no live product is flagged Featured (CONTENT-01
  evidence). Its rendering is proven by `labels.test.ts`.
- The homepage shows no badges. The homepage composition is unchanged: same sections, Featured
  shelf present.
- Kitchen is **present** in live data (Multix and Chap Chap are public), so the footer link and
  homepage tile correctly remain. The **absent** case (fixtures C-07, C-08) is proven by
  `collections.test.ts`, not at runtime, because hiding the brands live would mean writing
  shared data.

**Not verified:** the visual fit of the longer "INAYOUZWA ZAIDI" badge on product cards. The
in-app preview couldn't be captured this session. Check `/sw/shop` at 390 px, where the badge
shares the top row with "sold out".

## 5. Handoff — one line for Frontend (owner of `HomeView.tsx`)

The homepage Kitchen tile already uses the rule, but it needs its input. `Showroom.tsx` can't
read the catalogue itself, because it's also bundled into the browser through `FeaturedShelf`,
so the value has to come from `HomeView`. Until it's passed, `ShopByNeed` keeps today's
behaviour (tile shown).

```diff
 // src/views/HomeView.tsx
+import { hasKitchenCollection } from "@/lib/catalogue/collections";
 …
-        <ShopByNeed locale={locale} categories={categories} order={content.categoryOrder} />
+        <ShopByNeed locale={locale} categories={categories} order={content.categoryOrder}
+          kitchenAvailable={hasKitchenCollection({ products, brands })} />
```

`products` and `brands` are already in scope there (`HomeView.tsx:10`). This doesn't touch
line 22, Frontend's CONTENT-01 change.

## 6. Known gaps left for later

- `src/components/shop/ShopControls.tsx:75` still offers "Kitchen" in the shop filter list
  regardless of availability. That's not in the owned paths. It needs a `kitchenAvailable` prop
  from `ShopView` (same helper). On `/shop?need=kitchen` with no stock, the Shop page shows its
  normal empty state.
- Other English literals on `/sw` that the checker can't see: the `SurfexStory.tsx:96`
  figcaption (product name + pack — probably correct as Product Master data, needs confirming).
  "Lipa ukipokea" also appears on the English page (`Showroom.tsx:220`), probably intentional.
- Dictionary groups `hero`, `categories`, `home`, `trust`, `brands`, `how` are used only by
  components that aren't imported anywhere (CONTENT-01 `i18n-coverage.md` §3). They're still
  counted in the 275.
