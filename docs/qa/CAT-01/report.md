Agent identity: Codex / GPT-6

Task / role: CAT-01 — displayed / payable / structured-data sale-price parity / Jojo — Backend

Status: needs-review

Base/result commit/branch: `5172298` / implementation `19f4f42` (report-only handoff commit follows) / `granular/jojo-backend-a8abb4`. Continued the existing clean branch; no merge, rebase, push or reset.

Observed problem and resulting behaviour: The catalogue mapped Product.price from price_tzs while the shelf effective price, checkout quote and placement used offer_price_tzs when present. Product cards/detail pages and cart totals consequently used the base price. The catalogue now spreads the common pricing adapter, making Product.price the payable price and preserving base/offer facts and availability for SEO. No live price was queried, guessed, edited or repaired.

Changed paths:

- `src/lib/commerce/price.ts` — pure payable-price resolver, catalogue adapter and typed SEO hook.
- `src/lib/commerce/price.test.ts` — SQL-rule/validation/availability fixtures.
- `src/lib/commerce/price-mapping.test.ts` — isolated test of the actual catalogue mapping.
- `src/lib/catalogue/queries.ts` — exactly one import plus one price-mapping replacement.
- `tests/db/19-price-parity.test.ts` — five authored, unexecuted quote/order parity scenarios.
- `docs/qa/CAT-01/report.md`.

Checks actually run:

| Exact command | Result |
| --- | --- |
| `git log --oneline -1`, `git status --short --branch`, `git remote -v` | Expected base, clean branch and existing origin |
| `npm run typecheck` | Final PASS; includes new database test compilation |
| `npm run lint` | PASS, no errors/warnings |
| `npm test -- src/lib/commerce/price` | PASS: 25 focused tests in two files |
| `npm test` | PASS: 325 tests in 26 files |
| `npm run schema:check` | **FAIL**: existing Windows CRLF parser defect; database.types.ts “has no Tables block” |
| `node docs/qa/BE-01/schema-lf-diagnostic.mjs` | PASS: static in-memory LF diagnostic; 25 migrations / 466 statements |
| `git diff --check`, `git diff --cached --check` | PASS |

An initial resolver error-field mismatch was corrected to the existing Result.reason shape before final checks. scripts/schema-check.mjs remains unchanged and outside ownership. Lead's fix is not in this branch; the diagnostic does not count as a pass for the normal command. No build, browser/server, live database test or database migration command ran. No .env file or secret access was needed.

Evidence level: **source and isolated fixture/unit tests**. Not authenticated runtime or rendered-browser evidence.

Screenshots/traces: None. This report contains source references and test outcomes; database verification is PENDING QA-01, credentials, verified development target and lease.

Limitations:

- The normal schema gate still fails on the known CRLF issue. Lead must rerun it after integrating the script fix.
- The schema defines no offer activation flag, start date, expiry date or timed-offer rule. Actual “expired” fixtures cannot be authored honestly without inventing unsupported business semantics. Tests cover the supported inactive case: offer explicitly cleared to NULL. They do not claim timed-expiry coverage.
- Live offer existence remains unknown. No query was made to determine it.
- SEO's requested main-checkout folder `C:\Users\ADMIN\Jojo-Usafi\docs\qa\SEO-02\` did not exist when checked. Per the task's explicit fallback, the contract below is defined here; no substitute location was searched and no main-checkout file was changed.
- No Offer JSON-LD is emitted by this change. SEO-02b must consume the hook and verify the final builder output.
- Catalogue remains cached for 300 seconds and checkout prices current database values. This closes rule divergence for the same facts; it does not promise that an old displayed snapshot cannot become stale after a legitimate price change. Existing cache invalidation and quote/reprice behaviour remain unchanged.
- Database scenarios use the BE-02 keyed placement RPC and need its expansion migration installed before their scheduled run. QA owns harness integration/cleanup and old keyless test migration.

Next useful task: Lead integrates the two-line catalogue patch with Content, applies its schema-check fix and shares the SEO contract; QA runs the authored parity scenarios after QA-01; SEO-02b builds/verifies Offer markup.

## Exact pricing rule and reuse

The authoritative expression is unchanged:

```sql
coalesce(p.offer_price_tzs, p.price_tzs)
```

It appears in `20260909140000_commerce.sql:144` for quote unit_price and line_total, and `20260909090700_views_and_rls.sql:45` for the shelf effective_price_tzs. Placement and amendments use jojo_resolve_lines, so the stored order prices follow that same SQL expression.

The existing domain function `src/lib/domain/money.ts:107 effectivePriceTzs` already implements this rule and the database money/offer constraints. The new commerce resolver delegates to it rather than adding another independent implementation:

```ts
resolvePayablePrice(basePriceTzs: number, offerPriceTzs?: number | null)
// => { payable: number, base: number, onOffer: boolean }
```

Offer present means onOffer=true and payable=offer, including a valid zero offer. No offer means payable=base. A non-null offer must be below base, and money must be a nonnegative PostgreSQL integer; invalid facts throw rather than becoming zero or silently falling back to base. Stock availability does not change the price. The adapter also rejects missing authoritative price/availability instead of presenting fabricated data.

The exact SQL expression is recorded verbatim in unit-test comments and asserted against the existing migration source for quote unit price, line total and shelf effective price. The checker could express this kind of source assertion, but scripts/ is outside ownership; the authorized unit-test alternative keeps the check in the task's paths. No migration was added or edited.

## Content merge: precise edits

Content's label changes are **not present** in this branch. Preserve them in the integrated version; do not replace the whole file.

Only these edits were made to `src/lib/catalogue/queries.ts`:

1. Add at current line 5: `import { cataloguePriceFields } from "@/lib/commerce/price";`
2. Replace original line 113, now line 114: `price: row.price_tzs!,` with `...cataloguePriceFields(row),`.

The adjacent `offerPrice: row.offer_price_tzs` stays unchanged. No badge/label/category/description mapping, cache settings, Product types, component or page was changed.

Existing consumer paths now receive payable Product.price automatically: `ProductCard.tsx`, `ProductView.tsx`, `CartView.tsx`, `FeaturedShelf.tsx`, `Showroom.tsx`, and `src/lib/cart.tsx:109` (lineTotal = product.price * quantity). Admin base-price editing uses its separate mapping and remains unchanged.

## SEO-02b contract

`src/lib/commerce/price.ts` exports:

```ts
interface ProductPricingFields {
  payablePriceTzs: number; // integer TZS; the Offer.price source
  basePriceTzs: number;    // original catalogue base, not the payable offer
  onOffer: boolean;
  availability: "https://schema.org/InStock" | "https://schema.org/OutOfStock";
}
```

The catalogue adapter attaches these fields to every mapped product at runtime and sets existing Product.price to the same payable value. Availability comes from the public shelf's in_stock value (available inventory > 0), not on-hand stock. An out-of-stock product retains the same payable price but exports OutOfStock; this does not make it orderable.

For the existing static Product type, which is outside this task's scope, SEO can get a typed input without casting:

```ts
import { productOfferFields } from "@/lib/commerce/price";

const offerInput = productOfferFields(product);
// Pass these fields into productJsonLd's finalized input contract.
// Offer.price comes from offerInput.payablePriceTzs; currency stays TZS.
```

Pass the whole mapped product so the preserved basePriceTzs is retained. The hook supports old base-priced Product fixtures too; it does not mutate the product. Do not rebuild the base price from the payable value or reimplement offer selection in the JSON-LD builder. ProductPricingFields is exported if the owning agent later extends the common Product type.

## Coverage authored and observed

Twenty resolver/adapter unit cases cover base-only, present offer, cleared offer, zero offer/base, omitted offer, invalid money/offer relationships, SQL source parity, in/out-of-stock availability, preservation of base price and missing-data rejection. Five mapping cases invoke the actual getCatalogue mapping with isolated Supabase/cache doubles and verify Product.price, cart multiplication and SEO inputs agree. These 25 tests ran.

Five DB cases are authored for base-only, present offer, explicitly cleared offer, sold-out offer and zero offer. Each creates a new run-token SKU, links run-owned catalogue/media, uses a dedicated run-token delivery zone, and records opening/count movements through stock RPCs. Only the scenario's own product is read or edited. It compares the actual shelf effective price, pure resolver, catalogue adapter, SEO fields and jojo_quote_order output; for in-stock cases it also compares the keyed placement response and persisted order_items.unit_price_tzs/line_total_tzs. Sold-out placement must be refused without an order. Ledger sums must match inventory. No snapshot restore or global cleanup logic was added.
