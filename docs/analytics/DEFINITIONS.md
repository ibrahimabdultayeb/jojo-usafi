# Website analytics definitions

These measures describe observed storefront activity and paid sales. A session is a browser tab, not a unique shopper. People who decline measurement can still buy. The orders table is the source of truth for purchases.

## Coverage and privacy

- The tracker creates a random UUID in sessionStorage on the first eligible event. A reload reuses the session. There is no persistent visitor ID, tracking cookie, localStorage identifier, cross-site script or idle timeout. Browsers may copy sessionStorage when duplicating tabs. Staff browsers hold one localStorage yes/no (`jojo.staff-device`, below). It is not an identifier and is never sent.
- Do Not Track, Global Privacy Control and reduced-data signals suppress tracking. Blocked storage, network failures, throttling, closing a tab and disabled scripts can leave gaps. These counts are estimates.

## Who is not counted

From the release that includes analytics slice S0a ([plan](../design/analytics/PLAN.md), Part 6), these visits are not counted. The tracker checks them before it stores anything and again before it sends a batch.

- **Automated browsers.** If `navigator.webdriver` is true (Playwright, Puppeteer, Selenium), the tracker stores and sends nothing. The events route also drops any request whose User-Agent names `HeadlessChrome`, `PhantomJS`, `Chrome-Lighthouse`, `Googlebot`, `bingbot` or `AdsBot-Google`. It reads that header only to decide, and never stores or forwards it. There is deliberately no bare "bot" rule, because real phones such as Cubot carry those letters.
- **Staff devices.** Submitting the admin sign-in, or opening the admin while signed in, sets `jojo.staff-device` to `"1"` in that browser's localStorage, unless a choice is already stored. A failed sign-in removes a mark it added. **Store Settings → This Device** switches the browser between *Not Counted* (`"1"`) and *Counted* (`"0"`). A deliberate *Counted* choice is never overwritten. Each browser and private window is separate, so it counts until somebody signs in to the admin there.

Events recorded before that release (tracking began on 19 December 2026) can include staff and automated visits. The analytics plan treats those weeks as "before clean counting" and never uses them as a baseline.
- Events carry a storefront route and EN or SW locale. Product URLs and categories are resolved from public SKUs. The tracker sends no URL query strings, referrer URLs, contact details, payment data, raw user agents or IP fields. An order link is a UUID, so treat the data as pseudonymous. No staff report exposes individual identifiers.
- Shop searches count rendered results, including zero. Only queries composed entirely of recognised English or Kiswahili shopping terms and pack sizes get a label. Labels are lowercased, whitespace-normalised and limited to 100 characters. Other terms are discarded before telemetry and counted under `unlabelled`. This deliberately limits discovery of novel search terms.
- Retain events for 13 months. The Lead must arrange daily execution of `public.jojo_cleanup_web_events()`. It removes expired events and old rate counters while keeping orders and the original coverage timestamp.

## Excluding a known test window

The Lead can mark a confirmed test run with `public.jojo_add_web_exclusion(p_starts_at, p_ends_at, p_reason)` as the database owner, service role or an active shop Owner. Supply exact times with an offset and a short reason without personal details. For example, a window from 11:00 to 12:00 in Tanzania includes 11:00 and ends just before noon. Use `+03:00` for both timestamps. Only the times are returned to staff. No window is added automatically.

Reports ignore each event received in that window, including placement links used by category, zone, source and device filters. A session can still count through activity outside the window. Its first retained, eligible page view determines its landing. The first tracking timestamp, raw events and 13-month retention schedule stay unchanged. Paid orders, units and buyers still count by completion time without a traffic filter. A source or device filter needs a non-excluded placement link.

## Reading a report

Use `parseOverviewRange(...).query` with the server readers in [analytics.ts](../../src/lib/admin/analytics.ts). Pass the inclusive start and exclusive end as timestamps at midnight in Africa/Dar_es_Salaam (UTC+03). For a single day, end at the next day's midnight. The overview compares the immediately preceding period of equal duration with the same filters. The database accepts exact instants and rejects empty or reversed ranges.

Every report includes `from`, `to`, `time_zone`, `refreshed_at`, `tracking_since`, `retained_from` and `exclusions`. Each exclusion has `starts_at` and `ends_at` and overlaps the selection or its equal-length comparison period. Check each period separately with `coverage()`. Display the refresh time in Tanzania time.

| Condition | Display |
| --- | --- |
| Reader returned null | Unavailable. Offer retry and preserve the selected range. |
| No first accepted event yet, or the range ends before tracking began | Not yet tracked. |
| Range predates the 13-month retention window | Historical events unavailable. |
| Range straddles tracking start or retention boundary | Partial coverage, with the applicable start date. Check the comparison period separately. |
| All otherwise observable time falls inside one or more test windows | **Not tracked**. Hide activity counts and rates, even when the aggregate contains a numeric zero. |
| Only part of the range falls inside test windows | Count the remaining time and flag partial coverage. For a week, up to three excluded hours only add a missing-time note. Longer gaps make the week partial. Overlaps count once. |
| Covered range with zero observed sessions | Zero recorded activity. This alone cannot prove collection was uninterrupted. |
| Rate or average has no denominator | Show a dash. A missing money field means the role has no access. |

Order-based metrics can exist before tracking began. Do not suppress those figures solely because there are no events. Source and device filters require a retained order link.

## Measures

| Report | Counting rule |
| --- | --- |
| Overview | Count distinct tab IDs with any event in the period. Count each session with at least one accepted `order_placed` once. Conversion is sessions with orders divided by sessions. Two orders in one session still give one conversion. Placement counts even if later cancelled. |
| Sources and devices | Count sessions by the first recorded source and device, reported separately. A non-empty `utm_source` wins as campaign. Recognised search and social hosts form their own groups, other external hosts are referral, internal or absent referrers are direct. Store only the group. First viewport width below 768 CSS pixels is mobile, 768–1023 is tablet, and 1024 or more is desktop. |
| Top pages | Rank the top 20 first retained page views by path and locale. Count a landing only if that view occurred in the selected period. Crossing midnight does not create a second landing. |
| Searches | Count search events, including repeated queries. Show total, zero-result and unlabelled counts. Rank the 20 most frequent labelled terms and 20 most frequent labelled misses separately. |
| Funnel | Count a session once at each successive step reached in order within the period. Product view → cart add → checkout start → order placed. Other events may intervene. Drop-off is the number reaching one step but missing the next. A direct cart add may convert without completing this funnel. `checkout_start` is sent once per arrival at `/checkout`, after the saved cart has loaded, and only when the cart holds at least one item for a product on the shelf. That is the checkout page's own rule for "not empty". Before slice S0a every view of `/checkout` sent it, even with an empty cart. Raw checkout counts from those days are inflated, but this funnel was barely affected because it already required an earlier cart add. |
| Products | For each SKU and category, count product views and add actions, sum units added and sum completed units purchased. Additions are gross, before removals. Rows arrive by views and can be sorted by adds or purchased units. Event categories reflect the catalogue at capture. Purchased categories use the current catalogue. |
| Customers | Count distinct normalised E.164 order phones internally. A returning purchaser has an earlier eligible completion before the range, across all filters. Other purchasers are new. Repeat purchase rate is purchasers with at least two qualifying orders **inside** the range divided by all qualifying purchasers. A new purchaser can repeat. Shared numbers and number changes affect this estimate. |

Rates are fractions from 0 to 1. Multiply by 100 for display. Event order uses server receipt time and the row ID to break ties, preserving order within each batch. Network delays can reorder separate batches.

## Sales and permissions

Eligible orders are completed and paid, using `completed_at`. Exclude cancellations, failures, unpaid orders and refunds. The current schema has no separate partial-refund ledger. If one is introduced, update the shared sales calculation before reporting refunded sales. AOV is the sum of eligible merchandise subtotals less discounts divided by the number of eligible completed orders, rounded to whole TZS. **Delivery fees are excluded.** Owner and Manager receive `aov_tzs`. Order staff receive counts and rates only.

The unfiltered sales figures include orders without analytics, including any loaded demo sales. Remove demo data before interpreting real performance. The ingestion function only links existing storefront orders and accepts each order ID once. A link is client-reported attribution, not proof of payment.

## Optional filters

- Category and zone take slugs. Source and device take the groups above. Omit unused filters. The same filters apply to both comparison periods.
- Category qualifies a session through a matching event or a linked basket containing that category. Zone requires a linked placement in that zone. With both filters, the same order must satisfy both. Keep the qualifying session's earlier events, including landing and checkout. A zone-filtered conversion rate describes buyers with a known zone and generally reaches 100%. It cannot measure demand among visitors who never ordered.
- Sales use the order's delivery zone and whole matching basket for order counts and AOV. Product breakdowns count only matching lines. Source or device filters include only orders with matching placement attribution, even if placement preceded the completion period.
