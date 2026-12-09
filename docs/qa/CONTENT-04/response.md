# CONTENT-04 — Content's answer to SEO's product-description contract

Status: complete (review and recommendations only; no code, dictionary or data edits). Owner: Jojo — Content & Localisation.
Answers `docs/qa/SEO-02/description-fallback.md` (SEO-02a). Base: `setup/granular-workspace-2026-12-09` @ `b2b6ac1`, merged by fast-forward.

## Summary

| # | Question | Content's answer |
| --- | --- | --- |
| 1 | Fallback order | **Confirmed as proposed,** with four conditions: mark English fallback with `lang="en"`, whole-field fallback only, no Kiswahili without English, and re-check the Kiswahili when the English changes |
| 2 | "Approved" | **No migration for the pilot.** Approved = in the synced column **and** checked against the checklist, with a review log. Add an approval column on a named trigger (cost below) |
| 3 | Kiswahili write path | **A Sheet column, `DESCRIPTION SW`,** Sheet → database only. Content and Backend agree; the Owner adds the column |
| 4 | Writing rules | A 15-item checklist (§4) |
| 5 | Names / `usage_notes` | **Names stay English** (orders, tracking and checkout errors all use the English name). **`usage_notes` stays hidden** |
| 6 | Pilot | Proposed: Chap Chap Dishwashing Liquid Lemon Fresh (`EP02-A`). **OWNER DECISION** |
| 7 | `resolveLocalised` | Move it to `src/lib/i18n/content.ts`, owned by Content with SEO as reviewer, and retire the conflicting per-row helper in `src/lib/domain/content.ts` |

**Blocker found:** the only existing description (`EP10-A02`, Bubbles Shower Gel Bubblegum 5LT) claims it washes away "bacteria, viruses and germs". It would go live as soon as `queries.ts` reads `product_content`. **Do not wire the loader until that text is rewritten by a person or cleared** (§2).

**Evidence level:** source and migration reading, plus the committed catalogue snapshot. No database queries, no runtime check and no live Sheet read. Kiswahili wording examples here are vocabulary notes for the fluent reviewer, not approved copy.

## 1. Fallback order

**Confirmed, with four conditions.** The order stays as SEO proposed:

| Page | 1st | 2nd | Otherwise |
| --- | --- | --- | --- |
| English | approved EN | — | none |
| Kiswahili | approved SW | approved EN | none |

Reasons for confirming:
- It matches the rule the site already uses for homepage copy (`src/lib/site-content.ts` lines 144–146) and the policy in `docs/I18N.md`: fall back, never invent.
- English is the Product Master's language and the reviewed source. A Kiswahili text shown on the English page would be the one text an English reader can't check.
- `resolveLocalised()` (`product-schema.ts` lines 114–122) implements exactly this, and blank or whitespace-only text counts as absent.

Conditions Content asks for:

1. **Mark the fallback language.** When a Kiswahili page shows English text, that element must carry `lang="en"`. `resolveLocalised` already returns `locale` for exactly this, and Frontend should use it. Without it, screen readers read English with Kiswahili pronunciation, and the page's `sw-TZ` language claim is wrong for that paragraph. Visible copy needs no "in English" label: product names and brands already fall back silently, and a label only on descriptions would be inconsistent.
2. **Fall back the whole field, per field.** Take the whole description from one language. Never mix sentences from two languages, and never fill a gap in a partial Kiswahili text with English. Decide the description separately from the name, because the name stays English (§5).
3. **No Kiswahili without English.** A Kiswahili description is only written as a counterpart of an approved English one, saying the same facts. That keeps the English page's "none" case honest and makes §2's staleness check possible.
4. **Staleness.** If the English text is corrected after the Kiswahili was approved (for example, a claim removed), the Kiswahili still wins on SW pages and keeps the old claim. The runtime rule stays simple, and the process covers it instead: an English edit means the Kiswahili is re-checked or cleared (checklist item 15). `product_content.updated_at` is maintained by a trigger (`20260909090100_catalogue.sql` line 344), so Backend can report "SW older than EN" without a migration (Next tasks).

On metadata and JSON-LD: Content agrees that visible copy, `<meta name="description">` and JSON-LD use the same resolved text. On a Kiswahili page, that sometimes means an English meta description, which is truthful. When nothing resolves, the Kiswahili page keeps the Kiswahili site-wide default (`sw.meta.siteDescription`).

## 2. What "approved" means

**The gate today is "who can write", not "was it checked".** Only Owner or Manager accounts can insert or update `product_content` (RLS, `20260909130100_rls_policies.sql` lines 338–345), and the Sheet sync writes the English row from the `DESCRIPTION` column (`run.ts` lines 660–694).

**Evidence that this gate alone is not enough.** The one description in the catalogue already passed it: `EP10-A02`, Bubbles Shower Gel Bubblegum 5LT (`src/lib/catalogue/generated/catalogue.json` line 4414). It says the gel is "formulated to wash away bacteria, viruses and germs" and "leaves your skin feeling nourished". Those are the health and skin claims §4 rules out. Under the proposed definition it counts as approved, and it reaches the English product page the moment `queries.ts` line 125 stops hard-coding `description: ""`.

| Option | What it is | Cost |
| --- | --- | --- |
| **A. Keep the definition, add a process gate** | "Approved" = present in the synced Sheet column (or saved by an Owner/Manager), **and** checked against §4. Drafts never go into the synced column. A short review log records who checked each SKU, and for Kiswahili who the fluent reviewer was. | No code. A one-off review of existing text before wiring. |
| **B. Add an approval state** | `product_content` gains `status` (`draft` / `approved`, default `draft`), `approved_by`, `approved_at`. Public read requires `status = 'approved'`. | Backend: one migration with a backfill (the existing row starts as `draft`), a rewrite of the `product_content_public_read` policy, changes to two sync writers (`run.ts` `writeDescription`, `create.ts`), and DB tests proving the public can't read drafts. Frontend: an approve control in the admin. Plus a design question: how a Sheet edit becomes approved (another Sheet column, or approval in the admin). |

**Recommendation: A for the pilot, with B on a named trigger.** The pilot is one product line written by one or two people. For that, a migration and an approval UI cost more than the risk they remove. Option A also matches how the Sheet already governs prices and visibility: what is in the synced column is live.

Conditions for A:
1. **Before anyone wires `queries.ts`,** the existing `EP10-A02` text is rewritten by a person or cleared in the Sheet. That is an Owner decision, because it is the master (Owner question 4).
2. **Drafts live outside the synced columns.** Use a separate tab or document, and paste text into `DESCRIPTION` / `DESCRIPTION SW` only once it is checked.
3. **A review log** at `docs/content/description-log.md` records SKU, writer, checker, Kiswahili reviewer and date. Content keeps it.

**Move to B when any of these happens:** descriptions extend beyond the pilot family, more than two people write them, the admin editor gains description fields (edits would then bypass the Sheet process), or any text that breaks §4 reaches the storefront.

## 3. The Kiswahili write path

| | **Sheet column `DESCRIPTION SW`** | **Admin editor field** |
| --- | --- | --- |
| Where the text lives | In the Product Master, next to `DESCRIPTION`, on the same row | Only in the database |
| Review | The writer and reviewer see English and Kiswahili side by side, so a stale Kiswahili text is visible at a glance | One product at a time, and the English is not beside it unless the UI is built to show it |
| Matches `docs/I18N.md` | Yes: "When the database carries Kiswahili catalogue content, it will come from [the master]" | No. A database restore or reseed from the master would lose it |
| Safety machinery | Reuses the sync's column-ownership table (`columns.ts`), dry run, audit events and conflict handling. A column not yet in the table is reported as unknown, never guessed | New server action, validation and permission checks. `productContentSchema` exists, but nothing uses it yet |
| History | Google Sheets version history shows who changed what and when | Only `updated_at`, with no author |
| Work | Backend: add the column to `columns.ts`, let `writeDescription` and `create.ts` take a locale, read `sw` in `loadProducts`, and add tests. Owner adds the column to the Sheet | Backend and Frontend: `admin.ts` doesn't even select descriptions today ("the editor shows an empty box"). Needs a select, a form field, a server action, tests and admin copy |
| Status today | The sync is documented as **live and synchronised** (`docs/GOOGLE_SHEET_SYNC.md` line 12) | Not started |

**Recommendation: a Sheet column, with the header `DESCRIPTION SW`.** The Sheet's headers use spaces, not underscores, for example `META DESCRIPTION` and `SEO SLUG`. Further details for Backend:
- **Ownership:** give it `authority: "sheet"` (Sheet → database, never written back) rather than `"both"`. With one writer there are no conflicts. Upgrade it to `"both"` only if an admin field is ever added.
- **Locale isolation:** the English writer must never touch the `sw` row, and vice versa. Today `writeDescription` hard-codes `locale = 'en'` and `loadProducts` filters on `en` (`run.ts` line 141), so this is already true. Keep it true with a test.
- **The `name` problem:** `product_content.name` is `NOT NULL` and non-blank (`20260909090100_catalogue.sql` line 313), so a Kiswahili row needs a name. Copy `products.display_name` (English) into it, exactly as the English writer does (`run.ts` line 691). It is a placeholder, not a Kiswahili name. The storefront and SEO must read only `description` from `sw` rows (§5). If option B in §2 ever happens, the same migration can make `name` nullable for non-English rows.

**Who must agree:** **Content**, which owns the column's meaning, the checklist and the review process, and **Backend**, which owns the sync code, the `name` placeholder and the tests. **The Owner** must add the column to the Product Master, because it is his Sheet (Owner question 3). Frontend is not needed for the write path.

## 4. Writing checklist for descriptions

For the manager writing a description. Every line must be a "yes" before the text goes into the synced column.

**Both languages**

1. ☐ **Every fact is on the pack label or in the Product Master.** If you can't point to where it says so, leave it out.
2. ☐ **A person wrote it.** No AI tools, no Google Translate, and no pasting the manufacturer's or another shop's marketing text, which usually carries claims we can't make.
3. ☐ **No "best".** That also rules out "No. 1", "cheapest", "strongest", "most effective", "unbeatable" and any comparison with another brand.
4. ☐ **No health or safety claims, even if the pack makes them.** Nothing about killing or washing away germs, bacteria or viruses. No "antibacterial", "safe for children / babies / skin", "gentle on hands", "non-toxic", "eco-friendly", "hypoallergenic", "dermatologically tested", "kills 99.9 %", and no skin or body effects ("moisturising", "nourishing").
5. ☐ **No prices, offers or promises.** No price, discount, "sale", "free delivery", delivery times, "in stock" or "limited stock". The page already shows those, and they change.
6. ☐ **It doesn't mention the pack size,** so the same text stays true for every size of that product. Using one text across all pack sizes is fine.
7. ☐ **It says what the product is, what it's for, and its scent or variant,** as the label states. It is not just the name repeated.
8. ☐ **No instructions or warnings.** No dilution, dosage or "how to use". Those stay on the label (§5).
9. ☐ **1 to 3 short sentences, about 150 to 300 characters,** with the most useful sentence first. Search results often show only the first ~150 characters.
10. ☐ **Plain text only.** No emoji, ALL CAPS, links, phone or WhatsApp numbers, bullet symbols or HTML.

**Kiswahili, additionally**

11. ☐ **A fluent Kiswahili speaker wrote or checked it,** and their name is in the review log.
12. ☐ **Same facts as the approved English:** nothing added, nothing left out.
13. ☐ **Brand names, product names and pack sizes stay exactly as printed,** for example "Chap Chap".
14. ☐ **It uses everyday Tanzanian Kiswahili, not word-for-word translation,** and the shop's agreed words where they apply (Kikapu, Agizo; `docs/I18N.md`).
15. ☐ **When the English changes, the Kiswahili is re-checked the same day or cleared.**

**Before publishing:** someone other than the writer reads it against this list. For Kiswahili, this is required. Then log it.

> **Worked example (the existing `EP10-A02` text):** it fails item 4 ("formulated to wash away bacteria, viruses and germs"; "leaves your skin feeling nourished and silky soft"; "intensive long-lasting moisture") and probably item 1. Content does not supply a rewrite here: under item 2, product descriptions must be written by a person, and this agent is not one.

## 5. Kiswahili product names and `usage_notes`

### Product names: keep English everywhere (no Kiswahili names in V1)

- **Orders store the English name.** At checkout, every line is built from `products.display_name` (`20260909140000_commerce.sql` line 138) and saved into `order_items.product_name` (line 398). The same name appears in checkout errors ("%s has just sold out", lines 200–212), order tracking (line 631) and the order staff receive. A Kiswahili name on the Kiswahili product page and cart would not match any of those, and a customer could not recognise their own order.
- **Pack text is the identity people pick by.** The names are what is printed on the bottle. Delivery and shop staff match the physical product by that text.
- **Search** would need both names indexed.
- `product_content.name` for `sw` rows holds only the English placeholder (§3). The loader must not read it, and SEO should pass `name: { en: <the H1 text> }` only.

If the Owner later wants Kiswahili wording for products, the cheaper and safer route is **Kiswahili category names** (`category_content` already exists, with the same fallback). For example, the shelf heading could read "Sabuni ya vyombo" while the product keeps its printed name. A per-product Kiswahili line would be a secondary label under the English name, never a replacement in the cart, checkout, orders, tracking or admin. Either route needs Content, Backend and Frontend to agree.

### `usage_notes`: keep it hidden in V1

- Usage notes are instructions and warnings: dilution, dosage, "do not mix with…". An incomplete or mistranslated instruction can hurt someone. Mixing bleach (`EP07`, `EP08`) with an acid cleaner (`EP14`) is a real household hazard. The pack label is the authoritative source, and the product photo already shows the pack.
- If the Owner wants it shown later:
  - it is copied **verbatim from the manufacturer's label**;
  - it appears in its own "How to use" / "Jinsi ya kutumia" section, **never merged into `description`**, the meta description or JSON-LD;
  - Kiswahili appears only where the pack itself carries official Kiswahili text (copied, not translated by us);
  - it always ends with "Read the label before use".
- Until then, nothing reads `usage_notes`, and nothing should write it.

## 6. Pilot product family — OWNER DECISION

> **⚠ OWNER DECISION. Content proposes; the Owner decides. Nothing below is decided.**

**Proposal:** **Chap Chap Dishwashing Liquid Lemon Fresh**, family `EP02-A`, with its two pack sizes on sale: `EP02-A02` (5LT) and `EP02-A06` (750ML). If the first one goes smoothly, extend to the other three scents (`EP02-B`, `-C`, `-D`, 6 more SKUs on sale). The same text pattern carries across with only the scent changed.

Why this family:
- **Lowest claim risk.** Washing dishes needs no germ, skin, medical or chemical-hazard language. The riskier lines are disinfectant (`EP03`), sanitiser (`EP18`, `EP19`), antiseptic (`EP20`), bleach (`EP07`, `EP08`), drain and acid cleaners (`EP13`, `EP14`), and personal care (`EP09`, `EP10`, `EP21`), where checklist item 4 does the most work. A pilot should test the process, not the hardest rule.
- **Clean data.** Both SKUs on sale have approved photos and no price flags. The obvious alternative, Multix Multipurpose Detergent, has the open TZS 128 price problem on `EP01-A01` (`docs/CATALOGUE.md`, open items).
- **Settled Kiswahili vocabulary.** "Sabuni ya kuoshea vyombo" is an everyday term, so the fluent review checks the process rather than settling new terminology. (The exact wording is the fluent reviewer's call.)
- **One text per scent covers both sizes** (checklist item 6). That keeps writing to a minimum and checks that no pack size slips into the text.
- **An everyday repeat purchase,** so it is a realistic search and product-page test in both languages.
- **Not `EP10`** (the family holding the one existing description). That text needs rewriting anyway, and personal care is the hardest category for the rules.

**Alternatives** if the Owner prefers: Tashu Fabric Softener (`EP06-A`, also low risk, but "fabric softener" has less settled Kiswahili), or Multix Multipurpose Detergent Lime / Orange / Blue (`EP01-B/C/D`, avoiding the `EP01-A` price issue).

**Evidence:** from the committed snapshot `src/lib/catalogue/generated/catalogue.json`, read-only. The live `product_shelf` was not queried, so confirm both SKUs are on sale before writing.

## 7. Where `resolveLocalised` should live

**Finding: the codebase already has three fallback helpers, and one of them disagrees with §1.**

| Helper | Rule | Used in production? |
| --- | --- | --- |
| `resolveLocalised` (`src/lib/seo/product-schema.ts` lines 114–122) | **Per field.** SW → EN → none; EN → none; blank counts as absent | JSON-LD builder (fixtures only so far) |
| `pick` / `resolveContent` (`src/lib/site-content.ts` lines 145–176) | Per field, same rule | Yes: homepage hero, announcement, promo |
| `resolveContent` (`src/lib/domain/content.ts` lines 60–67) | **Per row.** Returns the `sw` row if one exists, else the `en` row. Blank is not treated as absent | No: tests only (`customers.test.ts` lines 85–94) |

The per-row helper is the dangerous one. With §3's placeholder rows, a `sw` row can exist with a name but no description. `resolveContent` would return that row, and the English description would never be reached, which breaks §1. Its name says "content", so someone could reasonably reach for it when wiring `queries.ts`.

**Recommendation:**
- **Move `resolveLocalised` and the `LocalisedText` type to `src/lib/i18n/content.ts`.** Keep it pure (no `server-only`, no React) so that server pages, client views and the SEO builder can all import it. `product-schema.ts` then imports it, a one-line change, and its four tests (`product-schema.test.ts` lines 230–236) move to `src/lib/i18n/content.test.ts`.
- **Retire `resolveContent` in `src/lib/domain/content.ts`,** or rewrite it per field on top of `resolveLocalised`, so the repo holds one rule. Its zod schemas (`productContentSchema`, …) can stay where they are.
- **Optional, later:** `site-content.ts` `pick` can call the same function. The behaviour is identical, so it is a tidy-up, not a fix.
- **Document the rule** in `docs/I18N.md` under "What is translated, and what is not": the three-row table in §1 plus the `lang="en"` condition.

**Owner of `src/lib/i18n/content.ts`: Content & Localisation.** It is language policy, sits beside the dictionaries and `config.ts`, and is governed by `docs/I18N.md`. **SEO is a required reviewer** for any change, because JSON-LD and metadata depend on it. Frontend consumes it. Content does the move in one small commit, and SEO reviews it.

## Owner questions

1. **Which product line should get the first real descriptions?** We suggest Chap Chap Dishwashing Liquid Lemon Fresh (5LT and 750ML), because it is simple and has no health claims to avoid (§6).
2. **Who will write the English, and who is the fluent Kiswahili speaker who checks the Kiswahili?** It must be people, not a tool.
3. **May we add a "DESCRIPTION SW" column to the Product Master Sheet,** right next to "DESCRIPTION"?
4. **The only description we have (Bubbles Shower Gel Bubblegum 5LT) says it washes away "bacteria, viruses and germs".** May we rewrite it, or clear it, before descriptions start showing on the website?

## Next tasks

In dependency order. Nothing here touches data until the Owner has answered.

| # | Owner | Task | Depends on |
| --- | --- | --- | --- |
| 1 | **Content** | Move `resolveLocalised` to `src/lib/i18n/content.ts` with its tests, and retire or rewrite the per-row `resolveContent` in `src/lib/domain/content.ts`. Add the fallback rule to `docs/I18N.md` | — (SEO reviews) |
| 2 | **SEO** | Change `product-schema.ts` to import from `src/lib/i18n/content.ts`. In SEO-02b, pass `name: { en }` only and `description: { en, sw }` | 1 |
| 3 | **Content** | Publish the §4 checklist as a one-page guide for managers, plus the review-log template at `docs/content/description-log.md` | — |
| 4 | **Backend** | Add `DESCRIPTION SW` to `src/lib/sheets/columns.ts` (`authority: "sheet"`). Let `writeDescription` and `create.ts` take a locale, filling the `sw` row's `name` with `display_name` as a placeholder. Read `sw` in `loadProducts`. Add tests proving EN writes never touch `sw` rows and the reverse. Add a sync-report line for "Kiswahili older than English" (`updated_at`) | Owner Q3 |
| 5 | **Content** (people, not agents) | Write and review the pilot English and Kiswahili texts against §4, and log them. Rewrite or clear `EP10-A02` | Owner Q1, Q2, Q4; for Kiswahili, also task 4 |
| 6 | **Content** | Wire `src/lib/catalogue/queries.ts` (line 125): read `product_content (locale, description)` for public products only, and keep `descriptions: { en, sw }` on the product. **Do not read `name` or `usage_notes`** | 1, and Owner Q4 resolved |
| 7 | **Frontend** | `ProductView.tsx` (line 123) renders `resolveLocalised(descriptions, locale)`, adding `lang="en"` when the resolved locale differs from the page. Both product routes' `generateMetadata` use the same resolved text. Cards: Design decides whether they show descriptions | 1, 6 |
| 8 | **SEO** | SEO-02b validation on the pilot pages: visible text = meta = JSON-LD, or all absent, in both languages | 2, 5, 7 (and CAT-01 for price) |
| 9 | **Backend** | Option B approval migration (§2), **only when a §2 trigger fires** | Trigger |

Status: **complete.** Awaiting the Owner's answers and Lead routing.
