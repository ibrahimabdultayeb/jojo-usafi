# S8 · Regular customers

## What changed

**Local result** — The Owner and Manager can open **Reports → Regular customers** in English or Kiswahili. The first view shows people due today and overdue, with the longest overdue first. **All regular customers** adds upcoming dates and people whose timing is still uncertain. Each page shows up to 12 people.

The list shows order count, spend in TZS including delivery, usual interval, last purchase, and up to two usual products. These are the products in the most separate orders, with quantity and recency breaking ties. The name opens the matching customer record. A phone with no current profile retains its order history but has no customer link or contact button.

**Consent and access** — The reminder button opens WhatsApp only when the matching customer has explicitly agreed. It does not send a message. Withdrawing consent removes the link on reload. Checkout does not ask for this permission yet, so most or all customers will have no button. The page explains this in both languages. The checkout box and customer consent switch remain separate S8b work under D3.

D5 keeps the entire report, including spend and phone numbers, away from order staff. Both the page and the database check access. The new read-only function checks for Owner or Manager, uses a fixed empty search path, and leaves table permissions and row security unchanged.

Work started by merging the requested setup branch at `888d226c`. Migration [20261222100000_customer_rhythm.sql](../../../supabase/migrations/20261222100000_customer_rhythm.sql) and locally generated types are in `90fc4cb2`. The server reader, validation and [due-date tests](../../../src/lib/admin/customer-rhythm.test.ts) are in `26a7db4c`. No changes went to the live database, a remote branch or a deployment.

## Who is due

Only paid, completed orders count. Demo orders never contribute. The report groups orders by their recorded phone number and uses the date of completion in Tanzania. A shared or changed number can affect the result.

- **Three or more orders** use the customer's median number of days between purchases.
- **Two orders** use the shop median for the category bought most often. If categories tie, the most recent wins, then the category ID breaks a remaining tie. Each basket counts once per category. The category needs at least 20 repeat gaps. A missing or zero median means “Too early to tell.”
- **Due today** means this is the first whole day at or above 125% of the interval. For example, gaps of 10 and 14 days give a 12-day median. After 14 days the customer is still early, on day 15 they are due, and on day 16 they are overdue.
- **Returning buyers' share** counts orders after each phone's first purchase, divided by all qualifying orders. It appears after 20 repeat purchases overall. The comparison uses last week's actual share and the existing Progress calculation for typical earlier weeks, when enough history exists.

## Local checks and screenshots

The bilingual Reports page, translations and navigation are in `7c85fabe`. All figures and names in the screenshots come from synthetic local test records.

| Check | Result |
| --- | --- |
| Fresh database | Passed. Started with the project’s `scripts/dev/Use-LocalSupabase.ps1` and a disposable local Supabase project, `jojo-s8a8` on ports 61321 and 61322, to keep other workers’ databases separate. A fresh reset applied all 38 migrations in order. The copies of all 38 migrations and 32 database test files matched the originals byte for byte. Only the temporary runner’s paths, identifiers and local ports changed. |
| Database tests | 378 passed, including [all four S8 tests](../../../tests/db/28-customer-rhythm.test.ts). Four existing tests skipped, three for real Sheets and one for the pending removal of legacy checkout code. |
| Due logic | Verified early, due today and overdue, same-day orders, the 19 versus 20 category boundary, two products from the same category in one basket, and exclusion of demos from purchases, spend and timing. |
| Permissions | Owner and Manager received the report. Order staff, a signed-in user without a staff role and an anonymous request received a permission error and no data. No change to checkout or customer permissions. |
| Types and schema | Regenerated the TypeScript types from local Supabase. A second generation after reset matched exactly. TypeScript and the offline schema check passed. The local security advisor flagged the existing public `citext` extension only. |
| Translation and unit checks | 2,141 keys matched in both languages. All 1,366 unit tests in 139 files passed, including 11 S8 cases. |
| ESLint and production build | Zero lint errors. Twelve existing warnings in QuickAdvance, PdpAddBar and PhotoZoom. The production build completed with 259 static pages and the new dynamic report. One test catalogue product had an invalid price, so the build skipped its structured search data. |

**Browser checks** — Signed in to the local production build with test Owner, Manager and order-staff accounts. Verified navigation from Reports, both languages, customer links, keyboard disclosure, reduced motion, collapsed sidebar, page two and back. The staff page and its source contained no S8 customer records. Removing database permission blocked access. Temporarily making the function unavailable showed an error, and Retry restored the selected view. Separate temporary local responses exercised loading, no regular customers and nobody due. The original function was restored and checked again.

One consenting test customer produced exactly one link to the expected number in each language. Turning consent off removed it. No WhatsApp message was sent.

| View | English | Kiswahili |
| --- | --- | --- |
| 390 px | [Summary](owner-en-390.jpg) · [Contact](owner-en-390-consent.jpg) | [Summary](owner-sw-390.jpg) · [Contact](owner-sw-390-consent.jpg) |
| 1440 px | [List](owner-en-1440.jpg) | [List](owner-sw-1440.jpg) |
| 2560 px | [List](owner-en-2560.jpg) | [List](owner-sw-2560.jpg) |

Additional views show [no one opted in](no-consent-en-1440.jpg), [all regular customers](all-en-1440.jpg) and [order staff denied](staff-denied-en-1440.jpg).

[Layout measurements](layout.json) cover 390, 430, 768, 1024, 1440, 1920, 2560 and 3440 CSS pixels in both languages. The sampled rows used tabular figures. No horizontal page overflow or clipped row text was detected. Measured icon and number centre differences were zero pixels.

## Rollback

**Rehearsed on the disposable local database.** The [rehearsal script](rollback.sql) dropped only `public.jojo_customer_rhythm()` inside a transaction. It confirmed the S8 function was absent and the S7 stock forecast still existed. Rolling back restored S8 with execution allowed for authenticated users and denied to anonymous users. The function’s internal role check still applies.

If the feature ever needs to be withdrawn, restore the earlier app first to remove the report and its links. Then use a new migration to drop just this function, reload the PostgREST schema and regenerate database types. There are no S8 customer records, tables or consent changes to undo. The rehearsal script automatically undoes the drop.

## Kiswahili for native review

Native review is pending for these 41 additions in `adminRhythm`. Please check the phrasing for overdue purchases, the median interval and permission for reminders. Keep the words inside braces unchanged.

| Key | English | Kiswahili |
| --- | --- | --- |
| title | Regular customers | Wateja wa kudumu |
| share | Orders from returning buyers | Maagizo ya wateja waliorejea |
| allTime | All paid, completed orders | Maagizo yote yaliyolipwa na kukamilika |
| lastWeek | Last week | Wiki iliyopita |
| typical | Typical ({n} weeks) | Kawaida (wiki {n}) |
| categories | Typical reorder interval | Muda wa kawaida kati ya maagizo |
| shortSample | Estimates appear after 20 repeat purchases in a category. | Makadirio huonekana baada ya manunuzi 20 ya kurudia katika kundi moja. |
| waiting | Waiting for 20 repeat purchases | Tunasubiri manunuzi 20 ya kurudia |
| notice | Checkout doesn’t ask for reminder consent yet. Most customers won’t have a WhatsApp button. Only customers who have agreed can be contacted here. | Wakati wa kuagiza, wateja bado hawaombwi ruhusa ya kutumiwa vikumbusho. Wengi hawataonyeshwa kitufe cha WhatsApp. Hapa unaweza kuwasiliana tu na waliokubali. |
| how | Who is due? | Nani anatarajiwa kununua tena? |
| method | We group completed, paid orders by phone number and exclude demos. A customer is due when the time since their last order reaches 125% of their usual interval. For three or more orders we use their median gap. For two orders we use the category’s median after 20 repeat purchases. Shared or changed numbers can affect estimates. | Tunapanga maagizo yaliyolipwa na kukamilika kwa namba ya simu na kuondoa maagizo ya majaribio. Mteja anatarajiwa kununua tena muda tangu agizo la mwisho unapofikia asilimia 125 ya muda wake wa kawaida. Kwa maagizo matatu au zaidi tunatumia muda wa kati wa mteja. Kwa maagizo mawili tunatumia muda wa kati wa kundi baada ya manunuzi 20 ya kurudia. Namba zinazotumiwa na watu kadhaa au zilizobadilishwa zinaweza kuathiri makadirio. |
| dueList | Due to reorder | Wanaotarajiwa kununua tena |
| all | All regular customers | Wateja wote wa kudumu |
| customer | Customer | Mteja |
| orders | Orders | Maagizo |
| spend | Spent including delivery | Jumla pamoja na usafirishaji |
| usual | Usually every | Kila baada ya |
| categoryEstimate | Category estimate | Makadirio ya kundi |
| last | Last order | Agizo la mwisho |
| buys | Usually buys | Bidhaa za kawaida |
| contact | Contact | Mawasiliano |
| consent | Agreed to WhatsApp reminders | Amekubali kupokea vikumbusho vya WhatsApp |
| noConsent | No consent | Hajatoa ruhusa |
| message | Message {name} on WhatsApp | Mtumie {name} ujumbe wa WhatsApp |
| due | Due today | Anatarajiwa leo |
| overdue | Overdue | Muda umepita |
| later | Due {date} | Anatarajiwa {date} |
| unknown | Too early to tell | Bado ni mapema kujua |
| oneDay | 1 day | Siku 1 |
| days | {n} days | Siku {n} |
| ago | {n} days ago | Siku {n} zilizopita |
| yesterday | Yesterday | Jana |
| today | Today | Leo |
| empty | No regular customers yet | Bado hakuna wateja wa kudumu |
| emptyBody | Customers appear after their second paid, completed order. | Wateja huonekana baada ya agizo lao la pili kulipwa na kukamilika. |
| none | Nobody is due yet | Bado hakuna anayetarajiwa kununua tena |
| noneBody | See all regular customers to check upcoming dates or missing estimates. | Angalia wateja wote wa kudumu ili kuona tarehe zijazo au makadirio yanayokosekana. |
| unavailable | Couldn’t load regular customers. Please try again. | Imeshindikana kupakia wateja wa kudumu. Tafadhali jaribu tena. |
| next | Next | Inayofuata |
| previous | Previous | Iliyotangulia |
| page | Page {n} of {total} | Ukurasa wa {n} kati ya {total} |
