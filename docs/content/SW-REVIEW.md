# Kiswahili review sheet for the Owner

One list of every Kiswahili string the analytics and admin reports flagged for a native speaker's review, with the wording **as it is in the app today**. Generated from `src/lib/i18n/dictionaries/sw.ts` by [`sw-review/build-sw-review.mjs`](sw-review/build-sw-review.mjs); the same rows are in [`SW-REVIEW.csv`](SW-REVIEW.csv) for a spreadsheet. Nothing in the app was changed.

## How to review

1. Work through one table at a time. Each table starts with the strings I am least sure about.
2. If the Kiswahili is right, put a ✓ in the **OK?** column.
3. If it is wrong or awkward, write the better wording in **OK?** (or tick my suggestion if you agree with it).
4. Keep anything in braces exactly as it is, e.g. `{count}`, `{date}`, `{name}`: the app fills those in.
5. Hand the sheet back. A worker applies the corrections by the **Key** in the last column and re-runs this sheet.

**Marks.** In the Your suggestion column, my proposed wording is in bold with the reason after it. ⚑ in the # column means the worker who wrote the string asked for it to be checked. Each table lists first the strings whose meaning differs from the English, then my other suggestions, then the ⚑ strings, then sentences, then short labels.

## How many

**683 strings** in 13 tables: 642 on admin screens and 41 search words. I suggest a change for **40**; another **94** were singled out by the workers. Separately, **47 customer-facing phrases** from the 23 December storefront redesign are in [their own section](#redesign-2026-12-23).

| Table | Strings | Where it comes from |
|---|---|---|
| [Overview (the first page staff see every day)](#overview) | 95 | S4, S5, S6 |
| [Progress page: weekly scorecard and verdicts](#progress) | 156 | S1, S3 |
| [Progress page: What changed](#changes) | 34 | S10 |
| [Progress page: Records and streaks](#records) | 36 | S11 |
| [Progress page: Deliveries by zone and reason](#service) | 35 | S12 |
| [Goals (Progress page and Overview)](#goals) | 45 | S9 |
| [Progress page: Order speed](#speed) | 26 | S13 |
| [Store Settings: Opening hours](#hours) | 16 | S13 |
| [Reports: Reorder list and its settings](#reorder) | 55 | S7 |
| [Reports: Regular customers](#rhythm) | 52 | S8 |
| [Website Journey](#journey) | 87 | S14, S15, S16 |
| [Activity Log](#activity) | 5 | S9, S13 |
| [Search words (never shown on screen)](#search) | 41 | S0d |

## What matters most

- **The Overview (95 strings)** is the first page every staff member opens, and the morning briefing is read every day. Start there.
- **The Progress verdicts** (*Imeimarika · Kama kawaida · Imedorora · Bado ni mapema kusema*) appear on every Progress row and on the Overview card.
- **Customers never see the admin tables.** The storefront's Kiswahili was reviewed separately (CONTENT-08); its new phrases of 23 December are the one customer-facing section below. Search words decide only which searches the analytics keep.
- The Activity Log, Store Settings and Reports are read less often; they can wait for a second sitting.

<a id="redesign-2026-12-23"></a>

## NEW 23 December: storefront redesign phrases (customer-facing) (47)

> **Clearly separate from the admin tables.** These are the phrases a shopper will read in the approved mobile redesign. **app** rows are in the app now: Track Order and Contact, the merged Shop paging and product cards, the product page and the Home video controls (keys marked `showroom-copy.ts` live in `src/components/home/showroom-copy.ts`), and the strings changed on 23 December by the agreed fixes (Previous/Next agreeing with *ukurasa*, *msafirishaji* for the rider, *Kifungashio* for Pack Type). **mockup** rows are new wording in the approved mockup (`docs/design/mobile-redesign/src/strings.js`) that is not in the app yet. A phrase appears once: where the app now has a mockup phrase, only the app key is listed. Each was checked against the glossary in `docs/qa/CONTENT-08/kiswahili-review.md` and the app's existing wording. **Applied** means the decision is already in the app (or, for a mockup row, is the wording to use when it is built) — it still needs your ✓. Please mark **OK?** as above.

For a native speaker who is not technical, the same shopper phrases (without the 5 admin rows) are in a short sheet with pictures: [SW-REVIEW-SHOPPER.md](SW-REVIEW-SHOPPER.md), or the printable [SW-REVIEW-SHOPPER.html](SW-REVIEW-SHOPPER.html) that opens on a phone.

**Track Order and Contact**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R1 | Track Order → timeline, read out after a finished stage | Done | Imekamilika | Glossary-neutral; *hatua imekamilika* agrees with the N-class *hatua*. |  |  |  | `track.stageDone` |
| R2 | Track Order → timeline, read out after the current stage | Current Stage | Hatua Ya Sasa | *Hatua* as in the existing "Maana Ya Kila Hatua". |  |  |  | `track.stageNow` |
| R3 | Track Order → timeline, read out after a stage not reached | Not Yet | Bado | Short on purpose ("not yet"). |  |  |  | `track.stageNext` |
| R4 | Track Order → result of a cancelled order | This order was cancelled, so it will not be delivered. | Agizo hili limeghairiwa, kwa hiyo halitafikishwa. | *Limeghairiwa* as the existing status `orderStatus.cancelled`; *kufikisha* is the glossary verb for "deliver to". |  |  |  | `track.cancelledNote` |
| R5 | Track Order and Contact → Report a problem, under Order Number | Enter your order number. | Weka namba ya agizo lako. | *Weka* as in "Weka kikapuni"; *agizo* (glossary). |  |  |  | `issue.orderRequired` |
| R6 | Track Order and Contact → Report a problem, under Phone Number | Enter the phone number you ordered with. | Weka namba ya simu uliyotumia kuagiza. | Same words as the existing `track.subtitle` ("…namba ya simu uliyotumia kuagiza"). |  |  |  | `issue.phoneRequired` |
| R7 | Contact → Report a problem, under What Went Wrong? | Choose what went wrong. | Chagua tatizo lililotokea. | *Tatizo … lililotokea* agrees with the LI class of *tatizo*. |  |  |  | `issue.kindRequired` |
| R8 | Contact → Report a problem, under Details | Describe the problem in a few words. | Eleza tatizo kwa maneno machache. | Plain; *maelezo* is kept for the field itself, so the message says *eleza*. |  |  |  | `issue.messageRequired` |

**Shop paging and product cards (merged today)**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R9 | Shop → "1–12 of 48" above the cards | of | kati ya | Glossary-neutral. *kati ya* is the app's established "of". |  |  |  | `shop.paging.of` |
| R10 | Shop → a page number, read out | Page | Ukurasa | OK. |  |  |  | `shop.paging.page` |
| R11 | Shop → per-page picker label | Products Per Page | Bidhaa Kwa Ukurasa | OK. |  |  |  | `shop.paging.perPage` |
| R12 | Shop → per-page picker value | {n} per page | {n} kwa ukurasa | OK. |  |  |  | `shop.paging.pageSize` |
| R13 | Shop → products-per-row icons, read out | Products Per Row | Bidhaa Kwa Mstari | *Mstari* (row/line) as the admin's "Mstari". OK. |  |  |  | `shop.paging.perRow` |
| R14 | Shop → products-per-row choice, read out | {n} per row | {n} kwa mstari | OK. |  |  |  | `shop.paging.rowSize` |
| R15 | Shop → the mockup's bottom pager button; not shown yet (the built pager has arrows, read out as `shop.paging.previousPage`) | Previous | Uliotangulia | Agrees with *ukurasa* (U class), as the screen-reader label "Ukurasa uliotangulia". | Changed 23 Dec from *Iliyotangulia* (N-class form). Same change in the admin pagers below. |  |  | `shop.paging.prev` |
| R16 | Shop → the mockup's bottom pager button; not shown yet (the built pager has arrows, read out as `shop.paging.nextPage`) | Next | Unaofuata | Agrees with *ukurasa*, as "Ukurasa unaofuata". | Changed 23 Dec from *Inayofuata*. |  |  | `shop.paging.next` |
| R17 | Shop → pager arrow, read out | Previous page | Ukurasa uliotangulia | U-class agreement correct. OK. |  |  |  | `shop.paging.previousPage` |
| R18 | Shop → pager arrow, read out | Next page | Ukurasa unaofuata | U-class agreement correct. OK. |  |  |  | `shop.paging.nextPage` |
| R19 | Shop → top pager, read out | Pages, top | Kurasa, juu | Same as the admin's `adminToolbar.pagesTop`. OK. |  |  |  | `shop.paging.top` |
| R20 | Shop → bottom pager, read out | Pages, bottom | Kurasa, chini | Same as the admin's `adminToolbar.pagesBottom`. OK. |  |  |  | `shop.paging.bottom` |
| R21 | Shop → the results region, read out | Results | Matokeo | *Matokeo* as the admin. OK. |  |  |  | `shop.paging.results` |
| R22 | Shop → the mockup's More Products button; not shown yet (the built shop pages with numbers) | More Products | Bidhaa Zaidi | *Bidhaa* (glossary). OK. |  |  |  | `shop.paging.more` |
| R23 | Shop → while a page loads | Loading products… | Inapakia bidhaa… | *Inapakia…* is the glossary's "Loading". OK. |  |  |  | `shop.paging.loading` |
| R24 | Shop, shelf and cards → the mockup's short Add; not shown yet (the built cards have a + button, read out as `product.addAria`) | Add | Weka | Short form of the glossary's *Weka kikapuni* (never *Ongeza*). OK; the full "Weka kikapuni" is still the button's accessible name. |  |  |  | `product.addShort` |
| R25 | Product card → when a size has no photo | No photo | Hakuna picha | OK. |  |  |  | `product.noPhoto` |
| R26 | Compact Shop card (4 per row on tablets or 5 on laptops) → low-stock note in the photo's top-left corner, beside the bottle | {count} left | {count} tu | Must say "only N left", as the full `product.onlyLeft` (*Zimebaki {count} tu*); the old *Zipo {count}* only said N exist. Measured on the redesigned small card for counts 1–19 at 360, 375, 390 and 430px (docs/qa/SW-LOWSTOCK-TAG): *Zimebaki {count}* breaks onto two lines in the corner at every width (on the previous card it ran under the + button), so it was not used. *{count} tu* stays on one line everywhere, at most 29px wide (the sold-out *Imeisha* in the same corner is 43px), 18px or more clear of the bottle. | Changed 23 Dec from *Zipo {count}* to the shortest natural form: *tu* = "only", the same word as `product.onlyLeft`, and no verb prefix to get wrong for 1 (*Zimebaki 1* should be *Imebaki 1*). *Ni {count} tu* also fits (41px) if you prefer it. |  |  | `product.leftShort` |

**Product page and Home video (merged later today)**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R27 | Product page → photo position, read out | Photo {n} Of {total} | Picha {n} Kati Ya {total} | Glossary-neutral. *kati ya* is the app's established "of". |  |  |  | `product.photoOf` |
| R28 | Product page → Description fold when the shop has none | The shop has not added a description for this product yet. This space shows it when it does. | Duka bado halijaweka maelezo ya bidhaa hii. Yataonekana hapa yakiwekwa. | *Maelezo* = the product description, as the live `product.description`. OK. |  |  |  | `product.noDescription` |
| R29 | Home → Surfex video, the play button (read out with the video's name) | Play | Cheza | *Cheza* is the usual media verb; the mockup's "Cheza Video" is shortened because the video's name follows. *Tazama* is the alternative (the showroom says "Tazama kwenye video…"). |  |  |  | `showroom-copy.ts videoPlay` |
| R30 | Home → Surfex video, the same button while it plays (read out) | Pause | Sitisha | *Sitisha* is the usual "pause". OK. |  |  |  | `showroom-copy.ts videoPause` |
| R31 | Home → Surfex video, the sound button while it plays (read out; a tooltip on laptops) | Mute | Zima sauti | OK. |  |  |  | `showroom-copy.ts videoMute` |
| R32 | Home → Surfex video, the sound button while it plays (read out; a tooltip on laptops) | Turn on sound | Washa sauti | Pairs with *Zima sauti*. OK. |  |  |  | `showroom-copy.ts videoUnmute` |
| R33 | Home → Surfex video, written on the sound button when the clip has no sound | No audio | Bila sauti | OK. |  |  |  | `showroom-copy.ts videoSilent` |
| R34 | Home → Surfex video, if it cannot play | Playback failed. Press Play to retry. | Video haikucheza. Jaribu tena. | Shorter than the English: "Press Play to retry" becomes *Jaribu tena*, with the play button beside it. Please confirm. |  |  |  | `showroom-copy.ts videoError` |

**Changed today by the agreed fixes**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R35 | Admin → every list pager | Previous | Uliotangulia | Agrees with *ukurasa*. | Changed 23 Dec from *Iliyotangulia*: one pair for shop and admin. |  |  | `adminToolbar.prev` |
| R36 | Admin → every list pager | Next | Unaofuata | Agrees with *ukurasa*. | Changed 23 Dec from *Inayofuata*. |  |  | `adminToolbar.next` |
| R37 | Admin → Regular customers pager | Previous | Uliotangulia | Agrees with *ukurasa* ("Ukurasa wa {n} kati ya {total}" beside it). | Changed 23 Dec from *Iliyotangulia*. |  |  | `adminRhythm.previous` |
| R38 | Admin → Regular customers pager | Next | Unaofuata | Agrees with *ukurasa*. | Changed 23 Dec from *Inayofuata*. |  |  | `adminRhythm.next` |
| R39 | Checkout → Payment, cash on delivery | Pay the rider in cash when your order arrives. | Mlipe msafirishaji fedha taslimu agizo lako linapowasili. | Glossary: Rider = *msafirishaji* (the English says "rider"). | Changed 23 Dec from "Mlipe dereva…". |  |  | `checkout.paymentCashNote` |
| R40 | Admin → order, before handing over | Check the packed items and delivery address, then hand the order to the rider. | Kagua bidhaa zilizofungwa na anwani ya usafirishaji, kisha mkabidhi msafirishaji agizo. | Rider = *msafirishaji*; the admin's own term list (top of the admin strings in sw.ts) now says so too. | Changed 23 Dec from "…mkabidhi dereva agizo". |  |  | `admin.order.hintHandOver` |
| R41 | Admin → Activity Log, the changed field; and the product page's details list (mockup "Pack Type") when it is built | Pack type | Kifungashio | One word for Pack Type in shop and admin; *aina* already means Category, and the product page's details list shows Category as *Aina*. | Changed 23 Dec from "Aina ya pakiti". The product page must use the same word; the mockup file still says "Aina Ya Kifungashio". |  |  | `admin.activity.fields.pack_type` |

**Mockup phrase already in the app**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R42 | Order Received → thank-you line with the phone number | Thank you, {name}. We will call {phone} to confirm. | Asante, {name}. Tutakupigia simu kwenye namba {phone} ili kuthibitisha agizo lako. | In the app since 22 Dec (the mockup's shorter "thanks" is not used). Keep `{name}` and `{phone}` exactly. OK. |  |  |  | `confirmation.subtitle` |

**Mockup phrases not in the app yet**

| # | Where it appears | English | Kiswahili now | Glossary check | Applied | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|---|---|
| R43 | Shop → the Filter button beside the categories | Filter | Chuja | Glossary noun is *kichujio / vichujio*; as a button (a verb) *Chuja* matches the live "Chuja Na Panga". OK. |  |  |  | `mockup filter` |
| R44 | Filter & Sort → under the first 8 brands | Show All Brands | Onyesha Chapa Zote | *Chapa* = brand, as the live `shop.brand`. OK. |  |  |  | `mockup allBrands` |
| R45 | Product page → hint on the large photo | Pinch to zoom | Tumia vidole viwili kukuza | No glossary entry; the live "Kuza Picha" uses the same verb *kukuza*. Please confirm it reads naturally. |  |  |  | `mockup pinch` |
| R46 | Checkout step 1 → under Full Name | Enter your name so the rider knows who to ask for. | Weka jina lako ili msafirishaji ajue amuulize nani. | Glossary: Rider = *msafirishaji*. | Decided 23 Dec: use this wording when built. The mockup file still says *dereva*. |  |  | `mockup nameNeeded` |
| R47 | Home and menu → Kitchen category tile | Dishwashing liquids and degreasers. | Sabuni za kuosha vyombo na za kuondoa mafuta. | *Jikoni* (live category label); *kuondoa mafuta* = degreasers. OK. |  |  |  | `mockup blurbs.kitchen` |

Left out as duplicates (the app key above is the one to review): mockup `add` → product.addShort; mockup `rangeOf` → shop.paging.of; mockup `perPage` → shop.paging.perPage; mockup `nPerPage` → shop.paging.pageSize; mockup `perRow` → shop.paging.perRow; mockup `nPerRow` → shop.paging.rowSize; mockup `pages` → shop.paging.top / bottom; mockup `page` → shop.paging.page; mockup `prevPage` → shop.paging.prev; mockup `nextPage` → shop.paging.next; mockup `prevPageAria` → shop.paging.previousPage; mockup `nextPageAria` → shop.paging.nextPage; mockup `thanks` → confirmation.subtitle; mockup `packType` → admin.activity.fields.pack_type (same phrase: Kifungashio on the product page too); mockup `resultsFor` → shop.resultsFor (older, reviewed in CONTENT-08); mockup `sample` → mockup-only tag, never shown in the app; mockup `sampleData` → mockup-only tag, never shown in the app; mockup `photoOf` → product.photoOf (in the app since the product page merge); mockup `noDescription` → product.noDescription (in the app since the product page merge); mockup `playVideo` → Home videoPlay (the built button says Cheza, read out with the video's name).

## Decisions that affect many strings

Settle these first. Each answer is then applied to every key listed, so the screens agree with each other.

1. **Visits.** The Overview, alerts and some notes say *ziara*; Progress and Website Journey say *vipindi vya kutembelea*. Pick one for the measure "Visits". Strings with *ziara*: `adminProgress.reasons.beforeClean`, `adminProgress.reasons.partialExcluded`, `adminProgress.notes.testWindow`, `adminProgress.changes.noSplit`, `adminProgress.changes.noSplitVisits`, `adminOverview.alerts.conversion`, `adminOverview.weekly.visits`, `adminOverview.weekly.smallVisits`, `adminOverview.weekly.smallBase`, `adminOverview.weekly.smallEvents`.
2. **Checkout.** The website's page is *Kamilisha Agizo*, but in the admin "kukamilisha agizo" already means finishing a delivered order, and customers pay on delivery, so *malipo* (payment) misleads. Website Journey calls the last step *Kutuma agizo*. Strings that say *malipo* for checkout: `journey.exitPages./checkout`, `journey.abandoned`, `journey.reachedCheckout`, `journey.noAbandoned`, `adminProgress.metrics.checkoutCompletion`, `adminProgress.samples.checkouts.none`, `adminProgress.samples.checkouts.one`, `adminProgress.samples.checkouts.many`.
3. **Median.** Written three ways: *muda wa kati*, *kiwango cha kati*, *wastani wa kati* (*wastani* means average). Strings: `adminSpeed.median`, `adminSpeed.what`, `adminSpeed.rules`, `adminSpeed.comparison`, `adminRhythm.method`, `adminProgress.page.intro`, `adminProgress.records.kinds.ordersTypical.help`, `adminProgress.records.kinds.visitsTypical.help`, `adminProgress.service.trip`.
4. **Too early to tell.** Progress says *Bado ni mapema kusema*; Goals and Regular customers say *…kujua*: `adminGoals.early`, `adminRhythm.unknown`, `adminRhythm.lanesHow`.
5. **No "sababu" on Progress.** Because *kwa sababu* means "because", Progress never uses *sababu*; delivery failure reasons are *aina ya tatizo* ("type of problem"). Please confirm this reads naturally (Deliveries by zone and reason table).

## The 10 strings that most need a native speaker

| | Row | Key | Kiswahili now | Why it matters |
|---|---|---|---|---|
| 1 | 1 | `adminOverview.weekly.smallOrders` | Angalau wiki moja iwe na maagizo {needed} yaliyokamilika. | Says the opposite of the English. Read every week on the Overview. |
| 2 | 12 | `adminOverview.briefing.aboveDay` | , zaidi ya {base} ya kawaida siku ya {weekday} | Stands for the eight comparison endings of the daily briefing; read aloud every morning. Check "zaidi ya 20 ya kawaida siku ya Jumatatu". |
| 3 | 8 | `adminOverview.briefing.agedMany` | Kati ya maagizo {count} yanayosubiri kuthibitishwa, la kwanza limesubiri {age}. | "La kwanza" for the oldest waiting order; read daily. |
| 4 | 200 | `adminProgress.verdicts.worse` | Imedorora | With Better, Same and Too early, the verdict words seen on every Progress row and on the Overview. Is "Imedorora" too strong? |
| 5 | 402 | `adminSpeed.clock` | Muda wa kuthibitisha unahusu maagizo yaliyowekwa duka likiwa wazi. Maagizo mengine yana hadi mwisho wa saa ya kwanza ya kazi baada ya kuwekwa. Tunayahesabu muda huo ukiisha. | The worker's own open question: the first hour after the shop reopens. |
| 6 | 286 | `adminProgress.records.kinds.stock.name` | Siku bila bidhaa bora kuisha | "Bidhaa bora" says best quality, not best sellers. |
| 7 | 100 | `adminProgress.metrics.checkoutCompletion` | Waliokamilisha malipo | Checkout written as "malipo" (payment) though customers pay on delivery; affects several Website Journey lines. |
| 8 | 325 | `adminProgress.service.byReason` | Kwa aina ya tatizo | "Aina ya tatizo" chosen instead of the glossary's "sababu" (which also means "because"). |
| 9 | 360 | `adminGoals.daily` | Siku {d} zimebaki, zinahitajika {n} zaidi kila siku | Noun-class agreement for an amount that can be orders or minutes. |
| 10 | 105 | `adminProgress.states.beforeClean` | Kabla ya hesabu safi | "Kabla ya hesabu safi": a new term with no glossary entry, on every early week. |

## Where these strings came from

- The "Kiswahili for native review" sections of the analytics slice reports S1, S3–S16 and S0d in `docs/qa/`, and the matching *PENDING NATIVE REVIEW* markers in `sw.ts`.
- Every value is today's text. Some report tables are out of date (S6's stock sentences, for example, now say *Kwa mauzo ya {pace} kwa siku…*); the sheet uses the app's current wording, and strings that no longer exist are left out.
- The admin redesign, lists, alignment and font reports (ADMIN-UI-*, ADMIN-LISTS-ALIGN, ADMIN-FONT-JAKARTA, ADMIN-COMBINED-POLISH and others) were checked: none of them flags Kiswahili for review, so none of their strings is here.

<a id="overview"></a>

## Overview (the first page staff see every day) (95)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 1 | Overview → This week card | One week needs at least {needed} completed orders. | Angalau wiki moja iwe na maagizo {needed} yaliyokamilika. | **Wiki moja inahitaji angalau maagizo {needed} yaliyokamilika.** — Now says "at least one week must have"; the English means each week needs that many. |  | `adminOverview.weekly.smallOrders` |
| 2 | Overview → This week card | One week needs at least {needed} visits. | Angalau wiki moja iwe na ziara {needed}. | **Wiki moja inahitaji angalau ziara {needed}.** — Same meaning slip as the line above. |  | `adminOverview.weekly.smallVisits` |
| 3 | Overview → Alerts card | View funnel | Angalia hatua | **Angalia hatua za ununuzi** — "Hatua" alone is just "steps"; the Website Journey panel is "Hatua za ununuzi". |  | `adminOverview.alerts.funnel` |
| 4 | Overview → This week card | Visits | Ziara | **Vipindi vya kutembelea** — The card links to Progress, which names this measure "Vipindi vya kutembelea" (see the Visits decision at the top). |  | `adminOverview.weekly.visits` |
| 5 ⚑ | Overview → Today in brief (top of the page) | 1 order is waiting for confirmation. | Agizo 1 linasubiri kuthibitishwa. |  |  | `adminOverview.briefing.waitingOne` |
| 6 ⚑ | Overview → Today in brief (top of the page) | {count} orders are waiting for confirmation. | Maagizo {count} yanasubiri kuthibitishwa. |  |  | `adminOverview.briefing.waitingMany` |
| 7 ⚑ | Overview → Today in brief (top of the page) | 1 order has waited {age} for confirmation. | Agizo 1 limesubiri kuthibitishwa kwa {age}. |  |  | `adminOverview.briefing.agedOne` |
| 8 ⚑ | Overview → Today in brief (top of the page) | The oldest of {count} orders awaiting confirmation has waited {age}. | Kati ya maagizo {count} yanayosubiri kuthibitishwa, la kwanza limesubiri {age}. |  |  | `adminOverview.briefing.agedMany` |
| 9 ⚑ | Overview → Today in brief (top of the page) | {period}, no orders were completed{comparison}. | {period} hakuna agizo lililokamilika{comparison}. |  |  | `adminOverview.briefing.none` |
| 10 ⚑ | Overview → Today in brief (top of the page) | {period}, 1 order was completed{comparison}. | {period} agizo 1 lilikamilika{comparison}. |  |  | `adminOverview.briefing.one` |
| 11 ⚑ | Overview → Today in brief (top of the page) | {period}, {count} orders were completed{comparison}. | {period} maagizo {count} yalikamilika{comparison}. |  |  | `adminOverview.briefing.many` |
| 12 ⚑ | Overview → Today in brief (top of the page) | , more than the usual {base} for a {weekday} | , zaidi ya {base} ya kawaida siku ya {weekday} |  |  | `adminOverview.briefing.aboveDay` |
| 13 ⚑ | Overview → Today in brief (top of the page) | , fewer than the usual {base} for a {weekday} | , chini ya {base} ya kawaida siku ya {weekday} |  |  | `adminOverview.briefing.belowDay` |
| 14 ⚑ | Overview → Today in brief (top of the page) | , more than the {base} a week earlier | , zaidi ya {base} ya siku kama hiyo wiki iliyotangulia |  |  | `adminOverview.briefing.aboveSameDay` |
| 15 ⚑ | Overview → Today in brief (top of the page) | , fewer than the {base} a week earlier | , chini ya {base} ya siku kama hiyo wiki iliyotangulia |  |  | `adminOverview.briefing.belowSameDay` |
| 16 ⚑ | Overview → Today in brief (top of the page) | {name} sells {pace} per day and may run out today{reorder}. | Kwa mauzo ya {pace} kwa siku, {name} inaweza kuisha leo{reorder}. |  |  | `adminOverview.briefing.today` |
| 17 ⚑ | Overview → Today in brief (top of the page) | {name} sells {pace} per day and may run out on {date}{reorder}. | Kwa mauzo ya {pace} kwa siku, {name} inaweza kuisha tarehe {date}{reorder}. |  |  | `adminOverview.briefing.soon` |
| 18 | Overview → Alerts card | All current alerts are dismissed for today. | Tahadhari zote za sasa zimefichwa kwa leo. |  |  | `adminOverview.alerts.hidden` |
| 19 | Overview → Alerts card | Show all ({count}) | Onyesha zote ({count}) |  |  | `adminOverview.alerts.more` |
| 20 | Overview → Alerts card | {name} is out of stock but had {count} views in the past 7 days. | {name} imeisha lakini imetazamwa mara {count} katika siku 7 zilizopita. |  |  | `adminOverview.alerts.out` |
| 21 | Overview → Alerts card | Check the remaining stock of {name}. | Kagua akiba iliyobaki ya {name}. |  |  | `adminOverview.alerts.checkStock` |
| 22 | Overview → Alerts card | 1 order has waited over an hour for confirmation during opening hours. | Agizo 1 limesubiri kuthibitishwa kwa zaidi ya saa moja wakati duka likiwa wazi. |  |  | `adminOverview.alerts.waitingOne` |
| 23 | Overview → Alerts card | {count} orders have waited over an hour for confirmation during opening hours. | Maagizo {count} yamesubiri kuthibitishwa kwa zaidi ya saa moja wakati duka likiwa wazi. |  |  | `adminOverview.alerts.waiting` |
| 24 | Overview → Alerts card | In the last 7 full days, {rate} of visits led to an order, well below the usual {typical}. | Katika siku 7 kamili zilizopita, {rate} ya ziara zilileta agizo, chini sana ya kiwango cha kawaida cha {typical}. |  |  | `adminOverview.alerts.conversion` |
| 25 | Overview → Alerts card | {count} delivery attempts failed in {zone} in the past 7 days. | Majaribio {count} ya kufikisha maagizo katika eneo la {zone} hayakufanikiwa katika siku 7 zilizopita. |  |  | `adminOverview.alerts.zone` |
| 26 | Overview → Alerts card | An issue with order {order} has been open for over 24 hours. | Tatizo la agizo {order} halijatatuliwa kwa zaidi ya saa 24. |  |  | `adminOverview.alerts.issue` |
| 27 | Overview → Alerts card | “{term}” returned no results {count} times in the past 7 days. | Utafutaji wa “{term}” haukuleta matokeo mara {count} katika siku 7 zilizopita. |  |  | `adminOverview.alerts.search` |
| 28 | Overview → Alerts card | Tracking missed {missing} of {total} online orders last week. | Mfumo wa ufuatiliaji haukurekodi maagizo {missing} kati ya {total} ya mtandaoni wiki iliyopita. |  |  | `adminOverview.alerts.missing` |
| 29 | Overview → Alerts card | There may be a gap in website tracking on {date}. | Huenda taarifa za ufuatiliaji wa tovuti za tarehe {date} hazijakamilika. |  |  | `adminOverview.alerts.gap` |
| 30 | Overview → Today in brief (top of the page) | Show {count} more | Onyesha mengine {count} |  |  | `adminOverview.briefing.more` |
| 31 | Overview → Today in brief (top of the page) | All quiet — no orders waiting and no stock warnings. | Hali ni shwari — hakuna maagizo yanayosubiri wala tahadhari za bidhaa kuisha. |  |  | `adminOverview.briefing.quiet` |
| 32 | Overview → Today in brief (top of the page) | {count} minutes | dakika {count} |  |  | `adminOverview.briefing.minutes` |
| 33 | Overview → Today in brief (top of the page) | {count} hours | saa {count} |  |  | `adminOverview.briefing.hours` |
| 34 | Overview → Today in brief (top of the page) | {count} days | siku {count} |  |  | `adminOverview.briefing.days` |
| 35 | Overview → Today in brief (top of the page) | , more than the usual {base} per week | , zaidi ya {base} ya kawaida kwa wiki |  |  | `adminOverview.briefing.aboveWeek` |
| 36 | Overview → Today in brief (top of the page) | , fewer than the usual {base} per week | , chini ya {base} ya kawaida kwa wiki |  |  | `adminOverview.briefing.belowWeek` |
| 37 | Overview → Today in brief (top of the page) | , more than the {base} the week before | , zaidi ya {base} ya wiki iliyotangulia |  |  | `adminOverview.briefing.abovePrevious` |
| 38 | Overview → Today in brief (top of the page) | , fewer than the {base} the week before | , chini ya {base} ya wiki iliyotangulia |  |  | `adminOverview.briefing.belowPrevious` |
| 39 | Overview → Today in brief (top of the page) | , more than the {base} in the previous 4 weeks | , zaidi ya {base} ya wiki 4 zilizotangulia |  |  | `adminOverview.briefing.aboveFour` |
| 40 | Overview → Today in brief (top of the page) | , fewer than the {base} in the previous 4 weeks | , chini ya {base} ya wiki 4 zilizotangulia |  |  | `adminOverview.briefing.belowFour` |
| 41 | Overview → Today in brief (top of the page) | {name} is out of stock{reorder}. | {name} imeisha{reorder}. |  |  | `adminOverview.briefing.out` |
| 42 | Overview → Today in brief (top of the page) | — reorder by {date} | — agiza tena kufikia {date} |  |  | `adminOverview.briefing.orderBy` |
| 43 | Overview → Today in brief (top of the page) | 1 failed delivery needs attention. | Agizo 1 halikufikishwa na linahitaji kufuatiliwa. |  |  | `adminOverview.briefing.failedOne` |
| 44 | Overview → Today in brief (top of the page) | {count} failed deliveries need attention. | Maagizo {count} hayakufikishwa na yanahitaji kufuatiliwa. |  |  | `adminOverview.briefing.failedMany` |
| 45 | Overview → Today in brief (top of the page) | 1 delivery is in today’s queue. | Agizo 1 lipo kwenye foleni ya usafirishaji ya leo. |  |  | `adminOverview.briefing.deliveryOne` |
| 46 | Overview → Today in brief (top of the page) | {count} deliveries are in today’s queue. | Maagizo {count} yapo kwenye foleni ya usafirishaji ya leo. |  |  | `adminOverview.briefing.deliveryMany` |
| 47 | Overview → Today in brief (top of the page) | 1 delivery is in today’s queue with {amount} to collect. | Agizo 1 lipo kwenye foleni ya leo na kiasi cha kukusanya ni {amount}. |  |  | `adminOverview.briefing.dueOne` |
| 48 | Overview → Today in brief (top of the page) | {count} deliveries are in today’s queue with {amount} to collect. | Maagizo {count} yapo kwenye foleni ya leo na kiasi cha kukusanya ni {amount}. |  |  | `adminOverview.briefing.dueMany` |
| 49 | Overview → Today in brief (top of the page) | Collect {amount} on orders out for delivery. | Kusanya {amount} kwa maagizo yaliyo njiani. |  |  | `adminOverview.briefing.cash` |
| 50 | Overview → This week card | Typical across {count} weeks was {typical}. | Kiwango cha kawaida kwa wiki {count} ni {typical}. |  |  | `adminOverview.weekly.typical` |
| 51 | Overview → This week card | The week before was {previous}. | Kiwango cha wiki ya kabla yake kilikuwa {previous}. |  |  | `adminOverview.weekly.previous` |
| 52 | Overview → This week card | The last four weeks reached {value} against {previous} in the four before. | Wiki nne zilizopita zilifikia {value} dhidi ya {previous} katika wiki nne za awali. |  |  | `adminOverview.weekly.fourWeeks` |
| 53 | Overview → This week card | Clean website counts begin on {date}. | Hesabu safi za tovuti zinaanza tarehe {date}. |  |  | `adminOverview.weekly.untrackedFrom` |
| 54 | Overview → This week card | Trading starts on {date}. | Biashara inaanza tarehe {date}. |  |  | `adminOverview.weekly.notTrading` |
| 55 | Overview → This week card | Each week needs at least {needed} visits. | Kila wiki inahitaji angalau ziara {needed}. |  |  | `adminOverview.weekly.smallBase` |
| 56 | Overview → This week card | More visits are needed to judge conversion. | Ziara zaidi zinahitajika kutathmini asilimia hii. |  |  | `adminOverview.weekly.smallEvents` |
| 57 | Overview → Alerts card | Alerts | Tahadhari |  |  | `adminOverview.alerts.title` |
| 58 | Overview → Alerts card | Urgent | Haraka |  |  | `adminOverview.alerts.urgent` |
| 59 | Overview → Alerts card | Watch | Angalia |  |  | `adminOverview.alerts.warning` |
| 60 | Overview → Alerts card | Dismiss for today | Ficha kwa leo |  |  | `adminOverview.alerts.dismiss` |
| 61 | Overview → Alerts card | Dismiss all for today | Ficha zote kwa leo |  |  | `adminOverview.alerts.dismissAll` |
| 62 | Overview → Alerts card | Show dismissed | Onyesha zilizofichwa |  |  | `adminOverview.alerts.restore` |
| 63 | Overview → Alerts card | No alerts right now. | Hakuna tahadhari kwa sasa. |  |  | `adminOverview.alerts.quiet` |
| 64 | Overview → Alerts card | Show fewer | Onyesha chache |  |  | `adminOverview.alerts.less` |
| 65 | Overview → Alerts card | Receive stock | Pokea akiba |  |  | `adminOverview.alerts.receive` |
| 66 | Overview → Alerts card | View product | Angalia bidhaa |  |  | `adminOverview.alerts.product` |
| 67 | Overview → Alerts card | Tell a manager | Mjulishe meneja |  |  | `adminOverview.alerts.notify` |
| 68 | Overview → Alerts card | View orders | Angalia maagizo |  |  | `adminOverview.alerts.orders` |
| 69 | Overview → Alerts card | View issues | Angalia matatizo |  |  | `adminOverview.alerts.issues` |
| 70 | Overview → Alerts card | View searches | Angalia utafutaji |  |  | `adminOverview.alerts.searches` |
| 71 | Overview → Alerts card | Check tracking | Kagua ufuatiliaji |  |  | `adminOverview.alerts.coverage` |
| 72 | Overview → Today in brief (top of the page) | Today in brief | Leo kwa ufupi |  |  | `adminOverview.briefing.title` |
| 73 | Overview → Today in brief (top of the page) | Show 1 more | Onyesha lingine 1 |  |  | `adminOverview.briefing.moreOne` |
| 74 | Overview → Today in brief (top of the page) | Show fewer | Onyesha machache |  |  | `adminOverview.briefing.less` |
| 75 | Overview → Today in brief (top of the page) | 1 minute | dakika 1 |  |  | `adminOverview.briefing.minute` |
| 76 | Overview → Today in brief (top of the page) | 1 hour | saa 1 |  |  | `adminOverview.briefing.hour` |
| 77 | Overview → Today in brief (top of the page) | 1 day | siku 1 |  |  | `adminOverview.briefing.day` |
| 78 | Overview → Today in brief (top of the page) | Yesterday | Jana |  |  | `adminOverview.briefing.yesterday` |
| 79 | Overview → Today in brief (top of the page) | Last week | Wiki iliyopita |  |  | `adminOverview.briefing.lastWeek` |
| 80 | Overview → Today in brief (top of the page) | Over the last 4 full weeks | Katika wiki 4 kamili zilizopita |  |  | `adminOverview.briefing.fourWeeks` |
| 81 | Overview → Today in brief (top of the page) | , but it’s too early to compare | , lakini bado ni mapema kulinganisha |  |  | `adminOverview.briefing.early` |
| 82 | Overview → Today in brief (top of the page) | — reorder now | — agiza tena sasa |  |  | `adminOverview.briefing.orderNow` |
| 83 | Overview → Today in brief (top of the page) | — reorder today | — agiza tena leo |  |  | `adminOverview.briefing.orderToday` |
| 84 | Overview → This week card | See progress | Tazama maendeleo |  |  | `adminOverview.weekly.seeProgress` |
| 85 | Overview → This week card | This week | Wiki hii |  |  | `adminOverview.weekly.thisWeek` |
| 86 | Overview → This week card | Last week | Wiki iliyopita |  |  | `adminOverview.weekly.lastWeek` |
| 87 | Overview → This week card | Conversion | Asilimia ya walioagiza |  |  | `adminOverview.weekly.conversion` |
| 88 | Overview → This week card | Holiday week | Wiki ya sikukuu |  |  | `adminOverview.weekly.holiday` |
| 89 | Overview → This week card | Too early | Bado ni mapema |  |  | `adminOverview.weekly.early` |
| 90 | Overview → This week card | Demo orders excluded | Maagizo ya majaribio hayajajumuishwa |  |  | `adminOverview.weekly.demo` |
| 91 | Overview → This week card | This week is still in progress. | Wiki hii bado haijaisha. |  |  | `adminOverview.weekly.inProgress` |
| 92 | Overview → This week card | Clean website counts have not started yet. | Hesabu safi za tovuti bado hazijaanza. |  |  | `adminOverview.weekly.clean` |
| 93 | Overview → This week card | Waiting for the first trading day. | Tunasubiri siku ya kwanza ya biashara. |  |  | `adminOverview.weekly.notTradingYet` |
| 94 | Overview → This week card | Website tracking has not started yet. | Ufuatiliaji wa tovuti bado haujaanza. |  |  | `adminOverview.weekly.noTracking` |
| 95 | Overview → This week card | Weekly progress is unavailable. | Maendeleo ya wiki hayapatikani. |  |  | `adminOverview.weekly.unavailable` |

<a id="progress"></a>

## Progress page: weekly scorecard and verdicts (156)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 96 | Progress → week status labels | Partial week | Wiki ya sehemu | **Wiki isiyokamilika** — More natural; Order speed already says "wiki zisizokamilika". |  | `adminProgress.states.partial` |
| 97 | Progress → week status labels | Partial day | Siku ya sehemu | **Siku isiyokamilika** — As above. |  | `adminProgress.states.partialDay` |
| 98 ⚑ | Progress → holiday names in notes | Nyerere Day | Siku ya Nyerere | **Siku ya Mwalimu Nyerere** — The name usually used for 14 October. |  | `adminProgress.holidays.nyerere` |
| 99 | Progress → page heading and scorecard | Verdicts start on {date}, once two clean weeks can be compared. | Maamuzi yanaanza {date}, wiki mbili safi zikiweza kulinganishwa. | **Maamuzi yataanza {date}, wiki mbili safi zitakapoweza kulinganishwa.** — Future tense; "zikiweza" reads as "if they can". |  | `adminProgress.page.firstVerdicts` |
| 100 | Progress → measure names | Checkout completion | Waliokamilisha malipo | **Waliotuma agizo** — Customers pay on delivery, so "malipo" (payment) misleads; Website Journey calls this step "Kutuma agizo". |  | `adminProgress.metrics.checkoutCompletion` |
| 101 | Progress → measure names | Placed to delivered | Muda wa kufikisha | **Muda kutoka kuagiza hadi kufika** — The English counts from placing the order; "muda wa kufikisha" sounds like the delivery trip only. |  | `adminProgress.metrics.timeToDeliver` |
| 102 | Progress → measure names | Issues per 100 orders | Malalamiko kwa kila maagizo 100 | **Matatizo kwa kila maagizo 100** — The admin calls these "Matatizo ya maagizo"; "malalamiko" means complaints. |  | `adminProgress.metrics.issueRate` |
| 103 | Progress → measure names | Stock-out days, top 20 sellers | Siku za kuisha bidhaa, 20 bora | **Siku za kuisha, bidhaa 20 zinazouzwa zaidi** — "20 bora" reads as the 20 best in quality; What changed already says "bidhaa 20 zinazouzwa zaidi". |  | `adminProgress.metrics.stockOutDays` |
| 104 ⚑ | Progress → week status labels | Counted | Imehesabiwa |  |  | `adminProgress.states.covered` |
| 105 ⚑ | Progress → week status labels | Before clean counting | Kabla ya hesabu safi |  |  | `adminProgress.states.beforeClean` |
| 106 ⚑ | Progress → scorecard, Why column | Only {count} so far. At least {needed} are needed to judge. | Idadi ni {count} tu. Inahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewCount` |
| 107 ⚑ | Progress → scorecard, Why column | This rate rests on only {count}. Each week needs at least {needed} to judge it. | Kiwango hiki kinatokana na {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewBase` |
| 108 ⚑ | Progress → scorecard, Why column | Only {count} orders. At least {needed} are needed to judge. | Maagizo {count} tu. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewOrdersMany` |
| 109 ⚑ | Progress → scorecard, Why column | Website tracking began on {date}. | Ufuatiliaji wa tovuti ulianza {date}. |  |  | `adminProgress.reasons.notTracked` |
| 110 ⚑ | Progress → scorecard, Why column | Order numbers count from {date}. | Maagizo yanahesabiwa kuanzia {date}. |  |  | `adminProgress.reasons.notTrading` |
| 111 ⚑ | Progress → scorecard, Why column | Order numbers count from the first real trading day. | Maagizo yatahesabiwa kuanzia siku ya kwanza ya biashara halisi. |  |  | `adminProgress.reasons.notTradingYet` |
| 112 ⚑ | Progress → scorecard, Why column | Staff and test visits may be mixed in, so this is not judged. | Ziara za wafanyakazi na majaribio huenda zimechanganyika, kwa hiyo haitolewi uamuzi. |  |  | `adminProgress.reasons.beforeClean` |
| 113 ⚑ | Progress → scorecard, Why column | Not finished yet, so this is not judged. | Bado haijaisha, kwa hiyo haitolewi uamuzi. |  |  | `adminProgress.reasons.inProgress` |
| 114 ⚑ | Progress → notes under a week | The comparison includes a public holiday: {holiday}. | Kipindi cha kulinganisha kina sikukuu ya umma: {holiday}. |  |  | `adminProgress.notes.holidayBefore` |
| 115 ⚑ | Progress → notes under a week | The typical week comes from only {count} weeks so far, so read it with care. | Wiki ya kawaida inatokana na wiki {count} tu hadi sasa, kwa hiyo isome kwa tahadhari. |  |  | `adminProgress.notes.typicalShortWeeks` |
| 116 ⚑ | Progress → holiday names in notes | New Year's Day | Mwaka Mpya |  |  | `adminProgress.holidays.newYear` |
| 117 ⚑ | Progress → holiday names in notes | Zanzibar Revolution Day | Siku ya Mapinduzi ya Zanzibar |  |  | `adminProgress.holidays.zanzibarRevolution` |
| 118 ⚑ | Progress → holiday names in notes | Good Friday | Ijumaa Kuu |  |  | `adminProgress.holidays.goodFriday` |
| 119 ⚑ | Progress → holiday names in notes | Easter Monday | Jumatatu ya Pasaka |  |  | `adminProgress.holidays.easterMonday` |
| 120 ⚑ | Progress → holiday names in notes | Karume Day | Siku ya Karume |  |  | `adminProgress.holidays.karume` |
| 121 ⚑ | Progress → holiday names in notes | Union Day | Siku ya Muungano |  |  | `adminProgress.holidays.union` |
| 122 ⚑ | Progress → holiday names in notes | Workers' Day | Siku ya Wafanyakazi |  |  | `adminProgress.holidays.workers` |
| 123 ⚑ | Progress → holiday names in notes | Saba Saba (Trade Day) | Sabasaba |  |  | `adminProgress.holidays.sabaSaba` |
| 124 ⚑ | Progress → holiday names in notes | Nane Nane (Farmers' Day) | Nanenane (Siku ya Wakulima) |  |  | `adminProgress.holidays.naneNane` |
| 125 ⚑ | Progress → holiday names in notes | Independence Day | Siku ya Uhuru |  |  | `adminProgress.holidays.independence` |
| 126 ⚑ | Progress → holiday names in notes | Christmas Day | Krismasi |  |  | `adminProgress.holidays.christmas` |
| 127 ⚑ | Progress → holiday names in notes | Boxing Day | Siku ya Kupeana Zawadi |  |  | `adminProgress.holidays.boxingDay` |
| 128 ⚑ | Progress → holiday names in notes | Eid al-Fitr | Idd el Fitr |  |  | `adminProgress.holidays.eidAlFitr` |
| 129 ⚑ | Progress → holiday names in notes | Eid al-Adha | Idd el Hajj |  |  | `adminProgress.holidays.eidAlAdha` |
| 130 ⚑ | Progress → holiday names in notes | Maulid (the Prophet's Birthday) | Maulidi |  |  | `adminProgress.holidays.maulid` |
| 131 ⚑ | Progress → page heading and scorecard | Counted | Imehesabiwa |  |  | `adminProgress.page.counted` |
| 132 ⚑ | Progress → page heading and scorecard | Before clean counting | Kabla ya hesabu safi |  |  | `adminProgress.page.beforeClean` |
| 133 | Progress → scorecard, Why column | {value} against a typical {typical}. Clearly above normal ups and downs. | {value}, kawaida ni {typical}. Imepanda kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.aboveTypical` |
| 134 | Progress → scorecard, Why column | {value} against a typical {typical}. Clearly below normal ups and downs. | {value}, kawaida ni {typical}. Imeshuka kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.belowTypical` |
| 135 | Progress → scorecard, Why column | {value} against a typical {typical}. Within normal ups and downs. | {value}, kawaida ni {typical}. Ni ndani ya mabadiliko ya kawaida. |  |  | `adminProgress.reasons.withinTypical` |
| 136 | Progress → scorecard, Why column | {value} against {previous} the week before. Clearly above normal ups and downs. | {value}, wiki ya kabla yake {previous}. Imepanda kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.abovePrevious` |
| 137 | Progress → scorecard, Why column | {value} against {previous} the week before. Clearly below normal ups and downs. | {value}, wiki ya kabla yake {previous}. Imeshuka kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.belowPrevious` |
| 138 | Progress → scorecard, Why column | {value} against {previous} the week before. Within normal ups and downs. | {value}, wiki ya kabla yake {previous}. Ni ndani ya mabadiliko ya kawaida. |  |  | `adminProgress.reasons.withinPrevious` |
| 139 | Progress → scorecard, Why column | {value} against {previous} on the same day last week. Clearly above normal ups and downs. | {value}, siku hiyo hiyo wiki iliyopita {previous}. Imepanda kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.aboveSameDay` |
| 140 | Progress → scorecard, Why column | {value} against {previous} on the same day last week. Clearly below normal ups and downs. | {value}, siku hiyo hiyo wiki iliyopita {previous}. Imeshuka kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.belowSameDay` |
| 141 | Progress → scorecard, Why column | {value} against {previous} on the same day last week. Within normal ups and downs. | {value}, siku hiyo hiyo wiki iliyopita {previous}. Ni ndani ya mabadiliko ya kawaida. |  |  | `adminProgress.reasons.withinSameDay` |
| 142 | Progress → scorecard, Why column | Too early to judge one week. Over the last 4 weeks: {value} against {previous} in the 4 weeks before, clearly above normal ups and downs. | Bado ni mapema kuamua kwa wiki moja. Katika wiki 4 zilizopita: {value}, wiki 4 za kabla yake {previous}. Imepanda kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.aboveFourWeeks` |
| 143 | Progress → scorecard, Why column | Too early to judge one week. Over the last 4 weeks: {value} against {previous} in the 4 weeks before, clearly below normal ups and downs. | Bado ni mapema kuamua kwa wiki moja. Katika wiki 4 zilizopita: {value}, wiki 4 za kabla yake {previous}. Imeshuka kuliko mabadiliko ya kawaida. |  |  | `adminProgress.reasons.belowFourWeeks` |
| 144 | Progress → scorecard, Why column | Too early to judge one week. Over the last 4 weeks: {value} against {previous} in the 4 weeks before, within normal ups and downs. | Bado ni mapema kuamua kwa wiki moja. Katika wiki 4 zilizopita: {value}, wiki 4 za kabla yake {previous}. Ni ndani ya mabadiliko ya kawaida. |  |  | `adminProgress.reasons.withinFourWeeks` |
| 145 | Progress → scorecard, Why column | None so far. At least {needed} are needed to judge. | Bado hakuna hata moja. Inahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewCountNone` |
| 146 | Progress → scorecard, Why column | Nothing to base this rate on yet. Each week needs at least {needed} to judge it. | Bado hakuna cha kukokotoa kiwango hiki. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewBaseNone` |
| 147 | Progress → scorecard, Why column | Too few events behind this rate to judge it yet. Each week needs about {needed} or more. | Matukio ni machache mno kuamua kiwango hiki bado. Kila wiki inahitaji takriban {needed} au zaidi. |  |  | `adminProgress.reasons.tooFewEvents` |
| 148 | Progress → scorecard, Why column | No orders yet. At least {needed} are needed to judge. | Bado hakuna agizo. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewOrdersNone` |
| 149 | Progress → scorecard, Why column | Only {count} order. At least {needed} are needed to judge. | Agizo {count} tu. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.reasons.tooFewOrdersOne` |
| 150 | Progress → scorecard, Why column | Nothing earlier to compare with yet. | Bado hakuna kipindi cha awali cha kulinganisha. |  |  | `adminProgress.reasons.noHistory` |
| 151 | Progress → scorecard, Why column | This time was marked as a test window. | Muda huu uliwekwa alama kuwa wa majaribio. |  |  | `adminProgress.reasons.excludedWindow` |
| 152 | Progress → scorecard, Why column | There is no data to compare for this period. | Hakuna data ya kulinganisha kwa kipindi hiki. |  |  | `adminProgress.reasons.expired` |
| 153 | Progress → scorecard, Why column | Counting started on {date}, so this is not judged. | Kuhesabu kulianza {date}, kwa hiyo haitolewi uamuzi. |  |  | `adminProgress.reasons.partialStart` |
| 154 | Progress → scorecard, Why column | Records before {date} are no longer kept, so this is not judged. | Rekodi za kabla ya {date} hazihifadhiwi tena, kwa hiyo haitolewi uamuzi. |  |  | `adminProgress.reasons.partialRetention` |
| 155 | Progress → scorecard, Why column | Test visits during {duration} were left out, so this is not judged. | Ziara za majaribio za muda wa {duration} hazikuhesabiwa, kwa hiyo haitolewi uamuzi. |  |  | `adminProgress.reasons.partialExcluded` |
| 156 | Progress → notes under a week | Includes a public holiday: {holiday}. | Ina sikukuu ya umma: {holiday}. |  |  | `adminProgress.notes.holiday` |
| 157 | Progress → notes under a week | Christmas time: shopping is often unusual. | Kipindi cha Krismasi: manunuzi mara nyingi si ya kawaida. |  |  | `adminProgress.notes.christmas` |
| 158 | Progress → notes under a week | The comparison is Christmas time, when shopping is often unusual. | Kipindi cha kulinganisha ni cha Krismasi, ambapo manunuzi mara nyingi si ya kawaida. |  |  | `adminProgress.notes.christmasBefore` |
| 159 | Progress → notes under a week | New Year time: shopping is often unusual. | Kipindi cha Mwaka Mpya: manunuzi mara nyingi si ya kawaida. |  |  | `adminProgress.notes.newYear` |
| 160 | Progress → notes under a week | The comparison is New Year time, when shopping is often unusual. | Kipindi cha kulinganisha ni cha Mwaka Mpya, ambapo manunuzi mara nyingi si ya kawaida. |  |  | `adminProgress.notes.newYearBefore` |
| 161 | Progress → notes under a week | The typical day comes from only {count} earlier same weekdays so far, so read it with care. | Siku ya kawaida inatokana na siku {count} tu za aina hiyo hadi sasa, kwa hiyo isome kwa tahadhari. |  |  | `adminProgress.notes.typicalShortDays` |
| 162 | Progress → notes under a week | Holiday weeks are left out of the typical value. | Wiki za sikukuu haziingizwi kwenye kiwango cha kawaida. |  |  | `adminProgress.notes.typicalSkipsHolidays` |
| 163 | Progress → notes under a week | Test visits during {duration} were left out. | Ziara za majaribio za muda wa {duration} hazikuhesabiwa. |  |  | `adminProgress.notes.testWindow` |
| 164 | Progress → page heading and scorecard | Each week is compared with the week before and with your typical week (the middle of your last 4 counted weeks). | Kila wiki inalinganishwa na wiki ya kabla yake na wiki yako ya kawaida (kiwango cha kati cha wiki 4 zilizopita zilizohesabiwa). |  |  | `adminProgress.page.intro` |
| 165 | Progress → page heading and scorecard | Week of {date} | Wiki inayoanza {date} |  |  | `adminProgress.page.weekOf` |
| 166 | Progress → page heading and scorecard | from {count} weeks | kutoka wiki {count} |  |  | `adminProgress.page.typicalFrom` |
| 167 | Progress → page heading and scorecard | Show all {count} measures | Onyesha vipimo vyote {count} |  |  | `adminProgress.page.showAll` |
| 168 | Progress → page heading and scorecard | Last {count} weeks | Wiki {count} zilizopita |  |  | `adminProgress.page.trend` |
| 169 | Progress → page heading and scorecard | No data: not tracked or not trading yet | Hakuna data: haikufuatiliwa au biashara bado haijaanza |  |  | `adminProgress.page.noData` |
| 170 | Progress → page heading and scorecard | {count} of 4 for a typical week | {count} kati ya 4 kwa wiki ya kawaida |  |  | `adminProgress.page.historyCount` |
| 171 | Progress → page heading and scorecard | Order numbers count from the trading start date, and website numbers once clean counting is switched on. Until then each week says why it is not counted. | Maagizo yanahesabiwa kuanzia tarehe ya kuanza biashara, na takwimu za tovuti baada ya hesabu safi kuwashwa. Hadi hapo kila wiki inaeleza kwa nini haihesabiwi. |  |  | `adminProgress.page.emptyBody` |
| 172 | Progress → page heading and scorecard | Demo orders are never counted here. | Maagizo ya majaribio hayahesabiwi hapa kamwe. |  |  | `adminProgress.page.demo` |
| 173 | Progress → Why column, when a week has too little data | No orders yet. Each week needs at least {needed} to judge it. | Bado hakuna agizo. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.orders.none` |
| 174 | Progress → Why column, when a week has too little data | Only {count} order. Each week needs at least {needed} to judge it. | Agizo {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.orders.one` |
| 175 | Progress → Why column, when a week has too little data | Only {count} orders. Each week needs at least {needed} to judge it. | Maagizo {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.orders.many` |
| 176 | Progress → Why column, when a week has too little data | No completed orders yet. Each week needs at least {needed} to judge it. | Bado hakuna agizo lililokamilika. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.completedOrders.none` |
| 177 | Progress → Why column, when a week has too little data | Only {count} completed order. Each week needs at least {needed} to judge it. | Agizo {count} tu lililokamilika. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.completedOrders.one` |
| 178 | Progress → Why column, when a week has too little data | Only {count} completed orders. Each week needs at least {needed} to judge it. | Maagizo {count} tu yaliyokamilika. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.completedOrders.many` |
| 179 | Progress → Why column, when a week has too little data | No visits yet. Each week needs at least {needed} to judge it. | Bado hakuna kipindi cha kutembelea. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.visits.none` |
| 180 | Progress → Why column, when a week has too little data | Only {count} visit. Each week needs at least {needed} to judge it. | Kipindi {count} tu cha kutembelea. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.visits.one` |
| 181 | Progress → Why column, when a week has too little data | Only {count} visits. Each week needs at least {needed} to judge it. | Vipindi {count} tu vya kutembelea. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.visits.many` |
| 182 | Progress → Why column, when a week has too little data | No visits have viewed a product yet. Each week needs at least {needed} to judge it. | Bado hakuna kipindi kilichotazama bidhaa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.productVisits.none` |
| 183 | Progress → Why column, when a week has too little data | Only {count} visit viewed a product. Each week needs at least {needed} to judge it. | Kipindi {count} tu kilichotazama bidhaa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.productVisits.one` |
| 184 | Progress → Why column, when a week has too little data | Only {count} visits viewed a product. Each week needs at least {needed} to judge it. | Vipindi {count} tu vilivyotazama bidhaa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.productVisits.many` |
| 185 | Progress → Why column, when a week has too little data | No checkouts started yet. Each week needs at least {needed} to judge it. | Bado hakuna kipindi kilichoanza malipo. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.checkouts.none` |
| 186 | Progress → Why column, when a week has too little data | Only {count} checkout started. Each week needs at least {needed} to judge it. | Kipindi {count} tu kilichoanza malipo. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.checkouts.one` |
| 187 | Progress → Why column, when a week has too little data | Only {count} checkouts started. Each week needs at least {needed} to judge it. | Vipindi {count} tu vilivyoanza malipo. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.checkouts.many` |
| 188 | Progress → Why column, when a week has too little data | No searches yet. Each week needs at least {needed} to judge it. | Bado hakuna utafutaji. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.searches.none` |
| 189 | Progress → Why column, when a week has too little data | Only {count} search. Each week needs at least {needed} to judge it. | Utafutaji mara {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.searches.one` |
| 190 | Progress → Why column, when a week has too little data | Only {count} searches. Each week needs at least {needed} to judge it. | Utafutaji mara {count} tu. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.searches.many` |
| 191 | Progress → Why column, when a week has too little data | No deliveries yet. Each week needs at least {needed} to judge it. | Bado hakuna agizo lililotumwa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.deliveries.none` |
| 192 | Progress → Why column, when a week has too little data | Only {count} delivery. Each week needs at least {needed} to judge it. | Agizo {count} tu lililotumwa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.deliveries.one` |
| 193 | Progress → Why column, when a week has too little data | Only {count} deliveries. Each week needs at least {needed} to judge it. | Maagizo {count} tu yaliyotumwa. Kila wiki inahitaji angalau {needed} ili kuamua. |  |  | `adminProgress.samples.deliveries.many` |
| 194 | Progress → Why column, when a week has too little data | No payments yet. At least {needed} are needed to judge. | Bado hakuna malipo. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.samples.payments.none` |
| 195 | Progress → Why column, when a week has too little data | Only {count} payment. At least {needed} are needed to judge. | Malipo {count} tu. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.samples.payments.one` |
| 196 | Progress → Why column, when a week has too little data | Only {count} payments. At least {needed} are needed to judge. | Malipo {count} tu. Yanahitajika angalau {needed} ili kuamua. |  |  | `adminProgress.samples.payments.many` |
| 197 | More menu → Progress link | Is the shop doing better or worse than usual? | Je, duka linafanya vizuri zaidi au vibaya kuliko kawaida? |  |  | `admin.more.items.progress.hint` |
| 198 | Progress → scorecard, Verdict column (also Overview) | Better | Imeimarika |  |  | `adminProgress.verdicts.better` |
| 199 | Progress → scorecard, Verdict column (also Overview) | Same | Kama kawaida |  |  | `adminProgress.verdicts.same` |
| 200 | Progress → scorecard, Verdict column (also Overview) | Worse | Imedorora |  |  | `adminProgress.verdicts.worse` |
| 201 | Progress → scorecard, Verdict column (also Overview) | Too early to tell | Bado ni mapema kusema |  |  | `adminProgress.verdicts.tooEarly` |
| 202 | Progress → week status labels | Not tracked | Haikufuatiliwa |  |  | `adminProgress.states.untracked` |
| 203 | Progress → week status labels | Not trading yet | Biashara bado haijaanza |  |  | `adminProgress.states.notTrading` |
| 204 | Progress → week status labels | Older records not kept | Rekodi za zamani hazihifadhiwi |  |  | `adminProgress.states.expired` |
| 205 | Progress → week status labels | Possible tracking gap | Huenda ufuatiliaji ulikatika |  |  | `adminProgress.states.possibleGap` |
| 206 | Progress → scorecard, Why column | Website tracking has not started yet. | Ufuatiliaji wa tovuti bado haujaanza. |  |  | `adminProgress.reasons.notTrackedYet` |
| 207 | Progress → scorecard, Why column | Not started yet. | Bado haijaanza. |  |  | `adminProgress.reasons.notStarted` |
| 208 | Progress → scorecard, Why column | Not judged until someone checks it. | Haitolewi uamuzi hadi ikaguliwe. |  |  | `adminProgress.reasons.possibleGap` |
| 209 | Progress → page heading and scorecard | Progress | Maendeleo |  |  | `adminProgress.page.title` |
| 210 | Progress → page heading and scorecard | Weekly scorecard | Kadi ya matokeo ya wiki |  |  | `adminProgress.page.scorecard` |
| 211 | Progress → page heading and scorecard | Previous week | Wiki iliyotangulia |  |  | `adminProgress.page.previousWeek` |
| 212 | Progress → page heading and scorecard | Next week | Wiki inayofuata |  |  | `adminProgress.page.nextWeek` |
| 213 | Progress → page heading and scorecard | Verdict | Uamuzi |  |  | `adminProgress.page.verdict` |
| 214 | Progress → page heading and scorecard | Measure | Kipimo |  |  | `adminProgress.page.measure` |
| 215 | Progress → page heading and scorecard | This week | Wiki hii |  |  | `adminProgress.page.thisWeek` |
| 216 | Progress → page heading and scorecard | Week before | Wiki ya kabla yake |  |  | `adminProgress.page.weekBefore` |
| 217 | Progress → page heading and scorecard | Typical | Kawaida |  |  | `adminProgress.page.typical` |
| 218 | Progress → page heading and scorecard | Why | Kwa nini |  |  | `adminProgress.page.why` |
| 219 | Progress → page heading and scorecard | No typical week yet | Bado hakuna wiki ya kawaida |  |  | `adminProgress.page.noTypical` |
| 220 | Progress → page heading and scorecard | Show fewer measures | Onyesha vipimo vichache |  |  | `adminProgress.page.showFewer` |
| 221 | Progress → page heading and scorecard | Against the typical week | Ukilinganisha na wiki ya kawaida |  |  | `adminProgress.page.againstTypical` |
| 222 | Progress → page heading and scorecard | Against the week before | Ukilinganisha na wiki ya kabla yake |  |  | `adminProgress.page.againstPrevious` |
| 223 | Progress → page heading and scorecard | Weeks | Wiki |  |  | `adminProgress.page.weeks` |
| 224 | Progress → page heading and scorecard | Orders | Maagizo |  |  | `adminProgress.page.orders` |
| 225 | Progress → page heading and scorecard | Website | Tovuti |  |  | `adminProgress.page.website` |
| 226 | Progress → page heading and scorecard | Partial | Sehemu tu |  |  | `adminProgress.page.partial` |
| 227 | Progress → page heading and scorecard | Holiday week | Wiki ya sikukuu |  |  | `adminProgress.page.holiday` |
| 228 | Progress → page heading and scorecard | Clean weeks so far | Wiki safi hadi sasa |  |  | `adminProgress.page.history` |
| 229 | Progress → page heading and scorecard | Nothing to judge yet | Bado hakuna cha kuamua |  |  | `adminProgress.page.emptyTitle` |
| 230 | Progress → measure group headings | Sales | Mauzo |  |  | `adminProgress.groups.sales` |
| 231 | Progress → measure group headings | Orders | Maagizo |  |  | `adminProgress.groups.orders` |
| 232 | Progress → measure group headings | Website | Tovuti |  |  | `adminProgress.groups.website` |
| 233 | Progress → measure group headings | Customers | Wateja |  |  | `adminProgress.groups.customers` |
| 234 | Progress → measure group headings | Service | Huduma |  |  | `adminProgress.groups.service` |
| 235 | Progress → measure group headings | Stock | Bidhaa |  |  | `adminProgress.groups.stock` |
| 236 | Progress → measure names | Product sales | Mauzo ya bidhaa |  |  | `adminProgress.metrics.productSales` |
| 237 | Progress → measure names | Revenue collected | Mapato yaliyokusanywa |  |  | `adminProgress.metrics.revenue` |
| 238 | Progress → measure names | Average order | Wastani wa agizo |  |  | `adminProgress.metrics.averageOrder` |
| 239 | Progress → measure names | Gross profit | Faida ghafi |  |  | `adminProgress.metrics.grossProfit` |
| 240 | Progress → measure names | Orders placed | Maagizo yaliyowekwa |  |  | `adminProgress.metrics.ordersPlaced` |
| 241 | Progress → measure names | Completed orders | Maagizo yaliyokamilika |  |  | `adminProgress.metrics.completedOrders` |
| 242 | Progress → measure names | Cancellation rate | Kiwango cha kughairi |  |  | `adminProgress.metrics.cancellationRate` |
| 243 | Progress → measure names | Visits | Vipindi vya kutembelea |  |  | `adminProgress.metrics.visits` |
| 244 | Progress → measure names | Conversion | Asilimia ya walioagiza |  |  | `adminProgress.metrics.conversion` |
| 245 | Progress → measure names | Add-to-cart rate | Kiwango cha kuweka kikapuni |  |  | `adminProgress.metrics.addToCart` |
| 246 | Progress → measure names | Searches with no results | Utafutaji usio na matokeo |  |  | `adminProgress.metrics.searchMisses` |
| 247 | Progress → measure names | New buyers | Wanunuzi wapya |  |  | `adminProgress.metrics.newBuyers` |
| 248 | Progress → measure names | Returning buyers' share | Sehemu ya wanunuzi waliorejea |  |  | `adminProgress.metrics.returningShare` |
| 249 | Progress → measure names | Time to confirm | Muda wa kuthibitisha |  |  | `adminProgress.metrics.timeToConfirm` |
| 250 | Progress → measure names | Delivered first time | Imefika mara ya kwanza |  |  | `adminProgress.metrics.firstTimeDelivery` |
| 251 | More menu → Progress link | Progress | Maendeleo |  |  | `admin.more.items.progress.label` |

<a id="changes"></a>

## Progress page: What changed (34)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 252 | Progress → What changed | Compared with the week of {date}. | Ukilinganisha na wiki inayoanza {date}. |  |  | `adminProgress.changes.against` |
| 253 | Progress → What changed | There is no earlier week to compare with yet. | Bado hakuna wiki ya awali ya kulinganisha. |  |  | `adminProgress.changes.noAgainst` |
| 254 | Progress → What changed | Product sales {change} against the week before: completed orders {orders}, average order {average}. | Mauzo ya bidhaa {change} ukilinganisha na wiki ya kabla yake: maagizo yaliyokamilika {orders}, wastani wa agizo {average}. |  |  | `adminProgress.changes.sales` |
| 255 | Progress → What changed | Visits that ended in an order {change} against the week before: visits {visits}, conversion {conversion}. | Vipindi vilivyoishia kwa agizo {change} ukilinganisha na wiki ya kabla yake: vipindi vya kutembelea {visits}, asilimia ya walioagiza {conversion}. |  |  | `adminProgress.changes.website` |
| 256 | Progress → What changed | Not enough orders or visits yet to break this week down. | Bado hakuna maagizo au ziara za kutosha kuchambua wiki hii. |  |  | `adminProgress.changes.noSplit` |
| 257 | Progress → What changed | Not enough visits yet to break this week down. | Bado hakuna ziara za kutosha kuchambua wiki hii. |  |  | `adminProgress.changes.noSplitVisits` |
| 258 | Progress → What changed | No product moved beyond normal ups and downs. | Hakuna bidhaa iliyobadilika zaidi ya mabadiliko ya kawaida. |  |  | `adminProgress.changes.steadyProducts` |
| 259 | Progress → What changed | No category moved beyond normal ups and downs. | Hakuna aina ya bidhaa iliyobadilika zaidi ya mabadiliko ya kawaida. |  |  | `adminProgress.changes.steadyCategories` |
| 260 | Progress → What changed | Too few sales per product to compare yet. | Mauzo kwa kila bidhaa bado ni machache mno kulinganisha. |  |  | `adminProgress.changes.tooFewProducts` |
| 261 | Progress → What changed | Too few sales per category to compare yet. | Mauzo kwa kila aina ya bidhaa bado ni machache mno kulinganisha. |  |  | `adminProgress.changes.tooFewCategories` |
| 262 | Progress → What changed | Nothing else was recorded this week. | Hakuna jambo jingine lililorekodiwa wiki hii. |  |  | `adminProgress.changes.sameTimeNone` |
| 263 | Progress → What changed | Changes from the Activity Log are shown to the Owner and Managers. | Mabadiliko kutoka Kumbukumbu ya Shughuli yanaonyeshwa kwa Mmiliki na Mameneja. |  |  | `adminProgress.changes.activityLimited` |
| 264 | Progress → What changed | These things happened in the same week. Only you can judge whether they are connected. | Mambo haya yalitokea katika wiki hiyo hiyo. Wewe ndiye unayeweza kuamua kama yanahusiana. |  |  | `adminProgress.changes.footnote` |
| 265 | Progress → What changed, list of things that happened | {holiday} (public holiday) | {holiday} (sikukuu ya umma) |  |  | `adminProgress.changes.items.holiday` |
| 266 | Progress → What changed, list of things that happened | Price of {product} changed | Bei ya {product} ilibadilishwa |  |  | `adminProgress.changes.items.price` |
| 267 | Progress → What changed, list of things that happened | {product} put on the website | {product} iliwekwa kwenye tovuti |  |  | `adminProgress.changes.items.shown` |
| 268 | Progress → What changed, list of things that happened | {product} taken off the website | {product} iliondolewa kwenye tovuti |  |  | `adminProgress.changes.items.hidden` |
| 269 | Progress → What changed, list of things that happened | Delivery fee for {zone} changed | Ada ya usafirishaji ya {zone} ilibadilishwa |  |  | `adminProgress.changes.items.zoneFee` |
| 270 | Progress → What changed, list of things that happened | {product} was out of stock for {count} day | {product} ilikosekana kwa siku {count} |  |  | `adminProgress.changes.items.stockOutOne` |
| 271 | Progress → What changed, list of things that happened | {product} was out of stock for {count} days | {product} ilikosekana kwa siku {count} |  |  | `adminProgress.changes.items.stockOutMany` |
| 272 | Progress → What changed, list of things that happened | {count} stock-out day across the top 20 sellers | Siku {count} ya kukosekana kwa bidhaa 20 zinazouzwa zaidi |  |  | `adminProgress.changes.items.stockOutTotalOne` |
| 273 | Progress → What changed, list of things that happened | {count} stock-out days across the top 20 sellers | Siku {count} za kukosekana kwa bidhaa 20 zinazouzwa zaidi |  |  | `adminProgress.changes.items.stockOutTotalMany` |
| 274 | Progress → What changed | What changed | Nini kimebadilika |  |  | `adminProgress.changes.title` |
| 275 | Progress → What changed | Share of the movement | Sehemu ya mabadiliko |  |  | `adminProgress.changes.share` |
| 276 | Progress → What changed | Completed orders | Maagizo yaliyokamilika |  |  | `adminProgress.changes.parts.orders` |
| 277 | Progress → What changed | Average order | Wastani wa agizo |  |  | `adminProgress.changes.parts.average` |
| 278 | Progress → What changed | Visits | Vipindi vya kutembelea |  |  | `adminProgress.changes.parts.visits` |
| 279 | Progress → What changed | Conversion | Asilimia ya walioagiza |  |  | `adminProgress.changes.parts.conversion` |
| 280 | Progress → What changed | Products that moved | Bidhaa zilizobadilika |  |  | `adminProgress.changes.products` |
| 281 | Progress → What changed | Categories that moved | Aina za bidhaa zilizobadilika |  |  | `adminProgress.changes.categories` |
| 282 | Progress → What changed | At the same time | Wakati huo huo |  |  | `adminProgress.changes.sameTime` |
| 283 | Progress → What changed, list of things that happened | Website changes published | Mabadiliko ya tovuti yalichapishwa |  |  | `adminProgress.changes.items.published` |
| 284 | Progress → What changed, list of things that happened | Website announcement changed | Tangazo la tovuti lilibadilishwa |  |  | `adminProgress.changes.items.announcement` |
| 285 | Progress → What changed, list of things that happened | Promotion banner changed | Bango la ofa lilibadilishwa |  |  | `adminProgress.changes.items.promo` |

<a id="records"></a>

## Progress page: Records and streaks (36)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 286 | Progress → Records and streaks, streak names and help | Days with no best seller out of stock | Siku bila bidhaa bora kuisha | **Siku bila bidhaa inayouzwa zaidi kuisha** — "Bidhaa bora" means best-quality products, not best sellers. |  | `adminProgress.records.kinds.stock.name` |
| 287 | Progress → Records and streaks | Your best so far, from fully counted weeks and days. | Matokeo yako bora hadi sasa, kutoka wiki na siku zilizohesabiwa kikamilifu. |  |  | `adminProgress.records.intro` |
| 288 | Progress → Records and streaks | Before that, every early week would be a record, so none are shown. Streaks start at the same time. | Kabla ya hapo kila wiki ya mwanzo ingekuwa rekodi, kwa hiyo hakuna inayoonyeshwa. Mifululizo inaanza wakati huo huo. |  |  | `adminProgress.records.waitingBody` |
| 289 | Progress → Records and streaks | {count} of 4 clean weeks | {count} kati ya wiki 4 safi |  |  | `adminProgress.records.progress` |
| 290 | Progress → Records and streaks | Order records and streaks start after 4 clean weeks: {count} of 4 so far. | Rekodi na mifululizo ya maagizo zinaanza baada ya wiki 4 safi: {count} kati ya 4 hadi sasa. |  |  | `adminProgress.records.waitingTrading` |
| 291 | Progress → Records and streaks | Website records and streaks start after 4 clean weeks: {count} of 4 so far. | Rekodi na mifululizo ya tovuti zinaanza baada ya wiki 4 safi: {count} kati ya 4 hadi sasa. |  |  | `adminProgress.records.waitingWeb` |
| 292 | Progress → Records and streaks | Only fully counted weeks and days can hold a record. A rate needs at least {rate} behind it, and a time at least {orders} orders. | Wiki na siku zilizohesabiwa kikamilifu tu ndizo zinaweza kuwa rekodi. Kiwango kinahitaji angalau {rate}, na muda unahitaji angalau maagizo {orders}. |  |  | `adminProgress.records.rule` |
| 293 | Progress → Records and streaks | since {date} | tangu {date} |  |  | `adminProgress.records.since` |
| 294 | Progress → Records and streaks | {count} week | Wiki {count} |  |  | `adminProgress.records.weeks.one` |
| 295 | Progress → Records and streaks | {count} weeks | Wiki {count} |  |  | `adminProgress.records.weeks.many` |
| 296 | Progress → Records and streaks | {count} day | Siku {count} |  |  | `adminProgress.records.days.one` |
| 297 | Progress → Records and streaks | {count} days | Siku {count} |  |  | `adminProgress.records.days.many` |
| 298 | Progress → Records and streaks | Paused over {count} week that was not counted. A gap never breaks or extends a streak. | Mfululizo umesimama kwa wiki {count} ambayo haikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |  |  | `adminProgress.records.paused.weekOne` |
| 299 | Progress → Records and streaks | Paused over {count} weeks that were not counted. A gap never breaks or extends a streak. | Mfululizo umesimama kwa wiki {count} ambazo hazikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |  |  | `adminProgress.records.paused.weekMany` |
| 300 | Progress → Records and streaks | Paused over {count} day that was not counted. A gap never breaks or extends a streak. | Mfululizo umesimama kwa siku {count} ambayo haikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |  |  | `adminProgress.records.paused.dayOne` |
| 301 | Progress → Records and streaks | Paused over {count} days that were not counted. A gap never breaks or extends a streak. | Mfululizo umesimama kwa siku {count} ambazo hazikuhesabiwa. Pengo halivunji wala haliongezi mfululizo. |  |  | `adminProgress.records.paused.dayMany` |
| 302 | Progress → Records and streaks, streak names and help | Weeks at or above typical completed orders | Wiki zenye maagizo yaliyokamilika ya kawaida au zaidi |  |  | `adminProgress.records.kinds.ordersTypical.name` |
| 303 | Progress → Records and streaks, streak names and help | A counted week adds to the streak when completed orders reach your typical week (the middle of the 4 counted weeks before it). | Wiki iliyohesabiwa inaongeza mfululizo pale maagizo yaliyokamilika yanapofikia wiki yako ya kawaida (kiwango cha kati cha wiki 4 zilizohesabiwa kabla yake). |  |  | `adminProgress.records.kinds.ordersTypical.help` |
| 304 | Progress → Records and streaks, streak names and help | Weeks at or above typical visits | Wiki zenye vipindi vya kutembelea vya kawaida au zaidi |  |  | `adminProgress.records.kinds.visitsTypical.name` |
| 305 | Progress → Records and streaks, streak names and help | A counted week adds to the streak when visits reach your typical week (the middle of the 4 counted weeks before it). | Wiki iliyohesabiwa inaongeza mfululizo pale vipindi vya kutembelea vinapofikia wiki yako ya kawaida (kiwango cha kati cha wiki 4 zilizohesabiwa kabla yake). |  |  | `adminProgress.records.kinds.visitsTypical.help` |
| 306 | Progress → Records and streaks, streak names and help | Days with every delivery made first time | Siku ambazo kila agizo lilifika mara ya kwanza |  |  | `adminProgress.records.kinds.deliveries.name` |
| 307 | Progress → Records and streaks, streak names and help | Every order sent out that day was delivered on the first try. A day is judged once the next day is over, so orders still on the road can arrive. Days with no deliveries are skipped. | Kila agizo lililotumwa siku hiyo lilifika mara ya kwanza. Siku inaamuliwa baada ya siku inayofuata kuisha, ili maagizo yaliyo njiani yafike. Siku zisizo na usafirishaji zinarukwa. |  |  | `adminProgress.records.kinds.deliveries.help` |
| 308 | Progress → Records and streaks, streak names and help | None of your 20 best sellers ran out that day. | Hakuna kati ya bidhaa zako 20 zinazouzwa zaidi iliyoisha siku hiyo. |  |  | `adminProgress.records.kinds.stock.help` |
| 309 | Progress → Records and streaks | Records and streaks | Rekodi na mifululizo |  |  | `adminProgress.records.title` |
| 310 | Progress → Records and streaks | Records start after 4 clean weeks. | Rekodi zinaanza baada ya wiki 4 safi. |  |  | `adminProgress.records.waitingTitle` |
| 311 | Progress → Records and streaks | Best week | Wiki bora kuliko zote |  |  | `adminProgress.records.bestWeek` |
| 312 | Progress → Records and streaks | Best day | Siku bora kuliko zote |  |  | `adminProgress.records.bestDay` |
| 313 | Progress → Records and streaks | New record! | Rekodi mpya! |  |  | `adminProgress.records.newRecord` |
| 314 | Progress → Records and streaks | No week with enough data yet | Bado hakuna wiki yenye data ya kutosha |  |  | `adminProgress.records.noWeek` |
| 315 | Progress → Records and streaks | No day with enough data yet | Bado hakuna siku yenye data ya kutosha |  |  | `adminProgress.records.noDay` |
| 316 | Progress → Records and streaks | Streaks | Mifululizo |  |  | `adminProgress.records.streaks` |
| 317 | Progress → Records and streaks | Now | Sasa |  |  | `adminProgress.records.now` |
| 318 | Progress → Records and streaks | Longest | Mrefu zaidi |  |  | `adminProgress.records.longest` |
| 319 | Progress → Records and streaks | Your longest so far | Mfululizo wako mrefu zaidi hadi sasa |  |  | `adminProgress.records.longestNow` |
| 320 | Progress → Records and streaks | None right now | Hakuna kwa sasa |  |  | `adminProgress.records.noneNow` |
| 321 | Progress → Records and streaks | None yet | Bado hakuna |  |  | `adminProgress.records.noneYet` |

<a id="service"></a>

## Progress page: Deliveries by zone and reason (35)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 322 | Progress → Deliveries by zone and reason | Trip time (median) | Muda wa safari (wastani wa kati) | **Muda wa safari (muda wa kati)** — "Wastani" means average; the median is "muda wa kati" on Order speed. |  | `adminProgress.service.trip` |
| 323 | Progress → Deliveries by zone and reason | Fewer than 10 deliveries to time | Safari chini ya 10 za kupima muda | **Chini ya safari 10 zilizopimwa muda** — Current word order reads oddly. |  | `adminProgress.service.noTrip` |
| 324 ⚑ | Progress → Deliveries by zone and reason | Deliveries by zone and reason | Usafirishaji kwa eneo na aina ya tatizo |  |  | `adminProgress.service.title` |
| 325 ⚑ | Progress → Deliveries by zone and reason | By reason | Kwa aina ya tatizo |  |  | `adminProgress.service.byReason` |
| 326 ⚑ | Progress → Deliveries by zone and reason | Reason | Aina ya tatizo |  |  | `adminProgress.service.reason` |
| 327 | Progress → Deliveries by zone and reason | Week of {date}. Every failed attempt counts, retries included. | Wiki inayoanza {date}. Kila jaribio lililoshindikana linahesabiwa, pamoja na yaliyotumwa tena. |  |  | `adminProgress.service.intro` |
| 328 | Progress → Deliveries by zone and reason | {count} of {sent} order sent out | {count} kati ya agizo {sent} lililotumwa |  |  | `adminProgress.service.sentOne` |
| 329 | Progress → Deliveries by zone and reason | {count} of {sent} orders sent out | {count} kati ya maagizo {sent} yaliyotumwa |  |  | `adminProgress.service.sentMany` |
| 330 | Progress → Deliveries by zone and reason | Sent again {count} times | Imetumwa tena mara {count} |  |  | `adminProgress.service.retriesMany` |
| 331 | Progress → Deliveries by zone and reason | Items not returned: {count} | Bidhaa hazikurudishwa: {count} |  |  | `adminProgress.service.notReturned` |
| 332 | Progress → Deliveries by zone and reason | of {sent} | kati ya {sent} |  |  | `adminProgress.service.ofSent` |
| 333 | Progress → Deliveries by zone and reason | No orders first sent out this week | Hakuna agizo lililotumwa kwa mara ya kwanza wiki hii |  |  | `adminProgress.service.noneSent` |
| 334 | Progress → Deliveries by zone and reason | {reason}: {count} | {reason}: mara {count} |  |  | `adminProgress.service.zoneReason` |
| 335 | Progress → Deliveries by zone and reason | {count} of {total} | {count} kati ya {total} |  |  | `adminProgress.service.shareOf` |
| 336 | Progress → Deliveries by zone and reason | No failed attempts this week. | Hakuna jaribio lililoshindikana wiki hii. |  |  | `adminProgress.service.noFailures` |
| 337 | Progress → Deliveries by zone and reason | A zone gets a percentage and a verdict only once 20 or more orders were sent out in the week; until then it shows counts. Reasons the shop's list does not recognise are counted as Other. | Eneo linapata asilimia na uamuzi pale tu maagizo 20 au zaidi yalipotumwa katika wiki; kabla ya hapo linaonyesha idadi tu. Matatizo ambayo orodha ya duka haiyatambui yanahesabiwa kama Nyingine. |  |  | `adminProgress.service.rule` |
| 338 | Progress → Deliveries by zone and reason | Show all {count} zones | Onyesha maeneo yote {count} |  |  | `adminProgress.service.showAll` |
| 339 | Progress → Deliveries by zone and reason | No failed attempts | Hakuna jaribio lililoshindikana |  |  | `adminProgress.service.failedNone` |
| 340 | Progress → Deliveries by zone and reason | failed attempt | jaribio lililoshindikana |  |  | `adminProgress.service.failedOne` |
| 341 | Progress → Deliveries by zone and reason | failed attempts | majaribio yaliyoshindikana |  |  | `adminProgress.service.failedMany` |
| 342 | Progress → Deliveries by zone and reason | delivery attempt | jaribio la kufikisha |  |  | `adminProgress.service.attemptsOne` |
| 343 | Progress → Deliveries by zone and reason | delivery attempts | majaribio ya kufikisha |  |  | `adminProgress.service.attemptsMany` |
| 344 | Progress → Deliveries by zone and reason | Sent again once | Imetumwa tena mara moja |  |  | `adminProgress.service.retriesOne` |
| 345 | Progress → Deliveries by zone and reason | Show deliveries | Onyesha usafirishaji |  |  | `adminProgress.service.view` |
| 346 | Progress → Deliveries by zone and reason | By zone | Kwa eneo |  |  | `adminProgress.service.byZone` |
| 347 | Progress → Deliveries by zone and reason | Zone | Eneo |  |  | `adminProgress.service.zone` |
| 348 | Progress → Deliveries by zone and reason | Sent out | Yaliyotumwa |  |  | `adminProgress.service.sent` |
| 349 | Progress → Deliveries by zone and reason | Failed attempts | Majaribio yaliyoshindikana |  |  | `adminProgress.service.failedCol` |
| 350 | Progress → Deliveries by zone and reason | Verdict | Uamuzi |  |  | `adminProgress.service.verdict` |
| 351 | Progress → Deliveries by zone and reason | Share of failed attempts | Sehemu ya majaribio yaliyoshindikana |  |  | `adminProgress.service.share` |
| 352 | Progress → Deliveries by zone and reason | Items not returned | Bidhaa hazikurudishwa |  |  | `adminProgress.service.notReturnedCol` |
| 353 | Progress → Deliveries by zone and reason | No delivery zone | Hakuna eneo la usafirishaji |  |  | `adminProgress.service.noZone` |
| 354 | Progress → Deliveries by zone and reason | Counts only | Idadi tu |  |  | `adminProgress.service.countsOnly` |
| 355 | Progress → Deliveries by zone and reason | No orders were sent out this week. | Hakuna agizo lililotumwa wiki hii. |  |  | `adminProgress.service.noDeliveries` |
| 356 | Progress → Deliveries by zone and reason | Show fewer zones | Onyesha maeneo machache |  |  | `adminProgress.service.showFewer` |

<a id="goals"></a>

## Goals (Progress page and Overview) (45)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 357 | Progress → Goals panel (also Overview) | As of {date} | Hadi {date} | **Kufikia {date}** — "Hadi {date}" reads as "until {date}". |  | `adminGoals.asOf` |
| 358 ⚑ | Progress → Goals panel (also Overview) | On pace | Uko kwenye mwendo | **Unaenda sawa na lengo** — "Uko kwenye mwendo" is unclear on its own. |  | `adminGoals.onPace` |
| 359 | Progress → Goals panel (also Overview) | Too early to tell | Bado ni mapema kujua | **Bado ni mapema kusema** — Match the Progress verdict "Bado ni mapema kusema". |  | `adminGoals.early` |
| 360 ⚑ | Progress → Goals panel (also Overview) | {n} more per day for {d} days | Siku {d} zimebaki, zinahitajika {n} zaidi kila siku | **Zimebaki siku {d}: {n} zaidi kila siku** — "Zinahitajika" fixes one noun class; goals count orders (yanahitajika) or minutes. Dropping the verb avoids a wrong agreement. |  | `adminGoals.daily` |
| 361 ⚑ | Progress → Goals panel (also Overview) | {n} more by tomorrow | Zinahitajika {n} zaidi kufikia kesho | **{n} zaidi kufikia kesho** — Same agreement problem as the daily line. |  | `adminGoals.tomorrow` |
| 362 ⚑ | Progress → Goals panel (also Overview) | {n} more today | Zinahitajika {n} zaidi leo | **{n} zaidi leo** — Same agreement problem as the daily line. |  | `adminGoals.today` |
| 363 ⚑ | Progress → Goals panel (also Overview) | Ahead | Uko mbele ya lengo |  |  | `adminGoals.ahead` |
| 364 ⚑ | Progress → Goals panel (also Overview) | Behind | Uko nyuma ya lengo |  |  | `adminGoals.behind` |
| 365 ⚑ | Progress → Goals panel (also Overview) | Shorter is better | Muda mfupi ni bora |  |  | `adminGoals.lower` |
| 366 ⚑ | Progress → Goals panel (also Overview) | 10% less time than usual, rounded | Muda mfupi kwa 10% kuliko kawaida, baada ya kuzungusha namba |  |  | `adminGoals.faster` |
| 367 | Progress → Goals panel (also Overview) | Start with completed orders per month and time to confirm. | Anza na maagizo yaliyokamilika kwa mwezi na muda wa kuthibitisha. |  |  | `adminGoals.emptyOwner` |
| 368 | Progress → Goals panel (also Overview) | Goals will appear here once the Owner sets them. | Malengo yataonekana hapa baada ya Mmiliki kuyaweka. |  |  | `adminGoals.emptyStaff` |
| 369 | Progress → Goals panel (also Overview) | Starts {date} | Linaanza {date} |  |  | `adminGoals.scheduled` |
| 370 | Progress → Goals panel (also Overview) | Expected so far {value} | Iliyotarajiwa hadi sasa {value} |  |  | `adminGoals.expected` |
| 371 | Progress → Goals panel (also Overview) | Repeats until changed. Earlier goals stay in the Activity Log. | Linarudiwa hadi libadilishwe. Malengo ya awali hubaki kwenye Kumbukumbu ya Shughuli. |  |  | `adminGoals.repeat` |
| 372 | Progress → Goals panel (also Overview) | 10% above typical, rounded | Zaidi ya kawaida kwa 10%, baada ya kuzungusha namba |  |  | `adminGoals.increase` |
| 373 | Progress → Goals panel (also Overview) | Use {value} | Tumia {value} |  |  | `adminGoals.use` |
| 374 | Progress → Goals panel (also Overview) | A suggestion needs at least two full weeks with a measurable result. | Pendekezo linahitaji angalau wiki mbili kamili zenye matokeo yanayopimika. |  |  | `adminGoals.needWeeks` |
| 375 | Progress → Goals panel (also Overview) | A suggestion needs three full months with a measurable result. | Pendekezo linahitaji miezi mitatu kamili yenye matokeo yanayopimika. |  |  | `adminGoals.needMonths` |
| 376 | Progress → Goals panel (also Overview) | Enter a positive whole number up to 2,147,483,647. | Weka namba nzima kuanzia 1 hadi 2,147,483,647. |  |  | `adminGoals.invalid` |
| 377 | Progress → Goals panel (also Overview) | Enter 0.01 to 100, with up to two decimal places. | Weka namba kati ya 0.01 na 100 yenye desimali zisizozidi mbili. |  |  | `adminGoals.invalidRate` |
| 378 | Progress → Goals panel (also Overview) | Couldn’t save. Your target is still here. | Imeshindikana kuhifadhi. Lengo lako bado lipo hapa. |  |  | `adminGoals.failed` |
| 379 | Progress → Goals panel (also Overview) | Based on typical weekdays | Kulingana na mwenendo wa kila siku ya wiki |  |  | `adminGoals.weighted` |
| 380 | Progress → Goals panel (also Overview) | Goals | Malengo |  |  | `adminGoals.title` |
| 381 | Progress → Goals panel (also Overview) | Set a goal | Weka lengo |  |  | `adminGoals.set` |
| 382 | Progress → Goals panel (also Overview) | No goals yet | Bado hakuna malengo |  |  | `adminGoals.empty` |
| 383 | Progress → Goals panel (also Overview) | Couldn’t load goals. | Imeshindikana kupakia malengo. |  |  | `adminGoals.failedRead` |
| 384 | Progress → Goals panel (also Overview) | Goal reached | Lengo limefikiwa |  |  | `adminGoals.reached` |
| 385 | Progress → Goals panel (also Overview) | Not enough tracked data | Hakuna data ya kutosha iliyorekodiwa |  |  | `adminGoals.unknown` |
| 386 | Progress → Goals panel (also Overview) | Higher is better | Kiwango kikubwa ni bora |  |  | `adminGoals.higher` |
| 387 | Progress → Goals panel (also Overview) | Goal | Lengo |  |  | `adminGoals.goal` |
| 388 | Progress → Goals panel (also Overview) | Monthly | Kila mwezi |  |  | `adminGoals.month` |
| 389 | Progress → Goals panel (also Overview) | Weekly | Kila wiki |  |  | `adminGoals.week` |
| 390 | Progress → Goals panel (also Overview) | How often | Mara ngapi |  |  | `adminGoals.period` |
| 391 | Progress → Goals panel (also Overview) | Measure | Kipimo |  |  | `adminGoals.metric` |
| 392 | Progress → Goals panel (also Overview) | First period | Kipindi cha kwanza |  |  | `adminGoals.starts` |
| 393 | Progress → Goals panel (also Overview) | Target | Lengo |  |  | `adminGoals.target` |
| 394 | Progress → Goals panel (also Overview) | Minutes or less | Dakika au chini |  |  | `adminGoals.minutes` |
| 395 | Progress → Goals panel (also Overview) | Suggested goal | Lengo lililopendekezwa |  |  | `adminGoals.suggestion` |
| 396 | Progress → Goals panel (also Overview) | Save goal | Hifadhi lengo |  |  | `adminGoals.save` |
| 397 | Progress → Goals panel (also Overview) | Goal saved | Lengo limehifadhiwa |  |  | `adminGoals.saved` |
| 398 | Progress → Goals panel (also Overview) | Done | Imekamilika |  |  | `adminGoals.done` |
| 399 | Progress → Goals panel (also Overview) | Only the Owner can set goals. | Mmiliki pekee anaweza kuweka malengo. |  |  | `adminGoals.forbidden` |
| 400 | Progress → Goals panel (also Overview) | Try again | Jaribu tena |  |  | `adminGoals.retry` |
| 401 | Progress → Goals panel (also Overview) | Based on elapsed time | Kulingana na muda uliopita |  |  | `adminGoals.straight` |

<a id="speed"></a>

## Progress page: Order speed (26)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 402 ⚑ | Progress → Order speed | Confirmation uses elapsed time for orders placed while open. Other orders have until the end of the first hour of trading after placement. We count them once that deadline passes. | Muda wa kuthibitisha unahusu maagizo yaliyowekwa duka likiwa wazi. Maagizo mengine yana hadi mwisho wa saa ya kwanza ya kazi baada ya kuwekwa. Tunayahesabu muda huo ukiisha. | **Kwa maagizo yaliyowekwa duka likiwa wazi, tunapima muda halisi uliopita. Maagizo mengine yana hadi mwisho wa saa ya kwanza baada ya duka kufunguliwa tena. Tunayahesabu muda huo ukiisha.** — "Saa ya kwanza ya kazi baada ya kuwekwa" can read as the first hour after the order was placed. |  | `adminSpeed.clock` |
| 403 ⚑ | Progress → Order speed | Confirmed by the end of the first open hour | Yaliyothibitishwa ndani ya saa ya kwanza ya kazi | **Yaliyothibitishwa ndani ya saa ya kwanza baada ya kufungua** — Clearer that the hour starts when the shop opens. |  | `adminSpeed.within` |
| 404 ⚑ | Progress → Order speed | 80% within | 80% ndani ya |  |  | `adminSpeed.most` |
| 405 ⚑ | Progress → Order speed | Median is the middle time. The second line shows the 80th percentile. Shorter is faster. | Muda wa kati ni thamani ya katikati. Mstari wa pili unaonyesha muda ambao asilimia 80 ya maagizo hayakuzidi. Muda mfupi ni bora. |  |  | `adminSpeed.what` |
| 406 | Progress → Order speed | Preparation runs from confirmation to preparing, dispatch from preparing to dispatch, delivery from dispatch to paid completion and total from placement to paid completion. | Maandalizi huanzia uthibitisho hadi kuanza kuandaa, utumaji tangu kuanza kuandaa hadi kutuma, na ufikishaji tangu kutuma hadi kukamilisha na kulipa. Jumla huanzia agizo lilipowekwa hadi kukamilika na kulipwa. |  |  | `adminSpeed.steps` |
| 407 | Progress → Order speed | Open dots mark partial weeks. Gaps mean no measured time. We need 10 orders per period to judge the median and 30 due orders to show an after-hours percentage. Demo orders are excluded. | Nukta tupu ni wiki zisizokamilika. Pengo linamaanisha muda haukupimwa. Tunahitaji maagizo 10 kwa kila kipindi ili kutathmini muda wa kati na maagizo 30 yaliyofikia muda wa mwisho ili kuonyesha asilimia ya nje ya saa za kazi. Maagizo ya majaribio hayahesabiwi. |  |  | `adminSpeed.rules` |
| 408 | Progress → Order speed | {hits} of {due} | {hits} kati ya {due} |  |  | `adminSpeed.summary` |
| 409 | Progress → Order speed | Order speed | Kasi ya kuhudumia maagizo |  |  | `adminSpeed.title` |
| 410 | Progress → Order speed | 8 weeks | Wiki 8 |  |  | `adminSpeed.span` |
| 411 | Progress → Order speed | Order stage | Hatua ya agizo |  |  | `adminSpeed.stage` |
| 412 | Progress → Order speed | Confirm | Thibitisha |  |  | `adminSpeed.confirm` |
| 413 | Progress → Order speed | Prepare | Andaa |  |  | `adminSpeed.prepare` |
| 414 | Progress → Order speed | Dispatch | Tuma |  |  | `adminSpeed.dispatch` |
| 415 | Progress → Order speed | Deliver | Fikisha |  |  | `adminSpeed.deliver` |
| 416 | Progress → Order speed | Total | Jumla |  |  | `adminSpeed.total` |
| 417 | Progress → Order speed | Median | Muda wa kati |  |  | `adminSpeed.median` |
| 418 | Progress → Order speed | Orders | Maagizo |  |  | `adminSpeed.sample` |
| 419 | Progress → Order speed | Minutes | Dakika |  |  | `adminSpeed.mins` |
| 420 | Progress → Order speed | Outside opening hours | Nje ya saa za kazi |  |  | `adminSpeed.outside` |
| 421 | Progress → Order speed | Awaiting deadline | Yanayosubiri muda wa mwisho |  |  | `adminSpeed.waiting` |
| 422 | Progress → Order speed | No orders outside opening hours | Hakuna maagizo nje ya saa za kazi |  |  | `adminSpeed.none` |
| 423 | Progress → Order speed | No times recorded for this stage | Hakuna muda uliorekodiwa kwa hatua hii |  |  | `adminSpeed.empty` |
| 424 | Progress → Order speed | How this is counted | Jinsi tunavyohesabu |  |  | `adminSpeed.how` |
| 425 | Progress → Order speed | Median for the selected week | Muda wa kati kwa wiki iliyochaguliwa |  |  | `adminSpeed.comparison` |
| 426 | Progress → Order speed | Order speed is unavailable. | Kasi ya kuhudumia maagizo haipatikani. |  |  | `adminSpeed.failed` |
| 427 | Progress → Order speed | None due yet | Bado muda haujafika |  |  | `adminSpeed.noDue` |

<a id="hours"></a>

## Store Settings: Opening hours (16)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 428 | Store Settings → Hours tab | An earlier closing time means the next day. | Saa ya kufunga ikiwa mapema zaidi, duka hufungwa siku inayofuata. | **Saa ya kufunga ikiwa kabla ya saa ya kufungua, inahesabiwa kuwa siku inayofuata.** — "Mapema zaidi" does not say earlier than what. |  | `adminSpeed.next` |
| 429 | Store Settings → Hours tab | These hours apply to past and future confirmations and waiting-order alerts in Tanzania time. | Saa hizi zinatumika kwa uthibitisho wa zamani na ujao na arifa za maagizo yanayosubiri kwa saa za Tanzania. |  |  | `adminSpeed.note` |
| 430 | Store Settings → Hours tab | Open at least one day and check for equal, missing or overlapping times. | Fungua angalau siku moja na uhakiki saa zinazofanana, zinazokosekana au zinazoingiliana. |  |  | `adminSpeed.invalid` |
| 431 | Store Settings → Hours tab | Settings changed. Reload before editing. | Mipangilio imebadilika. Pakia upya kabla ya kubadili. |  |  | `adminSpeed.conflict` |
| 432 | Store Settings → Hours tab | Couldn’t save hours. Try again. | Imeshindikana kuhifadhi saa. Jaribu tena. |  |  | `adminSpeed.saveFailed` |
| 433 | Store Settings → Hours tab | Opening hours | Saa za kazi |  |  | `adminSpeed.hours` |
| 434 | Store Settings → Hours tab | Hours | Saa |  |  | `adminSpeed.tab` |
| 435 | Store Settings → Hours tab | Open | Wazi |  |  | `adminSpeed.open` |
| 436 | Store Settings → Hours tab | Closed | Imefungwa |  |  | `adminSpeed.closed` |
| 437 | Store Settings → Hours tab | Opens | Hufungua |  |  | `adminSpeed.from` |
| 438 | Store Settings → Hours tab | Closes | Hufunga |  |  | `adminSpeed.to` |
| 439 | Store Settings → Hours tab | Edit hours | Badili saa |  |  | `adminSpeed.edit` |
| 440 | Store Settings → Hours tab | Save hours | Hifadhi saa |  |  | `adminSpeed.save` |
| 441 | Store Settings → Hours tab | Opening hours saved | Saa za kazi zimehifadhiwa |  |  | `adminSpeed.saved` |
| 442 | Store Settings → Hours tab | Opening hours are unavailable. | Saa za kazi hazipatikani. |  |  | `adminSpeed.missing` |
| 443 | Store Settings → Hours tab | Day | Siku |  |  | `adminSpeed.day` |

<a id="reorder"></a>

## Reports: Reorder list and its settings (55)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 444 | Reports → Reorder list | Stocked | Zipo stoo | **Akiba inatosha** — "Stoo" is slang; the status means there is enough stock. |  | `adminReorder.stocked` |
| 445 | Reports → Reorder list | Sells/day | Kwa siku | **Mauzo kwa siku** — "Kwa siku" alone does not say what is per day. |  | `adminReorder.pace` |
| 446 | Reports → Reorder list | Default lead time · {lead} days | Muda wa kawaida wa kuleta · siku {lead} |  |  | `adminReorder.summary` |
| 447 | Reports → Reorder list | Keep {cover} days of stock | Akiba ya siku {cover} |  |  | `adminReorder.target` |
| 448 | Reports → Reorder list → lead-time settings | Leave blank to use the shop default. | Acha wazi ili kutumia muda wa kawaida wa duka. |  |  | `adminReorder.inherit` |
| 449 | Reports → Reorder list → lead-time settings | Could not save. Check the values and try again. | Imeshindikana kuhifadhi. Kagua namba kisha ujaribu tena. |  |  | `adminReorder.failed` |
| 450 | Reports → Reorder list | We couldn’t load the reorder list. Try again. | Imeshindikana kupakia orodha ya kuagiza tena. Jaribu tena. |  |  | `adminReorder.error` |
| 451 | Reports → Reorder list | Out for {n} days | Imeisha kwa siku {n} |  |  | `adminReorder.outDays` |
| 452 | Reports → Reorder list | Out of stock, no recent sales pace. | Imeisha, hakuna kasi ya mauzo ya karibuni. |  |  | `adminReorder.noPace` |
| 453 | Reports → Reorder list | Recorded views in 7 days · {n} | Mitazamo iliyorekodiwa kwa siku 7 · {n} |  |  | `adminReorder.views` |
| 454 | Reports → Reorder list | Per day in stock over the last 28 days. A 90-day estimate is marked separately. | Kasi ya mauzo kwa siku ambazo bidhaa ilikuwepo katika siku 28 zilizopita. Makadirio ya siku 90 yamewekewa alama. |  |  | `adminReorder.period` |
| 455 | Reports → Reorder list | We use completed, paid sales and count only time in stock. We need at least 5 units sold and 7 days in stock. If the product was out for all 28 days, we check 90 days. Order enough for the lead time plus your target, less what’s available. The bar shows up to 7 days of stock. | Tunatumia mauzo yaliyokamilika na kulipwa, tukihesabu muda ambao bidhaa ilikuwepo. Tunahitaji angalau bidhaa 5 zilizouzwa na siku 7 za bidhaa kuwepo. Ikiwa iliisha kwa siku zote 28, tunaangalia siku 90. Agiza kiasi cha kutosha kwa muda wa kuleta na siku za akiba, ukitoa zilizopo. Upau unaonyesha hadi siku 7 za akiba. |  |  | `adminReorder.explain` |
| 456 | Reports → Reorder list | Lead time · {n} days | Muda wa kuleta · siku {n} |  |  | `adminReorder.lead` |
| 457 | Reports → Reorder list | Show more ({n} left) | Onyesha zaidi ({n} zimebaki) |  |  | `adminReorder.more` |
| 458 | Reports → Reorder list → Slow movers | In stock for sale, first received at least 30 days ago and no sale in 30 days. | Zipo dukani, zilipokelewa kwanza angalau siku 30 zilizopita na hazijauzwa katika siku 30. |  |  | `adminReorder.slowNote` |
| 459 | Reports → Reorder list → Slow movers | Last sold {n} days ago | Ziliuzwa mara ya mwisho siku {n} zilizopita |  |  | `adminReorder.last` |
| 460 | Reports → Reorder list | Products · {n} | Bidhaa · {n} |  |  | `adminReorder.rows` |
| 461 | Reports → Reorder list | Order now | Agiza sasa |  |  | `adminReorder.orderNow` |
| 462 | Reports → Reorder list | Order soon | Agiza karibuni |  |  | `adminReorder.soon` |
| 463 | Reports → Reorder list | Urgency | Uharaka |  |  | `adminReorder.priority` |
| 464 | Reports → Reorder list | Default lead time · 1 day | Muda wa kawaida wa kuleta · siku 1 |  |  | `adminReorder.oneLead` |
| 465 | Reports → Reorder list | Keep 1 day of stock | Akiba ya siku 1 |  |  | `adminReorder.oneCover` |
| 466 | Reports → Reorder list → lead-time settings | Edit | Hariri |  |  | `adminReorder.edit` |
| 467 | Reports → Reorder list → lead-time settings | Close | Funga |  |  | `adminReorder.close` |
| 468 | Reports → Reorder list → lead-time settings | Default lead time (days) | Muda wa kawaida wa kuleta (siku) |  |  | `adminReorder.defaultLead` |
| 469 | Reports → Reorder list → lead-time settings | Stock cover (days) | Siku za akiba |  |  | `adminReorder.cover` |
| 470 | Reports → Reorder list → lead-time settings | Supplier lead time (days) | Muda wa msambazaji kuleta (siku) |  |  | `adminReorder.supplier` |
| 471 | Reports → Reorder list → lead-time settings | Save | Hifadhi |  |  | `adminReorder.save` |
| 472 | Reports → Reorder list → lead-time settings | Saved | Imehifadhiwa |  |  | `adminReorder.saved` |
| 473 | Reports → Reorder list | Product | Bidhaa |  |  | `adminReorder.product` |
| 474 | Reports → Reorder list | Left | Zilizobaki |  |  | `adminReorder.left` |
| 475 | Reports → Reorder list | Runs out | Itaisha |  |  | `adminReorder.runsOut` |
| 476 | Reports → Reorder list | Order by | Agiza kabla ya |  |  | `adminReorder.orderBy` |
| 477 | Reports → Reorder list | Suggest | Agiza |  |  | `adminReorder.suggest` |
| 478 | Reports → Reorder list | Today | Leo |  |  | `adminReorder.today` |
| 479 | Reports → Reorder list | Now | Sasa |  |  | `adminReorder.now` |
| 480 | Reports → Reorder list | Out of stock | Imeisha |  |  | `adminReorder.out` |
| 481 | Reports → Reorder list | Out for 1 day | Imeisha kwa siku 1 |  |  | `adminReorder.outOne` |
| 482 | Reports → Reorder list | Not enough sales yet to forecast. | Mauzo bado hayatoshi kufanya makadirio. |  |  | `adminReorder.unsure` |
| 483 | Reports → Reorder list | No stock record | Hakuna rekodi ya bidhaa ghalani |  |  | `adminReorder.noStock` |
| 484 | Reports → Reorder list | 90 days | Siku 90 |  |  | `adminReorder.long` |
| 485 | Reports → Reorder list | How estimates work | Jinsi tunavyokadiria |  |  | `adminReorder.method` |
| 486 | Reports → Reorder list | Lead time · 1 day | Muda wa kuleta · siku 1 |  |  | `adminReorder.oneDay` |
| 487 | Reports → Reorder list | Product or SKU | Tafuta bidhaa au SKU |  |  | `adminReorder.search` |
| 488 | Reports → Reorder list | No products yet | Bado hakuna bidhaa |  |  | `adminReorder.empty` |
| 489 | Reports → Reorder list | Active products will appear here. | Bidhaa zinazouzwa zitaonekana hapa. |  |  | `adminReorder.emptyBody` |
| 490 | Reports → Reorder list | No matching products | Hakuna bidhaa zinazolingana |  |  | `adminReorder.none` |
| 491 | Reports → Reorder list | Try another name or SKU. | Jaribu jina au SKU nyingine. |  |  | `adminReorder.noneBody` |
| 492 | Reports → Reorder list | Clear search | Futa utafutaji |  |  | `adminReorder.clear` |
| 493 | Reports → Reorder list → Slow movers | Slow movers | Bidhaa zinazokwenda polepole |  |  | `adminReorder.slow` |
| 494 | Reports → Reorder list → Slow movers | No recorded sale | Hakuna mauzo yaliyorekodiwa |  |  | `adminReorder.never` |
| 495 | Reports → Reorder list → Slow movers | Stock at cost | Thamani ya akiba kwa gharama |  |  | `adminReorder.value` |
| 496 | Reports → Reorder list → Slow movers | Cost missing | Gharama haijawekwa |  |  | `adminReorder.unknown` |
| 497 | More menu → Reorder list link | Reorder list | Orodha ya kuagiza tena |  |  | `admin.more.items.reorder.label` |
| 498 | More menu → Reorder list link | When will stock run out and how much should you order? | Bidhaa zitaisha lini na uagize ngapi? |  |  | `admin.more.items.reorder.hint` |

<a id="rhythm"></a>

## Reports: Regular customers (52)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 499 | Reports → Regular customers | Too early to tell | Bado ni mapema kujua | **Bado ni mapema kusema** — Match the Progress verdict. |  | `adminRhythm.unknown` |
| 500 ⚑ | Reports → Regular customers | Checkout doesn’t ask for reminder consent yet. Most customers won’t have a WhatsApp button. Only customers who have agreed can be contacted here. | Wakati wa kuagiza, wateja bado hawaombwi ruhusa ya kutumiwa vikumbusho. Wengi hawataonyeshwa kitufe cha WhatsApp. Hapa unaweza kuwasiliana tu na waliokubali. |  |  | `adminRhythm.notice` |
| 501 ⚑ | Reports → Regular customers | We group completed, paid orders by phone number and exclude demos. A customer is due when the time since their last order reaches 125% of their usual interval. For three or more orders we use their median gap. For two orders we use the category’s median after 20 repeat purchases. Shared or changed numbers can affect estimates. | Tunapanga maagizo yaliyolipwa na kukamilika kwa namba ya simu na kuondoa maagizo ya majaribio. Mteja anatarajiwa kununua tena muda tangu agizo la mwisho unapofikia asilimia 125 ya muda wake wa kawaida. Kwa maagizo matatu au zaidi tunatumia muda wa kati wa mteja. Kwa maagizo mawili tunatumia muda wa kati wa kundi baada ya manunuzi 20 ya kurudia. Namba zinazotumiwa na watu kadhaa au zilizobadilishwa zinaweza kuathiri makadirio. |  |  | `adminRhythm.method` |
| 502 ⚑ | Reports → Regular customers | Usually every | Kila baada ya |  |  | `adminRhythm.usual` |
| 503 ⚑ | Reports → Regular customers | Agreed to WhatsApp reminders | Amekubali kupokea vikumbusho vya WhatsApp |  |  | `adminRhythm.consent` |
| 504 ⚑ | Reports → Regular customers | No consent | Hajatoa ruhusa |  |  | `adminRhythm.noConsent` |
| 505 ⚑ | Reports → Regular customers | Overdue | Muda umepita |  |  | `adminRhythm.overdue` |
| 506 | Reports → Regular customers | Typical ({n} weeks) | Kawaida (wiki {n}) |  |  | `adminRhythm.typical` |
| 507 | Reports → Regular customers | Estimates appear after 20 repeat purchases in a category. | Makadirio huonekana baada ya manunuzi 20 ya kurudia katika kundi moja. |  |  | `adminRhythm.shortSample` |
| 508 | Reports → Regular customers | Message {name} on WhatsApp | Mtumie {name} ujumbe wa WhatsApp |  |  | `adminRhythm.message` |
| 509 | Reports → Regular customers | Due {date} | Anatarajiwa {date} |  |  | `adminRhythm.later` |
| 510 | Reports → Regular customers | {n} days | Siku {n} |  |  | `adminRhythm.days` |
| 511 | Reports → Regular customers | {n} days ago | Siku {n} zilizopita |  |  | `adminRhythm.ago` |
| 512 | Reports → Regular customers | Customers appear after their second paid, completed order. | Wateja huonekana baada ya agizo lao la pili kulipwa na kukamilika. |  |  | `adminRhythm.emptyBody` |
| 513 | Reports → Regular customers | See all regular customers to check upcoming dates or missing estimates. | Angalia wateja wote wa kudumu ili kuona tarehe zijazo au makadirio yanayokosekana. |  |  | `adminRhythm.noneBody` |
| 514 | Reports → Regular customers | Couldn’t load regular customers. Please try again. | Imeshindikana kupakia wateja wa kudumu. Tafadhali jaribu tena. |  |  | `adminRhythm.unavailable` |
| 515 | Reports → Regular customers | Page {n} of {total} | Ukurasa wa {n} kati ya {total} |  |  | `adminRhythm.page` |
| 516 | Reports → Regular customers | Due now: due today or overdue. Due soon: past their usual interval, inside the extra 25% we wait before calling them due. Later: everyone else, including customers whose timing is too early to tell. | Wanatarajiwa sasa: leo au muda umepita. Wanatarajiwa karibuni: wamepita muda wao wa kawaida, ndani ya asilimia 25 ya ziada tunayosubiri kabla ya kusema wanatarajiwa. Baadaye: wengine wote, wakiwemo wale ambao bado ni mapema kujua. |  |  | `adminRhythm.lanesHow` |
| 517 | Reports → Regular customers | Try another name or phone number, or clear the filters. | Jaribu jina au namba nyingine ya simu, au ondoa vichujio. |  |  | `adminRhythm.noMatchBody` |
| 518 | Reports → Regular customers | Regular customers | Wateja wa kudumu |  |  | `adminRhythm.title` |
| 519 | Reports → Regular customers | Orders from returning buyers | Maagizo ya wateja waliorejea |  |  | `adminRhythm.share` |
| 520 | Reports → Regular customers | All paid, completed orders | Maagizo yote yaliyolipwa na kukamilika |  |  | `adminRhythm.allTime` |
| 521 | Reports → Regular customers | Last week | Wiki iliyopita |  |  | `adminRhythm.lastWeek` |
| 522 | Reports → Regular customers | Typical reorder interval | Muda wa kawaida kati ya maagizo |  |  | `adminRhythm.categories` |
| 523 | Reports → Regular customers | Waiting for 20 repeat purchases | Tunasubiri manunuzi 20 ya kurudia |  |  | `adminRhythm.waiting` |
| 524 | Reports → Regular customers | Who is due? | Nani anatarajiwa kununua tena? |  |  | `adminRhythm.how` |
| 525 | Reports → Regular customers | Due to reorder | Wanaotarajiwa kununua tena |  |  | `adminRhythm.dueList` |
| 526 | Reports → Regular customers | All regular customers | Wateja wote wa kudumu |  |  | `adminRhythm.all` |
| 527 | Reports → Regular customers | Customer | Mteja |  |  | `adminRhythm.customer` |
| 528 | Reports → Regular customers | Orders | Maagizo |  |  | `adminRhythm.orders` |
| 529 | Reports → Regular customers | Spent including delivery | Jumla pamoja na usafirishaji |  |  | `adminRhythm.spend` |
| 530 | Reports → Regular customers | Category estimate | Makadirio ya kundi |  |  | `adminRhythm.categoryEstimate` |
| 531 | Reports → Regular customers | Last order | Agizo la mwisho |  |  | `adminRhythm.last` |
| 532 | Reports → Regular customers | Usually buys | Bidhaa za kawaida |  |  | `adminRhythm.buys` |
| 533 | Reports → Regular customers | Contact | Mawasiliano |  |  | `adminRhythm.contact` |
| 534 | Reports → Regular customers | Due today | Anatarajiwa leo |  |  | `adminRhythm.due` |
| 535 | Reports → Regular customers | 1 day | Siku 1 |  |  | `adminRhythm.oneDay` |
| 536 | Reports → Regular customers | Yesterday | Jana |  |  | `adminRhythm.yesterday` |
| 537 | Reports → Regular customers | Today | Leo |  |  | `adminRhythm.today` |
| 538 | Reports → Regular customers | No regular customers yet | Bado hakuna wateja wa kudumu |  |  | `adminRhythm.empty` |
| 539 | Reports → Regular customers | Nobody is due yet | Bado hakuna anayetarajiwa kununua tena |  |  | `adminRhythm.none` |
| 540 | Reports → Regular customers | Next | Unaofuata |  |  | `adminRhythm.next` |
| 541 | Reports → Regular customers | Previous | Uliotangulia |  |  | `adminRhythm.previous` |
| 542 | Reports → Regular customers | All | Wote |  |  | `adminRhythm.everyone` |
| 543 | Reports → Regular customers | Due now | Wanatarajiwa sasa |  |  | `adminRhythm.now` |
| 544 | Reports → Regular customers | Due soon | Wanatarajiwa karibuni |  |  | `adminRhythm.soon` |
| 545 | Reports → Regular customers | Later | Baadaye |  |  | `adminRhythm.laterLane` |
| 546 | Reports → Regular customers | Reorder timing | Muda wa kununua tena |  |  | `adminRhythm.timing` |
| 547 | Reports → Regular customers | Most overdue first | Waliochelewa zaidi kwanza |  |  | `adminRhythm.sortDue` |
| 548 | Reports → Regular customers | Latest order first | Agizo la karibuni kwanza |  |  | `adminRhythm.sortRecent` |
| 549 | Reports → Regular customers | Customer name or phone | Jina la mteja au simu |  |  | `adminRhythm.search` |
| 550 | Reports → Regular customers | No regular customers match | Hakuna mteja wa kudumu anayelingana |  |  | `adminRhythm.noMatch` |

<a id="journey"></a>

## Website Journey (87)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 551 | Website Journey → Where visitors leave, page names | Checkout | Malipo | **Kamilisha Agizo** — The page's own title on the website; in this list of page names it cannot be mistaken for finishing an order. |  | `journey.exitPages./checkout` |
| 552 | Website Journey → Products → Opportunities, flags and How this is counted | Those views count once clean counting has started. | Mitazamo hiyo huhesabiwa baada ya uhesabuji safi kuanza. | **Mitazamo hiyo huhesabiwa baada ya hesabu safi kuanza.** — Progress calls this "hesabu safi", not "uhesabuji safi". |  | `journey.opportunities.rules.cleanPending` |
| 553 | Website Journey → Products → Opportunities, flags and How this is counted | For the first two, check the photo, the price against similar items, the description in both languages and the pack size. For the third, receive stock. | Kwa mbili za kwanza, angalia picha, bei ukilinganisha na bidhaa zinazofanana, maelezo kwa lugha zote mbili na ukubwa wa kifurushi. Kwa ya tatu, pokea mzigo. | **Kwa mbili za kwanza, angalia picha, bei ukilinganisha na bidhaa zinazofanana, maelezo kwa lugha zote mbili na ukubwa wa kifurushi. Kwa ya tatu, pokea akiba.** — The stock button everywhere else says "Pokea akiba", not "pokea mzigo". |  | `journey.opportunities.rules.check` |
| 554 ⚑ | Website Journey → names of the places a tagged link is posted | WhatsApp chat | Gumzo la WhatsApp |  |  | `journey.campaigns.wa-chat` |
| 555 ⚑ | Website Journey → names of the places a tagged link is posted | Order messages | Ujumbe wa maagizo |  |  | `journey.campaigns.wa-order` |
| 556 ⚑ | Website Journey → names of the places a tagged link is posted | Instagram bio | Wasifu wa Instagram |  |  | `journey.campaigns.instagram-bio` |
| 557 ⚑ | Website Journey → names of the places a tagged link is posted | Instagram post | Chapisho la Instagram |  |  | `journey.campaigns.instagram-post` |
| 558 ⚑ | Website Journey → names of the places a tagged link is posted | Bag (QR) | Mfuko (QR) |  |  | `journey.campaigns.bag-qr` |
| 559 ⚑ | Website Journey → names of the places a tagged link is posted | Other places | Mahali pengine |  |  | `journey.campaigns.other` |
| 560 | Website Journey → Sessions by tagged link | No sessions began on a tagged link in this period. | Hakuna kipindi kilichoanzia kwenye kiungo maalum kwa muda huu. |  |  | `journey.noTagged` |
| 561 | Website Journey → Sessions by tagged link | Only {count} session. A rate needs at least {needed}. | Kipindi {count} tu. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateSessionsOne` |
| 562 | Website Journey → Sessions by tagged link | Only {count} sessions. A rate needs at least {needed}. | Vipindi {count} tu. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateSessionsMany` |
| 563 | Website Journey → Sessions by tagged link | No session placed an order yet. A rate needs at least {needed}. | Bado hakuna kipindi chenye agizo. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateOrdersNone` |
| 564 | Website Journey → Sessions by tagged link | Only {count} session placed an order. A rate needs at least {needed}. | Kipindi {count} tu chenye agizo. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateOrdersOne` |
| 565 | Website Journey → Sessions by tagged link | Only {count} sessions placed an order. A rate needs at least {needed}. | Vipindi {count} tu vyenye agizo. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateOrdersMany` |
| 566 | Website Journey → Sessions by tagged link | Only {count} session did not place an order. A rate needs at least {needed}. | Kipindi {count} tu kisicho na agizo. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateWithoutOne` |
| 567 | Website Journey → Sessions by tagged link | Only {count} sessions did not place an order. A rate needs at least {needed}. | Vipindi {count} tu visivyo na agizo. Asilimia inahitaji angalau {needed}. |  |  | `journey.rateWithoutMany` |
| 568 | Website Journey → Share a tracked link panel | Copy a link to post; its sessions show under Sessions by tagged link. | Nakili kiungo cha kuweka; vipindi vyake vinaonekana chini ya Vipindi kwa kiungo maalum. |  |  | `journey.share.intro` |
| 569 | Website Journey → Share a tracked link panel | Could not copy. Select the link and copy it. | Imeshindwa kunakili. Chagua kiungo na ukinakili. |  |  | `journey.share.failed` |
| 570 | Website Journey → Buying steps, Split by | No group has {sessions} sessions yet, so they are all combined under Other. | Bado hakuna kundi lenye vipindi {sessions}, kwa hiyo yote yameunganishwa chini ya Mengineyo. |  |  | `journey.splitNone` |
| 571 | Website Journey → Buying steps, Split by | Includes {groups} | Yanajumuisha {groups} |  |  | `journey.includes` |
| 572 | Website Journey → Buying steps, Split by | {count} session | Kipindi {count} |  |  | `journey.sessionsOne` |
| 573 | Website Journey → Buying steps, Split by | {count} sessions | Vipindi {count} |  |  | `journey.sessionsMany` |
| 574 | Website Journey → Buying steps, Split by | Weakest step: lower than all other sessions, by more than normal ups and downs. | Hatua dhaifu zaidi: iko chini kuliko vipindi vingine vyote, zaidi ya mabadiliko ya kawaida. |  |  | `journey.weakestHint` |
| 575 | Website Journey → Where visitors leave | No session ended without an order in this period. | Hakuna kipindi kilichoisha bila agizo kwa muda huu. |  |  | `journey.noExits` |
| 576 | Website Journey → Started checkout but did not send | Opened checkout with a cart | Walianza malipo wakiwa na bidhaa kikapuni |  |  | `journey.reachedCheckout` |
| 577 | Website Journey → Started checkout but did not send | No session opened checkout with a cart in this period. | Hakuna kipindi kilichoanza malipo kikiwa na bidhaa kikapuni kwa muda huu. |  |  | `journey.noAbandoned` |
| 578 | Website Journey → Products → Opportunities tab | Products that draw interest but don't sell. | Bidhaa zinazovutia wateja lakini haziuzwi. |  |  | `journey.opportunities.intro` |
| 579 | Website Journey → Products → Opportunities tab | Nothing needs a look in this period. | Hakuna kinachohitaji kuangaliwa kwa muda huu. |  |  | `journey.opportunities.none` |
| 580 | Website Journey → Products → Opportunities tab | Added in {added} of {viewed} viewing sessions | Iliwekwa kikapuni katika vipindi {added} kati ya {viewed} vilivyoitazama |  |  | `journey.opportunities.addedIn` |
| 581 | Website Journey → Products → Opportunities tab | Viewed {count} times in the last 7 days | Imetazamwa mara {count} katika siku 7 zilizopita |  |  | `journey.opportunities.viewsWeek` |
| 582 | Website Journey → Products → Opportunities tab | Viewed {count} times today | Imetazamwa mara {count} leo |  |  | `journey.opportunities.viewsToday` |
| 583 | Website Journey → Products → Opportunities tab | Price changed {date} | Bei ilibadilishwa {date} |  |  | `journey.opportunities.priceChanged` |
| 584 | Website Journey → Products → Opportunities, flags and How this is counted | Viewed often, rarely added: viewed in at least {sessions} sessions, and added to the cart in fewer than half as many of them as across the shop. | Inatazamwa sana, haiwekwi kikapuni: imetazamwa katika angalau vipindi {sessions}, na kuwekwa kikapuni katika chini ya nusu ya kiwango cha duka zima. |  |  | `journey.opportunities.rules.rarelyAdded` |
| 585 | Website Journey → Products → Opportunities, flags and How this is counted | Across the shop, {rate} of viewing sessions added the product in this period. | Kwa duka zima, {rate} ya vipindi vilivyotazama bidhaa viliiweka kikapuni kwa muda huu. |  |  | `journey.opportunities.rules.shopRate` |
| 586 | Website Journey → Products → Opportunities, flags and How this is counted | Often removed from cart: removed at least {removals} times, and at least {share} as often as it was added. | Inaondolewa kikapuni mara nyingi: imeondolewa angalau mara {removals}, na angalau {share} ya mara ilipowekwa. |  |  | `journey.opportunities.rules.removed` |
| 587 | Website Journey → Products → Opportunities, flags and How this is counted | Out of stock while viewed: none available now, and viewed at least {week} times in the last 7 days or {today} times today, the same rule as the Overview alert. | Imeisha lakini inatazamwa: hakuna iliyopo sasa, na imetazamwa angalau mara {week} katika siku 7 zilizopita au mara {today} leo, kanuni ileile ya tahadhari ya Muhtasari. |  |  | `journey.opportunities.rules.outOfStock` |
| 588 | Website Journey → Products → Opportunities, flags and How this is counted | Viewed counts sessions, Added and Removed count times, Bought counts units on completed, paid orders (never demo orders), and In stock is what is available now. | Walitazama huhesabu vipindi, Waliweka na Waliondoa huhesabu mara, Walinunua huhesabu idadi kwenye maagizo yaliyokamilika na kulipwa (si maagizo ya majaribio), na Zilizopo ni zinazopatikana sasa. |  |  | `journey.opportunities.rules.columns` |
| 589 | Website Journey → Products → Opportunities, flags and How this is counted | Staff devices, automated browsers and test windows are never counted, and below these numbers nothing is flagged. | Vifaa vya wafanyakazi, vivinjari vya kiotomatiki na vipindi vya majaribio havihesabiwi kamwe, na chini ya idadi hizi hakuna kinachowekewa alama. |  |  | `journey.opportunities.rules.quiet` |
| 590 | Website Journey → Sessions by tagged link | Tagged link | Kiungo maalum |  |  | `journey.taggedLink` |
| 591 | Website Journey → Sessions by tagged link | Sessions by tagged link | Vipindi kwa kiungo maalum |  |  | `journey.tagged` |
| 592 | Website Journey → Sessions by tagged link | Untagged sessions | Vipindi visivyo na kiungo maalum |  |  | `journey.untagged` |
| 593 | Website Journey → Sessions by tagged link | With an order | Vyenye agizo |  |  | `journey.withOrder` |
| 594 | Website Journey → names of the places a tagged link is posted | WhatsApp Status | WhatsApp Status |  |  | `journey.campaigns.wa-status` |
| 595 | Website Journey → names of the places a tagged link is posted | WhatsApp broadcast | Ujumbe wa WhatsApp kwa wengi |  |  | `journey.campaigns.wa-broadcast` |
| 596 | Website Journey → names of the places a tagged link is posted | TikTok | TikTok |  |  | `journey.campaigns.tiktok` |
| 597 | Website Journey → names of the places a tagged link is posted | Facebook | Facebook |  |  | `journey.campaigns.facebook` |
| 598 | Website Journey → names of the places a tagged link is posted | Flyer (QR) | Kipeperushi (QR) |  |  | `journey.campaigns.flyer-qr` |
| 599 | Website Journey → Share a tracked link panel | Share a tracked link | Shiriki kiungo maalum |  |  | `journey.share.title` |
| 600 | Website Journey → Share a tracked link panel | Where will you post it? | Utakiweka wapi? |  |  | `journey.share.place` |
| 601 | Website Journey → Share a tracked link panel | Page | Ukurasa |  |  | `journey.share.page` |
| 602 | Website Journey → Share a tracked link panel | Shop (all products) | Duka (bidhaa zote) |  |  | `journey.share.pageShop` |
| 603 | Website Journey → Share a tracked link panel | A category | Aina moja ya bidhaa |  |  | `journey.share.pageCategory` |
| 604 | Website Journey → Share a tracked link panel | A product | Bidhaa moja |  |  | `journey.share.pageProduct` |
| 605 | Website Journey → Share a tracked link panel | Category | Aina ya bidhaa |  |  | `journey.share.category` |
| 606 | Website Journey → Share a tracked link panel | Product | Bidhaa |  |  | `journey.share.product` |
| 607 | Website Journey → Share a tracked link panel | Language | Lugha |  |  | `journey.share.language` |
| 608 | Website Journey → Share a tracked link panel | Link to copy | Kiungo cha kunakili |  |  | `journey.share.link` |
| 609 | Website Journey → Share a tracked link panel | Copy link | Nakili kiungo |  |  | `journey.share.copy` |
| 610 | Website Journey → Share a tracked link panel | Copied | Kiungo kimenakiliwa |  |  | `journey.share.copied` |
| 611 | Website Journey → Buying steps, Split by | Split by | Gawanya kwa |  |  | `journey.splitBy` |
| 612 | Website Journey → Buying steps, Split by | Buying steps by source | Hatua za ununuzi kwa chanzo |  |  | `journey.splitTitles.source` |
| 613 | Website Journey → Buying steps, Split by | Buying steps by device | Hatua za ununuzi kwa kifaa |  |  | `journey.splitTitles.device` |
| 614 | Website Journey → Buying steps, Split by | Buying steps by language | Hatua za ununuzi kwa lugha |  |  | `journey.splitTitles.locale` |
| 615 | Website Journey → Buying steps, Split by | Buying steps by tagged link | Hatua za ununuzi kwa kiungo maalum |  |  | `journey.splitTitles.campaign` |
| 616 | Website Journey → Buying steps, Split by | Other | Mengineyo |  |  | `journey.otherGroups` |
| 617 | Website Journey → Buying steps, Split by | Weakest step | Hatua dhaifu zaidi |  |  | `journey.weakest` |
| 618 | Website Journey → Where visitors leave | Where visitors leave | Mahali wageni wanapoondoka |  |  | `journey.exits` |
| 619 | Website Journey → Where visitors leave, page names | Home | Mwanzo |  |  | `journey.exitPages./` |
| 620 | Website Journey → Where visitors leave, page names | Shop | Duka |  |  | `journey.exitPages./shop` |
| 621 | Website Journey → Where visitors leave, page names | Product pages | Kurasa za bidhaa |  |  | `journey.exitPages./product` |
| 622 | Website Journey → Where visitors leave, page names | Cart | Kikapu |  |  | `journey.exitPages./cart` |
| 623 | Website Journey → Where visitors leave, page names | Contact | Wasiliana |  |  | `journey.exitPages./contact` |
| 624 | Website Journey → Where visitors leave, page names | Track order | Fuatilia agizo |  |  | `journey.exitPages./track-order` |
| 625 | Website Journey → Started checkout but did not send | Started checkout but did not send | Walianza malipo lakini hawakutuma agizo |  |  | `journey.abandoned` |
| 626 | Website Journey → Started checkout but did not send | All sessions | Vipindi vyote |  |  | `journey.allSessions` |
| 627 | Website Journey → Started checkout but did not send | Did not send | Hawakutuma agizo |  |  | `journey.notSent` |
| 628 | Website Journey → Products → Opportunities tab | Top products | Bidhaa zinazoongoza |  |  | `journey.opportunities.rankings` |
| 629 | Website Journey → Products → Opportunities tab | Opportunities | Fursa |  |  | `journey.opportunities.tab` |
| 630 | Website Journey → Products → Opportunities tab | Viewed | Walitazama |  |  | `journey.opportunities.viewed` |
| 631 | Website Journey → Products → Opportunities tab | Added | Waliweka |  |  | `journey.opportunities.added` |
| 632 | Website Journey → Products → Opportunities tab | Removed | Waliondoa |  |  | `journey.opportunities.removed` |
| 633 | Website Journey → Products → Opportunities tab | Bought | Walinunua |  |  | `journey.opportunities.bought` |
| 634 | Website Journey → Products → Opportunities tab | In stock | Zilizopo |  |  | `journey.opportunities.inStock` |
| 635 | Website Journey → Products → Opportunities, flags and How this is counted | Out of stock while viewed | Imeisha lakini inatazamwa |  |  | `journey.opportunities.flags.outOfStock` |
| 636 | Website Journey → Products → Opportunities, flags and How this is counted | Viewed often, rarely added | Inatazamwa sana, haiwekwi kikapuni |  |  | `journey.opportunities.flags.rarelyAdded` |
| 637 | Website Journey → Products → Opportunities, flags and How this is counted | Often removed from cart | Inaondolewa kikapuni mara nyingi |  |  | `journey.opportunities.flags.removed` |

<a id="activity"></a>

## Activity Log (5)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 638 | Activity Log → entry and field names | Goal set | Lengo limewekwa |  |  | `admin.activity.actions.goalSet` |
| 639 | Activity Log → entry and field names | Target | Lengo |  |  | `admin.activity.fields.target` |
| 640 | Activity Log → entry and field names | Opening hours | Saa za kazi |  |  | `admin.activity.fields.opening_hours` |
| 641 | Activity Log → entry and field names | Target (%) | Lengo (%) |  |  | `admin.activity.fields.target_percent` |
| 642 | Activity Log → entry and field names | Starts on | Linaanza tarehe |  |  | `admin.activity.fields.starts_on` |

<a id="search"></a>

## Search words (never shown on screen) (41)

| # | Where it appears | English | Kiswahili now | Your suggestion | OK? | Key |
|---|---|---|---|---|---|---|
| 643 ⚑ | Search-word list → brands | is it sold in Tanzania? | toss | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 510` |
| 644 ⚑ | Search-word list → brands | brand name and spelling | foma | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 511` |
| 645 ⚑ | Search-word list → brands | is it sold in Tanzania? | geisha | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 523` |
| 646 ⚑ | Search-word list → brands | is it sold in Tanzania? | ushindi | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 524` |
| 647 ⚑ | Search-word list → brands | is it sold in Tanzania? | jamaa | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 525` |
| 648 ⚑ | Search-word list → brands | is it sold in Tanzania? | kiboko | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 526` |
| 649 ⚑ | Search-word list → brands | brand name and spelling | whitedent | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 537` |
| 650 ⚑ | Search-word list → brands | is it sold in Tanzania? | movit | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 540` |
| 651 ⚑ | Search-word list → brands | brand name and spelling | sta soft | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 549` |
| 652 ⚑ | Search-word list → brands | is it sold in Tanzania? | cif | **Delete the line if the brand is not sold in Tanzania** |  | `src/lib/analytics/search-words.txt line 551` |
| 653 ⚑ | Search-word list → household words | also a given name | jasmine |  |  | `src/lib/analytics/search-words.txt line 213` |
| 654 ⚑ | Search-word list → household words | "softener", spelling | kilainishi |  |  | `src/lib/analytics/search-words.txt line 329` |
| 655 ⚑ | Search-word list → household words | plural of the above | vilainishi |  |  | `src/lib/analytics/search-words.txt line 330` |
| 656 ⚑ | Search-word list → household words | loanword spelling of "cream" | krimu |  |  | `src/lib/analytics/search-words.txt line 337` |
| 657 ⚑ | Search-word list → household words | loanword spelling of "shampoo" | shampuu |  |  | `src/lib/analytics/search-words.txt line 338` |
| 658 ⚑ | Search-word list → household words | loanword spelling of "perfume" | pafyumu |  |  | `src/lib/analytics/search-words.txt line 341` |
| 659 ⚑ | Search-word list → household words | "perfume oil" | uturi |  |  | `src/lib/analytics/search-words.txt line 343` |
| 660 ⚑ | Search-word list → household words | "deodoriser" | kiondoa harufu |  |  | `src/lib/analytics/search-words.txt line 344` |
| 661 ⚑ | Search-word list → household words | loanword spelling of "mop" | mopu |  |  | `src/lib/analytics/search-words.txt line 347` |
| 662 ⚑ | Search-word list → household words | "mop", as in "piga deki" | deki |  |  | `src/lib/analytics/search-words.txt line 348` |
| 663 ⚑ | Search-word list → household words | "sanitary pads" | pedi |  |  | `src/lib/analytics/search-words.txt line 362` |
| 664 ⚑ | Search-word list → household words | "diapers", from the Pampers brand | pampasi |  |  | `src/lib/analytics/search-words.txt line 363` |
| 665 ⚑ | Search-word list → household words | "nappies" | nepi |  |  | `src/lib/analytics/search-words.txt line 364` |
| 666 ⚑ | Search-word list → household words | "soda" for washing and baking | magadi |  |  | `src/lib/analytics/search-words.txt line 366` |
| 667 ⚑ | Search-word list → household words | "fleas" | viroboto |  |  | `src/lib/analytics/search-words.txt line 378` |
| 668 ⚑ | Search-word list → household words | "to mop" | kudeki |  |  | `src/lib/analytics/search-words.txt line 391` |
| 669 ⚑ | Search-word list → household words | "to make shine"; stored without the apostrophe | kung'arisha |  |  | `src/lib/analytics/search-words.txt line 393` |
| 670 ⚑ | Search-word list → household words | "sofa" | kochi |  |  | `src/lib/analytics/search-words.txt line 421` |
| 671 ⚑ | Search-word list → household words | "apple" | tufaha |  |  | `src/lib/analytics/search-words.txt line 448` |
| 672 ⚑ | Search-word list → household words | loanword spelling of "lavender" | lavenda |  |  | `src/lib/analytics/search-words.txt line 451` |
| 673 ⚑ | Search-word list → household words | "mint" | mnanaa |  |  | `src/lib/analytics/search-words.txt line 452` |
| 674 ⚑ | Search-word list → household words | "whiteness" | weupe |  |  | `src/lib/analytics/search-words.txt line 457` |
| 675 ⚑ | Search-word list → household words | "medium" size | kati |  |  | `src/lib/analytics/search-words.txt line 462` |
| 676 ⚑ | Search-word list → household words | "jerrycan" | dumu |  |  | `src/lib/analytics/search-words.txt line 472` |
| 677 ⚑ | Search-word list → household words | also a given name | ariel |  |  | `src/lib/analytics/search-words.txt line 507` |
| 678 ⚑ | Search-word list → household words | written "Johnson's"; "johnson" alone is a surname and stays unlabelled | johnsons |  |  | `src/lib/analytics/search-words.txt line 541` |
| 679 ⚑ | Search-word list → household words | misspelling of "sabuni" (soap) | saboni |  |  | `src/lib/analytics/search-words.txt line 558` |
| 680 ⚑ | Search-word list → household words | loanword spelling | deterjenti |  |  | `src/lib/analytics/search-words.txt line 559` |
| 681 ⚑ | Search-word list → household words | loanword spelling | sanitaiza |  |  | `src/lib/analytics/search-words.txt line 560` |
| 682 ⚑ | Search-word list → household words | loanword spelling of "bleach" | blichi |  |  | `src/lib/analytics/search-words.txt line 577` |
| 683 ⚑ | Search-word list → household words | "Jik", used for any bleach | jiki |  |  | `src/lib/analytics/search-words.txt line 578` |
