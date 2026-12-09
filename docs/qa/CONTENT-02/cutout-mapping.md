# CONTENT-02 — Homepage cut-out ↔ SKU mapping (audit C4)

The homepage uses **two separate kinds of product picture**, and they're changed in different places:

| | Showroom cut-outs | Catalogue photographs |
| --- | --- | --- |
| What | Transparent product cut-outs drawn as part of the approved homepage design | One white-background photo per SKU |
| Where they live | `public/showroom/*.webp`, committed to Git, deployed with the code | Supabase Storage (`product-media`), matched on exact SKU |
| Who changes them | Developers, through a reviewed code change | Owner / Manager: admin product editor, **"Replace the photograph"** (`src/components/admin/products/ProductPhoto.tsx:149`) |
| Where customers see them | Hero stands, "Featured products" shelf, Shop-by-need tiles, Why-Jojo proof card, Surfex video poster | Product cards, product pages, cart, search |

So replacing a catalogue photo **never changes a cut-out**, and the reverse is also true. That
separation is intended (DESIGN.md: "real product cutouts are separate layers"). The risk is
that the two silently show **different packaging** for the same product. The mapping and
process below make that visible.

## Mapping

All seven files were added in commit `90716d3` (2026-11-18, "Integrate the approved Jojo Usafi
storefront showroom"). Pack sizes and approved source photographs come from the committed
catalogue (`src/lib/catalogue/generated/catalogue.json`).

| Cut-out file (`public/showroom/`) | SKU | Product (Product Master name) | Pack | Approved catalogue source photo | Used at |
| --- | --- | --- | --- | --- | --- |
| `multix-5l.webp` | EP01-A02 | Multix Multipurpose Detergent Lemon Fresh | 5LT | `EP01-A02 - 5L Multix Multipurpose Detergent Lemon Fresh.png` | Hero stand `Showroom.tsx:13` · Featured shelf `FeaturedShelf.tsx:17` · Housekeeping tile `Showroom.tsx:32` |
| `ozone-15l.webp` | EP05-A03 | Ozone Liquid Laundry Detergent Ocean Breeze | 1500ML | `EP05-A03 - 1500ML Ozone Laundry Liquid Ocean Breeze.png` | Hero stand `Showroom.tsx:14` · Featured shelf `FeaturedShelf.tsx:18` · Laundry tile `Showroom.tsx:29` · Why-Jojo proof card `Showroom.tsx:212` |
| `softi-500ml.webp` | EP09-A07 | Softi Handwash Aloevera | 500ML | `EP09-A07 - 500ML Softi Handwash Aloe Vera.png` | Hero stand `Showroom.tsx:15` · Featured shelf `FeaturedShelf.tsx:19` · Personal care tile `Showroom.tsx:33` |
| `chap-chap-750ml.webp` | EP02-B06 | Chap Chap Dishwashing Liquid Lime Fresh | 750ML | `EP02-B06 - 750ML Chap Chap Dishwashing Liquid Lime Fresh.png` | Featured shelf `FeaturedShelf.tsx:20` · Kitchen tile `Showroom.tsx:30` |
| `quack-750ml.webp` | EP04-A06 | Quack Toilet Cleaner Ocean Bliss | 750ML | `EP04-A06 - 750ML Quack Toilet Cleaner Ocean Bliss.png` | Featured shelf `FeaturedShelf.tsx:21` · Washroom tile `Showroom.tsx:31` |
| `tashu-15l.webp` | EP06-A03 | Tashu Fabric Softener Floral Fantasy | 1500ML | `EP06-A03 - 1500ML Tashu Fabric Softener Floral Fantasy.png` | Featured shelf `FeaturedShelf.tsx:22` · Laundry tile `Showroom.tsx:29` |
| `surfex-poster.webp` (+ `surfex-demo.mp4`) | EP18-A07 | Surfex Surface Sanitizer | 500ML | `EP18-A07 - 500ML Surfex Surface Sanitizer.png` | Surfex video poster/clip `SurfexStory.tsx:94-95` |

Notes:

- In the file names, "15l" means **1.5 litres (1500ML)**, not 15 litres. The pack sizes are
  correct; only the file names are ambiguous. They're left unchanged because cut-out files are
  out of scope.
- `showroom-panorama.webp` is the hero backdrop, not a product. The brand logos (`multix.webp`,
  `ozone.webp`, …) are brand marks, not product cut-outs. Neither is mapped to a SKU.
- Whether each cut-out was made *from* the listed catalogue photo isn't recorded in Git. The
  table pairs each cut-out with the approved photo of the **same SKU and pack**. Design should
  confirm the original artwork source when a cut-out is next replaced.
- Side observation, not changed: Surfex (EP18-A07) is in category `cat_housekeeping`, but the
  Surfex story's secondary link opens `?category=washroom-and-surface-care`
  (`SurfexStory.tsx:88`).

## What the test guarantees

`src/components/home/cutouts.test.ts` (part of `npm test`) reads `FeaturedShelf.tsx`,
`Showroom.tsx` and `SurfexStory.tsx` **as text** (their composition isn't touched) and fails
when any of these happens:

1. A shelf or hero-stand cut-out is paired with a different SKU than in the table above.
2. Any literal homepage cut-out (tiles, proof card, poster) isn't in the table.
3. A mapped file is missing from `public/showroom/` (including `surfex-demo.mp4`).
4. A mapped SKU is missing from the committed catalogue, or its pack size has changed.

The table lives twice: here and as `CUTOUTS` in the test. **Change both in the same commit.**

## Replacement process

**A. Packaging changes for a product in this table** (e.g. a new Multix 5LT bottle):

1. **Owner / Manager** replaces the catalogue photo in admin as usual. Product cards and pages
   update straight away. The homepage cut-out does **not**.
2. The same person tells **Lead** the SKU, because it's in this table. (Recommended follow-up,
   not built: a line on the admin photo card for these seven SKUs saying "This product also
   appears as homepage artwork — tell the web team." `ProductPhoto.tsx` belongs to Frontend.)
3. **Design** produces a new cut-out from the newly approved photograph. Keep the same file
   name and a similar aspect ratio: hero stands fix width/height in `Showroom.tsx:13-15`.
4. **Frontend** commits the replacement file under the same name and updates the "Approved
   catalogue source photo" column and date here. `cutouts.test.ts` keeps passing because SKU
   and pack are unchanged.
5. **Design / Owner** signs off the hero alignment at the DESIGN.md widths (390 → 3440) before
   merge. A cut-out is part of the approved composition, not a data field.

**B. A different product should appear** (shelf, hero stand or tile):

- That's a merchandising decision (CONTENT-01 Q1). The code change edits
  `FeaturedShelf.tsx` / `Showroom.tsx`, adds the new cut-out, and updates `CUTOUTS` in the
  test plus this table — all in one commit. The test fails until all three agree.

**C. A mapped product is hidden, archived or out of stock in admin:**

- Nothing breaks: the shelf and hero skip a SKU that isn't public (`FeaturedShelf.tsx:30-33`,
  `Showroom.tsx:51-54`). Tile art stays, because tiles advertise a category, not a SKU. No action
  is needed unless the product is gone for good (then follow B).

**Never:** point a cut-out at a catalogue photo URL, or copy an admin upload into
`public/showroom/` without the steps above. Either one turns an admin photo edit into a silent
homepage design change.
