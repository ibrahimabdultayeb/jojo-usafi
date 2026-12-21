# S0a | Staff devices and automated browsers left out of website counts

**Passed. 141 of 141 checks, no page errors, nothing needed fixing.** Tested in Chromium against the local Supabase stack on 21 December 2026, after merging `setup/granular-workspace-2026-12-09` (a clean fast-forward). Production was never touched. Nothing was pushed or deployed.

## Result at a glance

| Check | Result | Evidence |
| --- | --- | --- |
| **(a)** Signing in marks the device as staff | Passed. A fresh browser had no mark. After signing in it held "Not counted", and Store Settings → This Device showed **Not Counted** with the matching hint. If the mark is removed from a signed-in browser, opening the admin puts it back. | [Signed in](a-signed-in-not-counted-en-1440.jpg) |
| **(b)** Switching to Counted saves and survives a reload | Passed. **Saved on this device.** appeared at once. After a reload the switch still showed **Counted**, the message had cleared, and later admin visits did not overwrite the choice. The switch has a real effect: that browser's shop visits were then recorded. | [Saved](b-counted-saved-en-1440.jpg) / [After reload](b-counted-after-reload-en-1440.jpg) |
| **(c)** A failed sign-in does not mark the device | Passed. After a wrong password the browser stayed unmarked, and its shop visits were still recorded. A correct sign-in afterwards in the same browser did mark it. A failed attempt also left an earlier **Counted** or **Not Counted** choice exactly as it was. | [Failed sign-in](c-failed-sign-in-unmarked-en-1440.jpg) |
| **(d)** Staff visits are not recorded; other visits are | Passed. The staff-marked browser sent **nothing** and the database holds **0 rows** for it. An ordinary shopper's visit was recorded in full. See the table below. | [results.json](results.json) |
| **(e)** The switch is readable and centred at 390, 1440 and 2560 px, in English and Swahili | Passed at all six sizes. See the layout table below. | Screenshots below |
| Automated browsers are left out | Passed. A plain automated browser sent nothing. The server dropped HeadlessChrome and Googlebot, and kept an ordinary Chrome and a real Cubot phone. | [results.json](results.json) |

## How it was tested

- **Local only.** The app was built and run with `next start` on `127.0.0.1:3187` (not watch mode), after `scripts/dev/Use-LocalSupabase.ps1` pointed the terminal at the local stack and cleared the hosted access token. The built browser code contains only the local address `127.0.0.1:54321`. The server was stopped at the end.
- **Logins.** The existing throwaway local Owner and Manager from `docs/qa/ADM-WEBSITE/seed-local-staff.mjs`. Wrong-password attempts used the Manager, so the Owner could not be rate-limited.
- **A browser that looks like a shopper's.** Playwright's Chromium normally announces itself as automated, and S0a is meant to ignore that. So for checks (a) to (e) the automation flag was switched off and the browser was given an ordinary Chrome name. That way the staff rule is tested on its own. A plain automated browser was tested separately.
- **Exact database counts.** Each test tab was given a known visit ID before browsing, or its own ID was read back afterwards. The script then counted rows for exactly that ID in `public.web_events`, reading the local database container as `postgres` (the table grants nothing to API roles). Other people's local test data could not affect the counts.
- **Rerun:** `. ./scripts/dev/Use-LocalSupabase.ps1`, then `node docs/qa/ANALYTICS-S0a/check.mjs` with the built app running on port 3187. Every claim is an assertion; the run stops at the first failure.

## What reaches the database

Each row is one browser tab's visit. "Requests" counts posts the browser itself made to `/api/events`.

| Visit | Pages visited | Requests | Rows stored |
| --- | --- | ---: | --- |
| Staff device, Not Counted | Home, Shop, a product, Contact, Checkout | **0** | **none** |
| Staff device switched to Counted | Home, Shop | sent | `page_view /`, `page_view /shop` |
| Browser after a failed sign-in | Home | sent | `page_view /` |
| Ordinary shopper | Home, Shop, product, Checkout (empty cart), product, Add To Cart, Checkout | sent | `session_start`, a page view for every page, `product_view` twice, `cart_add`, and **one** `checkout_start` |
| Plain automated browser (Playwright as shipped) | Home, Shop, a product | **0** | **none** |

The shopper's first visit to Checkout with an empty cart recorded a page view but **no** checkout start. After adding an item, the next Checkout recorded exactly one. That confirms the S0a checkout rule in a real browser.

The events route answers every caller the same way (`204`), so nobody can tell from outside what was kept. Posting the same valid batch with different browser names gave:

| Browser name sent | Rows stored |
| --- | ---: |
| HeadlessChrome (Playwright's real name) | 0 |
| Googlebot | 0 |
| Ordinary Chrome | 2 |
| A Cubot phone (the name contains "bot" but it is a real phone) | 2 |

## Layout in English and Swahili

At each size the script switched the choice, waited for the saved message, then measured the card. The same numbers held in both languages.

| Width | Each half of the switch | Height | Text off-centre | Smallest text | Lowest contrast | English | Kiswahili |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| 390 px (phone) | 157 / 157 px | 44 px | ≤ 0.5 px | 13 px | 5.42 : 1 | [Card](e-en-390.jpg) / [Page](e-en-390-page.jpg) | [Card](e-sw-390.jpg) |
| 1440 px | 177 / 177 px | 44 px | ≤ 0.5 px | 13 px | 5.42 : 1 | [Card](e-en-1440.jpg) / [Page](e-en-1440-page.jpg) | [Card](e-sw-1440.jpg) |
| 2560 px | 177 / 177 px | 44 px | ≤ 0.5 px | 13 px | 5.42 : 1 | [Card](e-en-2560.jpg) / [Page](e-en-2560-page.jpg) | [Card](e-sw-2560.jpg) |

- **Centred.** Each label, including the highlighted one drawn on the moving thumb, sits within half a pixel of the middle of its half. Both halves are always equal. The saved tick is level with its text (0.4 px).
- **Readable.** Nothing is cut off or wraps out of its box. The longest Swahili labels, **Hakihesabiwi** and **Kinahesabiwa**, fit with room to spare. Every text passes the usual 4.5 : 1 contrast minimum; the lowest is the green saved message at 5.42 : 1.
- **In line with the page.** The card's left edge and width match the Contact card exactly at every size, and no size scrolls sideways. On a phone the card has 18 px either side. On wider screens it sits in the settings column beside the "On this page" menu, and that whole block is centred in the space next to the sidebar. On wide screens the switch keeps a comfortable 360 px instead of stretching, lined up with the field label above it.

## One finding while testing: the "goodbye" send

**No change to the shop was needed, but future testers should know this.**

On the first full run, the shopper's first few pages were missing from the database; only the last page arrived. The tracker holds events for about 1.4 seconds before sending them. If a page is left sooner, it sends what is waiting as the tab closes (a "goodbye" send). Those goodbye sends were being lost.

What I found, step by step:

1. The goodbye send **was** made and **did** reach the server, with valid headers and body. The server answered `204` but never wrote it.
2. A temporary log line inside the events route showed it was rejected by the very first check: **the browser name said `HeadlessChrome`**.
3. The test had set an ordinary Chrome name **per tab**. A goodbye send is made by the browser itself after the tab is gone, so it uses the browser's real name. In a headless test browser that name is `HeadlessChrome`, which the S0a server filter drops. **The filter was doing its job.**
4. Setting the ordinary name for the **whole browser** (`--user-agent`) fixed it: a quick leave then stored the visit start, the home page and the shop page. The same pattern appeared in Google Chrome 159 and full Chromium run headless, because both call themselves HeadlessChrome.

The temporary log line was removed and the app rebuilt clean before the final run. `src/app/api/events/route.ts` is identical to the committed version.

**What it means**

- Real shoppers are unaffected. Their browsers call themselves Chrome, Safari and so on.
- **Anyone testing analytics with Playwright must set the browser name browser-wide**, as `check.mjs` now does. Otherwise quick page changes look like lost data.
- Known limit, as designed: S0a catches *obvious* automation. A headless bot that hides its automation flag and fakes its name per tab still has its timed sends counted; only its goodbye sends are caught by the server.

## Limits and housekeeping

- **Browsers.** Checked in Chromium (Playwright 1.63), plus Google Chrome 159 and full Chromium for the goodbye-send investigation. Not checked in Safari, Firefox, on a real phone, or on the deployed site.
- **Shared local database.** It is missing four recent migrations: `20261220100000`, `20261220110000`, `20261221100000` and `20261221100100`. Other workers share this database, so I did not apply them. Nothing tested here depends on them, and Store Settings loaded normally.
- **Test data left behind, local only.** The `web_events` rows from these test runs and experiments remain in the local database, a small addition to the roughly 13,900 earlier test events there. The visit IDs from the final run are in [results.json](results.json). The two throwaway logins already existed and were not changed. The test browsers' stored choices disappeared with them.
- **Checks on the merged code.** `npm test`: 1,150 passed in 122 files. `npm run i18n:check`: passed, 1,749 keys, English and Swahili in sync. `npm run typecheck`: passed. `npm run lint`: 0 errors. The 12 warnings are all in older files, none of them in this work; the new script lints clean. `npm run build` passed three times: the first build, the temporary diagnostic build, and the clean final build.
- **Server.** The local server was stopped at the end and port 3187 is free. Scratch experiment files stayed in the ignored `tmp/` folder. Nothing was pushed or deployed.
