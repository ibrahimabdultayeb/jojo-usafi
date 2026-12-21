# S14 Tagged-link reports and Share link

**Built and checked locally. Every gate passed, and the browser check passed 96 of 96.** I merged `setup/granular-workspace-2026-12-09` first; it was a clean fast-forward. S14 is commits `a6d21cb9` to `42289959`, plus this report. S14 needs no database change: it uses the S0c data already live. Everything ran against the local database only. Nothing was pushed or deployed.

## What staff get

All on **Website Journey**, below "Sessions by source" and "Sessions by device".

- **Sessions by tagged link.** One row per link label, for example *WhatsApp Status*: sessions that began on it, how many placed an order, and a rate when there is enough data. A last **Untagged sessions** row gives the comparison. Tapping a tagged row filters the whole page to that link. All rows are always shown, with no scrolling inside the panel. [English, 1440](en-1440-rows.jpg) · [Kiswahili, phone](sw-390-rows.jpg)
- **A visible Tagged link filter.** A fifth dropdown beside Category, Delivery zone, Source and Device. It writes `?campaign=` into the address and reads it back, so a shared address opens filtered. An address value that is not on the fixed list is ignored. Like source and device, it limits sales to orders linked to those visits. [Filter applied](filter-applied-en-1440.jpg)
- **Share a tracked link.** Choose where it will be posted (the plan's fixed list), the page (the shop, a category or a product) and English or Kiswahili. The full link appears, wrapped so it is never cut off. **Copy link** turns into a tick and **Copied** for 2.5 seconds, and screen readers hear the change. If the browser refuses the clipboard, the link is selected and a message says to copy it by hand. [Copied](share-copied-en-1440.jpg) · [Kiswahili, phone](sw-390-share.jpg)

Example link: `https://<shop>/sw/product/zero-stain-acidic-tile-grout-cleaner-1lt?src=tiktok`. Links start from the shop's configured public address (`NEXT_PUBLIC_SITE_URL`). Where none is set, as on this computer, they use the address the admin is open on, which is the same app.

## Small numbers, shown honestly

A row shows a rate only under the plan's rule for a rate (§3.2), using the same constants as the Progress library (`RULES.rate`):

- at least **30** sessions, and
- at least **5** of the rarer outcome: at least 5 with an order and 5 without.

Otherwise the row shows the plan's grey outline circle, **Too early to tell** (*Bado ni mapema kusema*), and a whole-sentence reason in each language, for example *"Only 2 sessions placed an order. A rate needs at least 5."* The counts themselves are always shown; only the percentage waits for enough data. The panel's short introduction states the rule.

| Example (in the local check) | Sessions | With an order | Shown |
| --- | ---: | ---: | --- |
| WhatsApp Status | 42 | 6 | **14.3%** |
| Flyer (QR), the plan's own "35, too early" case | 35 | 2 | Too early: only 2 placed an order |
| Instagram bio | 12 | 0 | Too early: only 12 sessions |
| TikTok, the link made by the helper | 1 | 0 | Too early: only 1 session |
| Untagged sessions | 39 | 0 | Too early: no session placed an order yet |

## Checks

| Gate | Result |
| --- | --- |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors. The 12 warnings are all in older files. |
| `npm run i18n:check` | Passed, 1,992 keys, English and Kiswahili in sync |
| `npm test` | 1,380 passed in 135 files |
| `npm run build` | Passed, 227 static pages, built against the local database |

The new unit tests include:

- **Link builder:** [share-link.test.ts](../../../src/lib/admin/share-link.test.ts) checks the exact address for the shop, a category and a product in both languages, and refuses unsafe pages, unknown labels and non-web addresses. It then opens **every** combination (11 labels × 2 languages × 3 kinds of page, 66 in all) through the real tracker. Each one records `source = campaign` with the right label, the right language and the right page.
- **Rows:** [campaigns.test.ts](../../../src/lib/admin/campaigns.test.ts) covers the 30-and-5 rule, the untagged row and that both dictionaries name exactly the fixed list.
- **Filter:** [journey.test.ts](../../../src/lib/admin/journey.test.ts) covers the `?campaign=` filter.

## Browser check

[check.mjs](check.mjs) ran in Chromium against the built app and the **local** database, after `scripts/dev/Use-LocalSupabase.ps1`. The server ran in the background and was stopped afterwards. Every claim is an assertion, and [results.json](results.json) keeps the numbers. Final run: **96 passed, 0 failed, no page errors.**

1. **Example rows.** For today, the script added synthetic tagged sessions (the table above). Their orders were existing local demo orders not yet linked to any visit. The script deleted them at the end; afterwards **0 test events** remained.
2. **Share link.** Signed in as the local test Owner, it chose *TikTok*, *A product* and *Kiswahili*. The link read `http://127.0.0.1:3187/sw/product/zero-stain-acidic-tile-grout-cleaner-1lt?src=tiktok`. Pressing Copy link showed **Copied**, the clipboard held exactly that link, and the button returned to Copy link. Switching to English dropped the `/sw`.
3. **Opened in a fresh browser.** A new phone-sized browser that had never signed in opened the copied link. It landed on the Kiswahili product page, was neither automated nor marked as staff, and the local database recorded:
   - `campaign tiktok sw session_start /product`
   - `campaign tiktok sw page_view /product/zero-stain-acidic-tile-grout-cleaner-1lt`
   - `campaign tiktok sw product_view /product/zero-stain-acidic-tile-grout-cleaner-1lt`

   Website Journey then listed **TikTok, 1 session, too early**. That visit was also removed at the end so the check can be rerun.
4. **Filter.** Choosing TikTok in the filter and pressing Apply wrote `?campaign=tiktok`, and the rows narrowed to TikTok alone. Opening `?campaign=wa-status` directly selected WhatsApp Status. `?campaign=Asha 0712` was ignored. *Clear filters* removed the campaign from the address.
5. **Layout.** At 390, 1440 and 2560 px, in English and Kiswahili, the check used the longest place label each time ("Ujumbe wa WhatsApp kwa wengi" in Kiswahili):

| Measured at all six sizes | Result |
| --- | --- |
| Every dropdown option fits when chosen, in the filters and the helper | Yes, at every size |
| Row name and number on one line | Within 0.5 px of each other |
| Grey circle level with "Too early to tell" | Within 0.4 px |
| Copy icon level with its words | Within 0.3 px |
| Language halves | Equal width; words within 0.5 px of centre |
| Whole link visible; no sideways scrolling; no row behind an inner scroll | Yes |
| Smallest text / lowest contrast | 13 px / 5.6 : 1 |

| | 390 px | 1440 px | 2560 px |
| --- | --- | --- | --- |
| English | [Filters](en-390-filters.jpg) · [Rows](en-390-rows.jpg) · [Share](en-390-share.jpg) | [Filters](en-1440-filters.jpg) · [Rows](en-1440-rows.jpg) · [Share](en-1440-share.jpg) | [Filters](en-2560-filters.jpg) · [Rows](en-2560-rows.jpg) · [Share](en-2560-share.jpg) |
| Kiswahili | [Filters](sw-390-filters.jpg) · [Rows](sw-390-rows.jpg) · [Share](sw-390-share.jpg) | [Filters](sw-1440-filters.jpg) · [Rows](sw-1440-rows.jpg) · [Share](sw-1440-share.jpg) | [Filters](sw-2560-filters.jpg) · [Rows](sw-2560-rows.jpg) · [Share](sw-2560-share.jpg) |

## Decisions and limits

- **The filter bar now sizes itself.** A fifth dropdown in one row left each about 100 px. That would have cut off the new labels and also existing ones that used to fit, such as "Mikocheni (local)". Each filter now keeps room for its longest label: three columns at 1440, five at 2560 and **one column on a phone**. On a phone this also fixes zone, source and category names that were already being cut off before S14 (for example "Mitandao ya kijamii"). Apply and *Clear filters* now share one cell.
- **An untagged row for comparison**, like "Direct (untagged)" in the plan's W6 sketch. It is today's total sessions minus the tagged ones, so it is shown only when there is something to compare against.
- **The page choice is a dropdown, not a switch.** The plan's sketch also shows `Page: [Shop ▾]`. Three switch buttons could not hold "Aina moja ya bidhaa" on a phone without cutting it off. Only the two-choice language switch remains.
- **"other" is offered as "Other places"** (*Mahali pengine*), for a place not yet on the list. Links stay labelled, never free text.
- **Not in this slice:** the ▲/▼ change markers in the W6 sketch. They need a period comparison under the Progress rules, and can follow on top of these rows. Sales by link for the Owner and Manager come from the filter: the totals at the top then count only orders linked to that link's sessions.
- **Small shared additions:**
  - `AdminIcon` gained `copy` and `link`.
  - The translation check now accepts *WhatsApp Status*, *TikTok* and *Facebook* as the same in both languages, as the plan's glossary asks.
- **Kiswahili needs native review**, like the rest of the analytics copy. The glossary supplied *Shiriki kiungo maalum*, *Nakili kiungo*, *Kiungo kimenakiliwa*, *Ujumbe wa WhatsApp kwa wengi*, *Kipeperushi (QR)* and *Bado ni mapema kusema*. These are my proposals:
  - the place names *Gumzo la WhatsApp*, *Ujumbe wa maagizo*, *Wasifu wa Instagram*, *Chapisho la Instagram*, *Mfuko (QR)* and *Mahali pengine*;
  - the panel and filter text and the reasons.
- **Not tried in a browser:** a browser that refuses clipboard access. Chromium allowed it here, so the fallback (select the link, show a message) is covered only by reading the code.
- **Local data.** The shared local database already held every migration, including S0c's, so no database was changed or reset. The only writes were the check's own test sessions, all removed afterwards.
