# BE-15 - approved product descriptions

Status: implemented and verified offline; NOT loaded into hosted Supabase and NOT deployed.
Owner: Backend / Codex, branch granular/jojo-backend-a8abb4.
Setup merged by fast-forward from 3640fc1 to fe4ccf3. Early checkpoint: b809474.
The current Owner-delegated approval of all 95 CSV rows supersedes the historical pilot-only gate.

## Outcome and changed files

- src/lib/catalogue/queries.ts: one additional cached public-RLS content query, explicit select allowlist product_id/locale/description and EN/SW locale filter. A content-query failure throws, never becomes fake empty copy. The cache version changes; existing five-minute expiry and catalogue tag remain.
- src/lib/catalogue/types.ts: optional descriptions map preserves compatibility with older catalogue/admin fixtures. The legacy description string carries EN; customer components and SEO consume the locale map only.
- src/views/ProductView.tsx and src/components/product/ProductCard.tsx: use resolveLocalised from src/lib/i18n/content.ts. SW falls back to EN, blank content renders nothing, and paragraphs carry the actual language. Existing classes/layout retained.
- src/lib/seo/product-page.ts: metadata and JSON-LD receive the same locale fields. No resolved description means inherited site metadata and no JSON-LD description. Product names remain English; usage_notes is neither selected nor displayed.
- scripts/load-descriptions.mjs: explicit operator-only loader; never run as a CLI in this task.
- Tests: src/lib/catalogue/descriptions-loader.test.ts, src/lib/commerce/price-mapping.test.ts, src/lib/seo/product-page.test.ts, src/lib/sheets/plan.test.ts.
- This report, local check logs and descriptions-preview.html (offline CSV review, NOT a storefront render).

## Storage: no new migration required

There is NO products.description column or separate description_sw column.
The real storage is public.product_content.description keyed by (product_id, locale),
with locale en or sw. See supabase/migrations/20260909090100_catalogue.sql.
BE-12 uses these same rows. No migration was written or applied for BE-15.
Hosted migration state was deliberately not inspected. A missing product_content table
or locale setup on a target is an existing baseline migration prerequisite, not a new SW column.

Existing content rows receive an update containing ONLY description, scoped to product_id
and locale. Existing name and usage_notes are preserved. A missing locale row must be
inserted with its identity and the mandatory name copied from products.display_name;
this is the schema-required English placeholder, not a translated name. Database defaults
and the existing updated_at trigger still run. No products, prices, inventory, sync_state,
sync bases, audit ledgers or Sheet cells are explicitly written by this script.

## Loader operation (Owner/authorised operator only; NOT executed here)

Use a verified intended target and the existing environment variables SUPABASE_URL
(or NEXT_PUBLIC_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY. If credentials need setting
up, use Granular's project-scoped Vault; never paste a key into source or a command.
This task did not access the Vault or environment secret values.

Commands from the repository root, each a single PowerShell line:

```powershell
node scripts/load-descriptions.mjs --dry-run
node scripts/load-descriptions.mjs
```

Both commands contact Supabase; dry-run performs reads only. They are future operator
instructions, not part of this offline task. The fixed input is
docs/content/descriptions-final.csv; no replacement path or arbitrary input flag is accepted.
CSV headers, quoting, four columns, 95 unique SKUs, both descriptions and provenance are
validated before connecting. Quoted commas, escaped quotes, BOM and CRLF are supported.

Every SKU and its existing EN/SW content is checked before ANY write. Unknown SKUs,
read failures and invalid names refuse the entire preflight. Dry-run emits counts only:
products, updates, inserts, unchanged, written (zero). Apply skips exact matches and
emits the same counts on success. Errors never echo raw service errors, secrets or copy.

Writes are sequential, NOT a transaction. An apply failure can leave a partial result.
Coordinate with Sheet editors/sync before applying; do not run concurrently with other
description editors. Review the target and dry-run again after a failure. The loader does
not change sync agreement records or clear conflicts. It does not invalidate the Next.js
cache: after applying, existing deployments can retain cached content for up to five
minutes unless the normal authorised catalogue invalidation path is used.

Load the approved data and replace the old Sheet text, especially EP10-A02, BEFORE
rolling out the reader. This task did not verify that the historical unsafe text has
already been replaced in either hosted source. Do not deploy this wiring over old copy.

## Exactly what the next Sheet sync does

Source reviewed: src/lib/sheets/columns.ts, rows.ts, plan.ts, run.ts,
descriptions.ts and src/lib/domain/sync.ts. These findings assume a valid row and an
unrestricted apply run. Invalid/duplicate rows, unresolved conflicts, stale state and
field restrictions can hold writes.

### English: DESCRIPTION is bidirectional

The importer changes the database but deliberately does not alter the last-agreed base.

| Sheet/base situation after import | Next sync outcome |
| --- | --- |
| Sheet blank and last-agreed EN blank (or Sheet otherwise unchanged from its base) | Database-only change wins: imported EN stays in DB and is written BACK to DESCRIPTION. An unchanged blank is not a clearing instruction. |
| Sheet changed to blank since a nonblank base, while imported EN also differs from that base | Both sides changed and disagree: conflict; neither description wins automatically. The product row is held, including SW updates. |
| Imported EN equals the base, but Sheet changed to blank | Sheet-only edit wins: EN description is explicitly cleared to null. This also applies to a later intentional blank after both sides have agreed on the imported text. |
| No last-agreed base | First meeting changes neither bidirectional value. Imported EN stays in DB; a blank DESCRIPTION is not automatically filled. |
| Sheet and DB contain identical approved text | No description mutation is required; normal sync can record agreement. |

A nonblank divergent Sheet edit follows the same three-way rules as a blank edit.
The exact live outcome cannot be chosen without the live base/state, which this task
did not read. Claims that every blank always overwrites, always conflicts or always
survives would be incorrect.

### Kiswahili: DESCRIPTION SW is Sheet-owned

Missing header, empty cell or whitespace-only cell does NOTHING and preserves the
imported SW text. Nonblank text different from DB replaces the SW description, with
no per-description conflict comparison and no write-back to the Sheet. Matching text
does nothing. The surrounding row safety holds still apply. Blank cells cannot clear SW.
The existing whole-row timestamp warning may flag SW older than EN; it does not repair
or approve either text.

### What the Owner must put in the Sheet

For each matching SKU, copy description_en from the approved CSV into DESCRIPTION and
description_sw into the optional DESCRIPTION SW column (exact header with spaces).
Keep SKU unchanged. The source column is provenance and is NOT a sync column to add.
Replace EP10-A02's former claim-bearing text as part of this same reconciliation.
Do not rely on empty SW cells for long-term source preservation, even though they
preserve the current database value. Review the sync dry-run and resolve any existing
row conflicts through the supported workflow before applying. Keep both approved
language cells populated and re-review SW whenever EN changes.

## Fresh offline verification

All five requested commands passed on the final implementation:

| Command | Result |
| --- | --- |
| npx tsc --noEmit | PASS, exit 0 |
| npm test --silent | PASS, 774 tests in 68 files |
| npm run lint | PASS, exit 0 |
| npm run i18n:check | PASS, 381 keys, EN/SW parity |
| npm run schema:check | PASS, static only: 26 migrations / 485 statements |

Logs are adjacent: typecheck.txt, tests.txt, lint.txt, i18n.txt, schema.txt.
Initial checks caught a new-query mock missing .in() plus two test typing issues;
all were fixed before these final passes. The schema checker separately notes the
existing pending ADM-02 RPC; this is not a BE-15 migration or a live-schema assertion.

Added tests cover real catalogue mapping/isolation, empty content, content-read failure,
metadata/schema locale parity, component source wiring/language tags, all 95 approved
CSV records, malformed/duplicate input, missing-SKU refusal before writes, count-only
dry run, scoped updates/inserts and the EN sync scenarios above. Existing BE-12 tests
cover SW blank preservation and row holds. Tests import pure loader functions against
an in-memory fake only; its CLI entrypoint was never invoked.

## Limitations and next action

No hosted Supabase, Sheets, Vault, live sync, database reset, deployment or push.
No build, authenticated browser test, responsive screenshot sweep or actual storefront
render was run. The local HTML is only an escaped presentation of the approved CSV;
it is not evidence that the storefront is live. ProductView checks are source assertions;
SEO and catalogue checks execute their functions against mocks.

Lead reviews this commit, reconciles Sheet values and existing conflicts, then routes
the authorised target dry-run/apply and deployment separately. Verify real EN/SW product
pages, fallback lang attributes and metadata/schema after that rollout.
