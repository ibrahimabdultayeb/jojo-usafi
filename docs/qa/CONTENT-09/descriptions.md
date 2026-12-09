# CONTENT-09 — Pilot product descriptions and the EP10-A02 rewrite (for Owner approval)

Status: drafts written, **awaiting Owner approval**. Nothing here is live, and no code or data was changed. Owner: Jojo — Content & Localisation.

**At a glance (copy-paste ready):**

| SKU | DESCRIPTION (EN) | DESCRIPTION SW |
| --- | --- | --- |
| EP02-A02 (5LT) | `Lemon Fresh dishwashing liquid from Chap Chap, for washing your dishes.` | `Sabuni ya maji ya kuoshea vyombo kutoka Chap Chap, aina ya Lemon Fresh.` |
| EP02-A06 (750ML) | `Lemon Fresh dishwashing liquid from Chap Chap, for washing your dishes.` | `Sabuni ya maji ya kuoshea vyombo kutoka Chap Chap, aina ya Lemon Fresh.` |
| EP10-A02 (5LT) | `Shower gel from Bubbles with a Bubblegum fragrance, for everyday washing. It lathers as you wash.` | `Sabuni ya maji ya kuoga kutoka Bubbles, yenye harufu ya Bubblegum, kwa kuoga kila siku. Inatoa povu unapooga.` |
Base: main `setup/granular-workspace-2026-12-09` @ `cfd71ab` (CONTENT-08 included), merged by fast-forward.

**Owner decisions applied (9 Dec):**
- **Q1:** the pilot is Chap Chap Dishwashing Liquid Lemon Fresh, 5LT and 750ML.
- **Q2:** the team drafts and the Owner approves before anything goes live.
- **Q3:** a "DESCRIPTION SW" Sheet column; Backend adds the support.
- **Q4:** rewrite EP10-A02 with no health claims.

## How these were written

- **Source of facts: the catalogue snapshot only** (`src/lib/catalogue/generated/catalogue.json`, built from the Product Master). The Master CSV itself (`imports/`) is deliberately not in Git, so it isn't in this copy. The pack labels in the photos were **not** read; reading small print from a photo is guessing.
- **Facts available per SKU:**
  - **EP02-A02:** brand "Chap Chap"; product "Dishwashing Liquid Lemon Fresh"; category Housekeeping ("Multipurpose detergents and dishwashing."); 5LT jerrycan; no description.
  - **EP02-A06:** the same product; 750ML bottle; no description.
  - **EP10-A02:** brand "Bubbles"; product "Shower Gel Bubblegum"; category Personal Care ("Shower gels, handwash and everyday body care."); 5LT jerrycan; and the **651-character Master description**, the only one in the catalogue.
- **Rules:**
  - `docs/content/description-guide.md` and the 15-point checklist in `docs/qa/CONTENT-04/response.md` §4.
  - Nothing that isn't in the data. No "best". No health, safety, germ or skin claims. No prices, offers or stock. No pack size, so one text stays true for every size.
- **Two deliberate wording choices:**
  - **Chap Chap "Lemon Fresh" is presented as the variant's name, not as "a lemon scent".** The data never says it is a scent, and its siblings include "Blue Fresh". If the pack confirms a lemon fragrance, the Owner may change the wording; it is a one-word edit.
  - **Bubbles "Bubblegum" is called a fragrance,** because the Master's own text says "fragrance".
- **Kiswahili:**
  - Brand and variant names are kept exactly as printed (Chap Chap, Lemon Fresh, Bubbles, Bubblegum).
  - Words follow the CONTENT-08 glossary. "Sabuni ya maji" is liquid soap or detergent; "sabuni ya maji ya kuoga" builds on the site's existing "sabuni ya kuoga" for shower gel (`hero.body`).
  - Team-reviewed, as decided for CONTENT-08. Not a native speaker's sign-off.
- **Length:** all four texts are **shorter than the guide's suggested 150–300 characters** (71 to 109). The data holds no more facts, and padding would mean inventing them. If the Owner wants a longer text, the extra facts must come from the **physical pack label**, and the Owner adds them.
- **Guide rule 2 ("a person wrote it, no AI").** For these drafts it is replaced by Owner decision Q2: the team drafts with AI assistance, and the **Owner's approval is the human check**. Each log row says so. Recommendation: add a one-line note about this decision to `docs/content/description-guide.md` when the Owner confirms it as standing policy.

## 1. Chap Chap Dishwashing Liquid Lemon Fresh — EP02-A02 (5LT) and EP02-A06 (750ML)

**One text for both sizes.** Paste the same text into both Sheet rows.

**EP02-A02 · 5LT · `chap-chap-dishwashing-liquid-lemon-fresh-5lt`**

| Column | Text to paste |
| --- | --- |
| DESCRIPTION (EN) | `Lemon Fresh dishwashing liquid from Chap Chap, for washing your dishes.` |
| DESCRIPTION SW | `Sabuni ya maji ya kuoshea vyombo kutoka Chap Chap, aina ya Lemon Fresh.` |

**EP02-A06 · 750ML · `chap-chap-dishwashing-liquid-lemon-fresh-750ml`**

| Column | Text to paste |
| --- | --- |
| DESCRIPTION (EN) | `Lemon Fresh dishwashing liquid from Chap Chap, for washing your dishes.` |
| DESCRIPTION SW | `Sabuni ya maji ya kuoshea vyombo kutoka Chap Chap, aina ya Lemon Fresh.` |

**What each part rests on:**

| Phrase | Data source |
| --- | --- |
| "dishwashing liquid" / "sabuni ya maji ya kuoshea vyombo" | Product name "Dishwashing Liquid …"; category blurb "… dishwashing" |
| "for washing your dishes" | The product type's own purpose; the SW carries it in "ya kuoshea vyombo" (for washing dishes) |
| "Chap Chap" | Brand |
| "Lemon Fresh" / "aina ya Lemon Fresh" | Product name, as printed; "aina" = variant |

Lengths: EN 71, SW 71.

> **Owner:** ☐ Approve EN ☐ Approve SW ☐ Change requested: ______________________

## 2. Bubbles Shower Gel Bubblegum — EP10-A02 (5LT): rewrite

**EP10-A02 · 5LT · `bubbles-shower-gel-bubblegum-5lt`**

**Original (the Product Master's DESCRIPTION today, 651 characters):**

> Bubbles hydrating shower gel awakens your senses as you take your shower with a refreshing formula. Its rich lathering, moisturizing and cleaning properties leaves your skin feeling nourished and silky soft. Bubbles Shower Gel is good for everyday washing and is formulated to wash away bacteria, viruses and germs keeping you feeling fresh and clean. It provides an intensive long-lasting moisture without a greasy feeling. This nature-inspired fragrance will leave you feeling refreshed and rejuvenated. Use Bubbles Shower Gel to kickstart your day and at the end of a long day, before a truly restful night’s sleep to soothe and calm your senses.

**Rewrite:**

| Column | Text to paste (replaces the original) |
| --- | --- |
| DESCRIPTION (EN) | `Shower gel from Bubbles with a Bubblegum fragrance, for everyday washing. It lathers as you wash.` |
| DESCRIPTION SW | `Sabuni ya maji ya kuoga kutoka Bubbles, yenye harufu ya Bubblegum, kwa kuoga kila siku. Inatoa povu unapooga.` |

Lengths: EN 97, SW 109 (the original was 651).

**Kept, and why it is allowed:**

| Kept | Source | Why it is allowed |
| --- | --- | --- |
| "Shower gel" / "Sabuni ya maji ya kuoga" | Product name, and the Master text | What the product is |
| "Bubbles" | Brand | |
| "Bubblegum fragrance" / "harufu ya Bubblegum" | Product name, plus the Master's word "fragrance" | A fact about the variant; "nature-inspired" was dropped (below) |
| "for everyday washing" / "kwa kuoga kila siku" | Master: "good for everyday washing" | What it is for. "Good" was dropped as a judgement |
| "It lathers as you wash" / "Inatoa povu unapooga" | Master: "rich lathering" | A plain physical property, not a health claim. "Rich" was dropped as puffery |

**Removed — every claim, and the rule it breaks:**

| # | Original wording | Type of claim | Rule (checklist §4) |
| --- | --- | --- | --- |
| 1 | "formulated to **wash away bacteria, viruses and germs**" | **Germ / health** | 4: no germ, bacteria or virus claims, even if the pack says so |
| 2 | "keeping you **feeling fresh and clean**" | An effect on the person | 4, and 1: not a verifiable fact |
| 3 | "**hydrating** shower gel" | Skin | 4: no skin or body effects |
| 4 | "**moisturizing** … properties" | Skin | 4 |
| 5 | "leaves your skin feeling **nourished and silky soft**" | Skin | 4 |
| 6 | "an **intensive long-lasting moisture** without a greasy feeling" | Skin | 4 |
| 7 | "**awakens your senses** … with a **refreshing formula**" | Wellbeing | 4, and 1 |
| 8 | "leave you feeling **refreshed and rejuvenated**" | Wellbeing | 4, and 1 |
| 9 | "before a truly **restful night’s sleep** to **soothe and calm your senses**" | Sleep and calm (health-adjacent) | 4 |
| 10 | "**nature-inspired** fragrance" | Vague natural or eco claim | 4 ("eco-friendly" family), and 1 |
| 11 | "Use Bubbles Shower Gel to **kickstart your day** and at the end of a long day…" | Usage suggestion and marketing | 8: no how-to-use; 7: not what it is |
| 12 | "**rich** lathering", "**good** for everyday washing", "**cleaning properties**" | Puffery / obvious | 1 and 3 (judgement words); "cleaning" adds nothing to "shower gel" |
| — | The whole text, 651 characters | Length | 9: more than twice the limit |

> **Owner:** ☐ Approve EN ☐ Approve SW ☐ Change requested: ______________________
>
> The other EP10-A pack size on sale has no description today. The same rewrite would fit it word for word (no pack size in the text) if the Owner wants it there too.

## 3. Checklist results

Checked against the 15 points of `docs/qa/CONTENT-04/response.md` §4 (the same as `docs/content/description-guide.md`).

| # | Point | Chap Chap EN / SW | Bubbles EN / SW |
| --- | --- | --- | --- |
| 1 | Every fact is in the label or the Master | ✅ Snapshot only | ✅ Snapshot and Master text only |
| 2 | Written by a person, no AI | ⚠ **Replaced by Owner decision Q2:** AI-assisted team draft, with the Owner's approval as the human check | ⚠ Same |
| 3 | No "best" or comparisons | ✅ | ✅ |
| 4 | No health, safety, germ or skin claims | ✅ | ✅ (all 11 removed, above) |
| 5 | No prices, offers, stock or delivery promises | ✅ | ✅ |
| 6 | No pack size | ✅ (one text for both sizes) | ✅ |
| 7 | Says what it is, what it's for, and its type | ✅ | ✅ |
| 8 | No instructions or warnings | ✅ | ✅ ("kickstart your day" removed) |
| 9 | 1–3 short sentences, about 150–300 characters | ⚠ 1 sentence, 71 characters: **short on purpose** (no more facts in the data) | ⚠ 2 sentences, 97 / 109 characters: short on purpose |
| 10 | Plain text | ✅ | ✅ |
| 11 | SW written or checked by a fluent person | ⚠ Team-reviewed, as decided for CONTENT-08; the Owner approves | ⚠ Same |
| 12 | Same facts in SW as EN | ✅ | ✅ |
| 13 | Names and sizes as printed | ✅ Chap Chap, Lemon Fresh | ✅ Bubbles, Bubblegum |
| 14 | Everyday Kiswahili, the shop's words | ✅ "sabuni ya maji", "vyombo" | ✅ "sabuni ya maji ya kuoga", "povu" |
| 15 | SW re-checked whenever EN changes | ✅ Written together | ✅ Written together |

**Result: pass (Y), with the three ⚠ notes.** Points 2 and 11 are covered by the Owner's decisions, and point 9 is a deliberate shortfall. The log records the same.

## 4. After approval: exact next steps

In order. Steps 1–3 involve no code.

1. **Owner approves.** Tick the boxes above, or say "approved" to Lead with any edits. Content then **adds new rows** to `docs/content/description-log.md`, marked "Owner, approved <date>". The log is append-only, so the "pending" rows stay.
2. **English goes into the Sheet (it works today).** The Owner or Lead pastes the approved EN text into the Product Master's **DESCRIPTION** column:
   - row **EP02-A02** and row **EP02-A06**: the Chap Chap text;
   - row **EP10-A02**: the rewrite, **replacing the whole original text**.

   Then run the Sheet sync as a **dry run first**. It must show exactly **3 description changes and nothing else**. Then apply it. The sync writes the English row of `product_content` (`run.ts`, `writeDescription`).
3. **Kiswahili waits for Backend's column support (Owner Q3).** ⚠ **Do not add a "DESCRIPTION SW" column to the Sheet before Backend's change is live.** An unknown column **stops the whole sync**, prices and visibility included (`src/lib/sheets/columns.ts` line 217). A column the code expects but the Sheet lacks also stops it. Backend should either accept the column as optional, or agree a moment with the Owner to switch both at once. After that, paste the SW texts into **DESCRIPTION SW** for the same 3 rows, dry-run (3 SW changes only), and apply.
4. **Verify the live data (read-only, by Lead or Backend).** Confirm that `product_content` for EP10-A02 (`locale = 'en'`) now holds the rewrite. As a backstop, confirm that **no** row's description contains "bacteria", "virus", "germ", "moistur" or "nourish". Record the result in the log notes.
5. **Only then** may `src/lib/catalogue/queries.ts` read descriptions (CONTENT-04 next task 6, Content). It reads `product_content (locale, description)` for public products only, **filtered by the allowlist in §5**. It must not read `name` or `usage_notes`.
6. **Frontend** renders through `resolveLocalised` (`src/lib/i18n/content.ts`), adding `lang="en"` when English is shown on a Kiswahili page (CONTENT-04 task 7). **SEO** then validates that the visible text, the meta description and the JSON-LD agree (task 8).
7. **Content** appends "published <date>" rows to the log.

## 5. Extra guard: show only approved SKUs (recommendation)

**Recommendation: yes, add an allowlist for the pilot, in addition to replacing the EP10-A02 text.**

- **What it is:** a small Content-owned module, for example `src/lib/catalogue/approved-descriptions.ts`, listing SKU → approved locales:
  ```ts
  { "EP02-A02": ["en", "sw"], "EP02-A06": ["en", "sw"], "EP10-A02": ["en", "sw"] }
  ```
  `queries.ts` passes a description to the page **only** for an approved SKU and locale. Anything else is shown as none, which is exactly what customers see today.
- **Why, even after EP10-A02 is fixed:** replacing the text removes the **known** bad description. The allowlist protects against the **unknown** ones:
  - Anyone with Sheet access can type into DESCRIPTION, and the next sync publishes it.
  - A Sheet revert could bring the old EP10-A02 text back.
  - More Master text may arrive in later imports.

  With the allowlist, "in the Sheet" is no longer enough: the text must also be **logged and approved**. That is the CONTENT-04 §2 option A gate, enforced in code.
- **It fails safe.** A missing entry means no description, never an unreviewed one.
- **Cost:** one small module, one filter and a unit test (every listed SKU exists in the catalogue and has an approval row in the log). Each newly approved SKU is then a one-line change plus a deploy, which is fine at pilot scale.
- **When to retire it:** when descriptions outgrow the pilot, replace it with the `product_content` approval column (CONTENT-04 §2, option B). That is the trigger already agreed there.
- **Optional extra check:** a unit test that fails if any approved description contains a banned phrase ("bacteria", "virus", "germ", "kills", "antibacterial", "safe for", "moistur", "best"). It is cheap, and it catches a later edit that slips past review.
- **Who:** Content writes the module and the filter, as part of the CONTENT-04 task 6 wiring. SEO reviews it, because JSON-LD uses the same descriptions.
