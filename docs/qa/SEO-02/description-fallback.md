# SEO-02 — EN/SW product description contract (FOR CONTENT REVIEW)

Task SEO-02a (audit S1, first half of SEO-02). Written 2026-12-09 by the SEO worker on
branch `granular/jojo-seo-researcher-8d507a`. **Status: proposal for Content review —
Lead routes it.** Nothing here changes code outside `src/lib/seo/product-schema.ts`.

## 1. Status and review routing

- Implemented and tested **on fixtures only**: `resolveLocalised()` in
  `src/lib/seo/product-schema.ts` (tests in `product-schema.test.ts`). It is the single rule
  the JSON-LD builder uses, and the one proposed for visible copy and page metadata.
- **Not** wired: `src/lib/catalogue/queries.ts` still sets `description: ""` for every
  product (line 119, audit S1). That file is Content's for CONTENT-02, so connecting the
  table is a follow-up for its owner (see §4).
- Content to confirm: the fallback order (§3), the "approved" definition (§2, §6) and the
  supply list (§5).

## 2. Source of truth

Table `public.product_content`, created in
`supabase/migrations/20260909090100_catalogue.sql` (line 310):

| Column | Type | Meaning for this contract |
| --- | --- | --- |
| `product_id` | uuid → `products.id` | the SKU the text belongs to |
| `locale` | text → `locales.code` | `'en'` or `'sw'` — the same codes as the app's `Locale` type (not the hreflang tag `sw-TZ`) |
| `name` | text, non-blank | localised product name (§6: not yet used by the storefront) |
| `description` | text, nullable | the description; NULL or blank = none |
| `usage_notes` | text, nullable | not used by this contract |

Primary key `(product_id, locale)`: at most one row per product per language.

Who can read and write it (`supabase/migrations/20260909130100_rls_policies.sql`, lines 330–345):
the public can read a row only when its product is public (`jojo_product_is_public`);
staff can read; only catalogue managers can insert or update.

Who writes it today:

- The Google Sheet sync. The Sheet's `DESCRIPTION` column is "Storefront copy, stored in
  product_content for the English locale" (`src/lib/sheets/columns.ts:141`).
  `writeDescription` (`src/lib/sheets/run.ts:660`) and product creation
  (`src/lib/sheets/create.ts:249`) only ever write `locale = 'en'`.
- **Nothing writes Kiswahili rows today.** The migration comment says so: "Kiswahili rows
  simply do not exist yet and the storefront falls back to English rather than inventing a
  translation."

**What "approved" means here.** The table has no approval or status column. This contract
treats text as approved when a catalogue manager or the controlled Sheet sync wrote it. That
is the only gate there is. If Content wants a separate "draft vs approved" state, that is a
schema change (Backend migration), not something the storefront should guess (§6).

Current data, from the committed catalogue snapshot (`docs/CATALOGUE.md`): the Product Master
holds a description for **1 of 201** rows. The live table was not queried; shared-data rules
apply.

## 3. Fallback order

Per product, per page language. Blank or whitespace-only text counts as absent.

| Page | 1st | 2nd | Otherwise |
| --- | --- | --- | --- |
| English (`/product/…`) | approved `en` description | — | **no description** |
| Kiswahili (`/sw/product/…`) | approved `sw` description | approved `en` description | **no description** |

Rules:

- **Never machine-generated or machine-translated**, never written by an AI agent, never
  composed from the name, brand or pack size. An empty slot stays empty. (This matches
  `docs/I18N.md`: catalogue content is "owned by the Product Master … Translating them here
  would mean inventing catalogue data".)
- An approved Kiswahili description is **never** shown on the English page.
- The same resolved text is used everywhere on a page: visible copy, `<meta name="description">`
  and JSON-LD `description`. One rule, so they cannot disagree. Google's structured-data
  policy forbids marking up content that isn't visible to readers of the page.
- When nothing resolves: no paragraph is rendered, the page metadata keeps the site-wide
  default description, and the JSON-LD omits `description`. Google lists it as recommended,
  not required.
- Product **names** use the same order in the builder (approved `sw` → `en`). Today every
  name comes from `products.display_name` via `product_shelf`, which is English (§6).

Known consequence, for the record: while most SW pages fall back to English text, Google may
treat their main content as untranslated. Google: "Localized versions of a page are only
considered duplicates if the main content of the page remains untranslated"
(https://developers.google.com/search/docs/specialty/international/localized-versions,
accessed 2026-12-09). That is a content gap, not a reason to generate text.

## 4. Where it is read (today, and the proposed change)

| Place | File (owner) | Today | Proposed (follow-up, owner's task) |
| --- | --- | --- | --- |
| Catalogue load | `src/lib/catalogue/queries.ts:119` (Content, CONTENT-02) | `description: ""` for all | read `product_content (locale, description)` for public products once per cache fill; keep both locales on the product, e.g. `descriptions: { en, sw }` |
| Product page body | `src/views/ProductView.tsx:122` (Frontend) | renders `product.description` if non-empty | render `resolveLocalised(descriptions, locale)?.text` |
| Product card | `src/components/product/ProductCard.tsx:90` (Frontend) | same | same rule (or no description on cards, Design's call) |
| Page metadata | `src/app/(en)/product/[slug]/page.tsx:22`, `src/app/(sw)/sw/product/[slug]/page.tsx:22` | `description: product.description \|\| undefined` | same resolved text, so EN and SW metadata follow §3 |
| JSON-LD | `src/lib/seo/product-schema.ts` (SEO) | built, fixtures only | receives `description: { en, sw }` and applies §3 itself |
| Admin editor | `src/lib/catalogue/admin.ts:141` | `description: ""` | out of scope here; note that managers will need a way to enter Kiswahili text |

`resolveLocalised` lives in `src/lib/seo/product-schema.ts` today. If Content and Frontend
adopt it for visible copy, it should move to a neutral module (e.g. `src/lib/i18n/content.ts`)
under one owner. Moving it is a one-line import change.

## 5. What Content must supply

1. **Confirmation** of §3, or the changes wanted.
2. **English descriptions** through the existing Sheet `DESCRIPTION` column, for at least
   the first product family chosen for the SEO-02 pilot: truthful, written by a person, with
   no claims the master can't support (no "best", no health or safety claims, no prices or
   offers in the text).
3. **Kiswahili descriptions** for the same family, reviewed by a fluent Kiswahili speaker. There
   is **no write path yet**: the sync writes English only. Content and Backend must agree one
   before any SW text can exist (a Sheet column such as `DESCRIPTION_SW`, or the admin editor).
4. **Kiswahili product names**: only if the business wants them. Until then SW pages use the
   English name, as `docs/I18N.md` already states.
5. A decision on whether "approved" needs its own state (§6).

## 6. Open questions for Content / Lead

- **Approval state.** Is "written by a manager or the Sheet sync" enough, or should
  `product_content` gain an approval column (Backend migration) so drafts never reach the
  storefront?
- **Names.** `product_content.name` exists, but the storefront uses `products.display_name`.
  The sync creates the `en` row with `name = display_name`. Should a Kiswahili `name` override
  the visible product name on SW pages? That affects the cart and orders, so Content and Backend
  should decide it together.
- **Usage notes.** `usage_notes` is unused. Should it ever be visible? If yes, it must not enter
  `description` silently.
- **Pilot family.** Which product family gets real EN + SW descriptions first (SEO-02 pilot)?
