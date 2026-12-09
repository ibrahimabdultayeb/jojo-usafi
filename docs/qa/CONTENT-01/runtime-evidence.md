# CONTENT-01 — runtime evidence (2026-12-09)

Evidence level: **source + unauthenticated runtime (public HTML) + read-only public data reads.**
No authenticated admin session was used; no setting was changed; nothing was written.

## Environment

- Branch `granular/jojo-content-localisation-3dce0b`, base `dd96ea9`.
- `npm ci` (377 packages). Vault variables present by NAME: `APP_ENV`,
  `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_URL` (values never printed).
- Local server: `npx next dev -p 3007` (Next.js 15.5.25), reading the hosted development Supabase.

## 1. What the homepage renders with the current settings

Command (PowerShell, GET only): fetched `http://localhost:3007/` and `/sw`, listed top-level
`<section class="showroom-*">` in document order, and the product links inside
`#featured-products`.

```
== /
showroom-hero > showroom-brands > showroom-needs > showroom-shelf > showroom-surfex >
showroom-why > showroom-proof > showroom-ordering > showroom-closing
promo: False
shelf links: /product/multix-multipurpose-detergent-lemon-fresh-5lt,
  /product/ozone-liquid-laundry-detergent-ocean-breeze-1500ml,
  /product/softi-handwash-aloevera-500ml,
  /product/chap-chap-dishwashing-liquid-lime-fresh-750ml,
  /product/quack-toilet-cleaner-ocean-bliss-750ml,
  /product/tashu-fabric-softener-floral-fantasy-1500ml
shelf heading: A curated shelf.
== /sw
(same section order; promo: False; same six products under /sw/product/…)
shelf heading: Bidhaa tulizokuchagulia.
```

No section renders that corresponds to "Best sellers" (a flag-driven row) or to
"Category product rows".

## 2. The settings and flags behind it

Command: `node docs/qa/CONTENT-01/tools/read-homepage-flags.mjs` (GET-only PostgREST reads with
the public anon key — the same access the storefront has; script prints no URL or key).

```
shop_settings section switches:
  show_categories: true, show_best_sellers: true, show_featured: true,
  show_category_grids: true, show_trust: true, show_delivery_banner: true,
  show_brands: true, show_how_it_works: true,
  promo_banner_visible: false, show_announcement: true, category_order: null

public shelf products: 95
featured=true (0): none
best_seller=true (19): EP01-A02, EP01-A06, EP01-B02, EP01-B06, EP01-C02, EP04-D02, EP05-A02,
  EP05-A03, EP05-B02, EP05-B03, EP10-A02, EP10-A05, EP10-B02, EP10-B05, EP10-C02, EP10-C05,
  EP10-D02, EP10-D05, EP16-A02

FeaturedShelf fixed SKUs vs flags:
  EP01-A02: on shelf, featured=false, best_seller=true
  EP05-A03: on shelf, featured=false, best_seller=true
  EP09-A07: on shelf, featured=false, best_seller=false
  EP02-B06: on shelf, featured=false, best_seller=false
  EP04-A06: on shelf, featured=false, best_seller=false
  EP06-A03: on shelf, featured=false, best_seller=false

distinct categories on shelf: 5
```

## What this proves

1. Every section switch is at its database default (`true`), so the homepage today is the
   "default settings" case.
2. The row headed **"Featured products — A curated shelf."** shows six fixed SKUs. **No product
   in the catalogue is flagged Featured**, and 4 of the 6 are not flagged Best seller either.
   Its content is independent of both flags.
3. `show_featured` is `true` and has no switch in the admin, so the `featured || bestSellers`
   condition is permanently true: turning **Best sellers** off cannot hide the shelf.
4. Nothing on the page corresponds to **Category product rows**.

## Not established here

- The effect of toggling a switch was **not** exercised at runtime (that writes the shared
  development `shop_settings` row). The on/off behaviour in `contract.md` is read from source
  (`HomeView.tsx`) and is to be proven by the Frontend change's unit tests over the fixtures.
- No screenshots were saved; section presence was asserted from server HTML.
