# SEO-01 — Should categories get indexed pages?

Written 2026-12-09 by the SEO worker. A recommendation, not a decision to publish pages.
No keyword volumes, rankings or local demand are claimed: none have been measured.

## What exists today

- Shop filtering is query-string based: `/shop?category=<slug>` (also `brand`, `need`,
  `sort`), same in `/sw/shop`. Every filtered URL's canonical is Shop All (`/shop`,
  `/sw/shop`) — verified in rendered HTML (`rendered/build/shop_category_laundry-care.head.txt`).
  So no category page can be indexed under the current design; that is consistent and safe.
- The catalogue's real categories, from the committed snapshot
  `src/lib/catalogue/generated/catalogue.json` (201 master rows, 95 publishable; the
  production build on this branch prerendered 95 product paths per language from the live
  `product_shelf`, matching the snapshot count):

| Category (slug) | Master rows | Publishable products | Publishable families |
| --- | ---: | ---: | ---: |
| Housekeeping (`housekeeping`) | 60 | 32 | 16 |
| Personal Care (`personal-care`) | 71 | 32 | 16 |
| Laundry Care (`laundry-care`) | 40 | 18 | 9 |
| Washroom & Surface Care (`washroom-and-surface-care`) | 27 | 12 | 6 |
| Vehicle Care (`vehicle-care`) | 3 | 1 | 1 |

- Category names and one-line blurbs exist in **English only** (owned by the Product Master;
  `docs/I18N.md`). Product names and descriptions are English only too, and 200 of 201 rows
  have no description.

## What Google's guidance implies

- Faceted navigation [G3]: filtered URLs can create large URL spaces; if you don't need them
  indexed, block or de-emphasise them and "allow crawling of just the individual items' pages
  along with a dedicated listing page that shows all products without filters applied". If
  you *do* want filtered pages indexed, keep a stable order, use `&`, and "Return an HTTP 404
  status code when a filter combination doesn't return results". Canonical-to-unfiltered is
  listed as a weaker, longer-term signal. Jojo's URL space is small (5 categories, ~22
  brands, a few sorts), so the current canonical approach is adequate; no crawl-budget harm
  has been demonstrated (audit S5 says the same).
- Localized versions [G2]: "Localized versions of a page are only considered duplicates if the
  main content of the page remains untranslated." A Kiswahili category page today would
  carry an English category name, English blurb and English product names — its main content
  would be essentially untranslated.

## Recommendation

1. **Do not build indexed category pages in SEO-01.** Keep filters as query parameters with
   the Shop All canonical. This is correct for brand, sort and `need` filters permanently.
2. **Candidate for a later, separate task (proposed SEO-03), in principle yes for four
   categories**: Housekeeping, Personal Care, Laundry Care, Washroom & Surface Care. They
   have 12–32 published products across 6–16 families each, i.e. enough real items for a
   listing that is genuinely different from Shop All. As dedicated path routes
   (e.g. `/shop/laundry-care` and `/sw/shop/laundry-care`), each with self canonical,
   reciprocal `en`/`sw-TZ`/`x-default` alternates, sitemap entries, and a real 404 for an
   unknown slug.
3. **Vehicle Care: no.** One published product; a category page would be a thin duplicate of
   that product page. Revisit if the shelf grows.
4. **Gates before SEO-03 starts** (all are missing today):
   - a production domain and `APP_ENV=production` deployment (staging stays closed);
   - Search Console connected (below), plus a few weeks of query data to see whether people
     actually search by these category terms — or a deliberate decision to build without it;
   - Content-owned, truthful category copy in **both** languages (at minimum the category name
     and a short intro in Kiswahili), so the SW pages are not untranslated duplicates [G2];
   - a decision on the empty-category case (a category whose products are all withheld should
     return 404 and drop from the sitemap, not render an empty page) [G3];
   - Frontend ownership of the route and navigation change (shared components are not SEO's).
5. No mass landing pages: no per-area ("detergent Kinondoni") or per-keyword pages. The
   delivery-area content belongs on real pages only if it is true and useful.

## Search Console status

**Not connected.** There is no Search Console property, so there is no observed impression,
query, country or indexing data in this report. To connect it:

- choose and attach the production domain;
- create a **Domain property** in Search Console and verify ownership with a DNS TXT record
  at the domain's DNS host (needs the domain owner's account — a business decision and
  credential this worker does not have);
- after launch, submit `https://<domain>/sitemap.xml`, then use the Page Indexing report to
  confirm utility pages show "Excluded by noindex", that invalid products are not indexed,
  and that `hreflang` pairs are accepted; use URL Inspection on one EN/SW pair [G1].

## Sources (accessed 2026-12-09)

- [G1] https://developers.google.com/search/docs/crawling-indexing/block-indexing
- [G2] https://developers.google.com/search/docs/specialty/international/localized-versions
- [G3] https://developers.google.com/crawling/docs/faceted-navigation (formerly
  https://developers.google.com/search/docs/crawling-indexing/crawling-managing-faceted-navigation)
