# CONTENT-08 — Kiswahili review pass

Status: complete. The review (commit `f0d2a33`) and all 16 fixes (the following commit) are applied. Reviewer: Jojo — Content & Localisation, at the **Owner's request, in place of an outside native reviewer**. This is a team review, not a native speaker's sign-off.
Base: main `setup/granular-workspace-2026-12-09` @ `3ab213b`, merged by fast-forward.

## Summary

**126 Kiswahili strings reviewed. 16 corrected, 110 kept.**

| Group | Reviewed | Corrected |
| --- | --- | --- |
| `checkout.attempt.*` (customers; highest risk) | 15 | **6** |
| `a11y.*`, `common.loading`, `shop.sortFeatured` | 4 | **1** |
| `labels.ts` badges | 2 | 0 |
| `category-labels.ts` | 5 | 0 |
| `adminCatalogue.*` (staff) | 18 | **1** |
| Showroom copy | 82 | **8** |

**Most important:**
1. **Checkout recovery.** It no longer mixes in a second word for delivery ("uwasilishaji" → **usafirishaji**). "Not sure your order went through" stays uncertain in Kiswahili, and "this won't create a duplicate" now says exactly that, using the site's own verb ("hakutaweka agizo la pili").
2. **One meaning error.** The Personal care tile said "Kunawa mikono na **kujisitiri**", and *kujisitiri* means "to cover oneself" (modesty), not hygiene. Corrected to "usafi wa mwili".
3. **One concept, one word.**
   - Best sellers is now "Zinazouzwa zaidi" in the sort, the home row and the badge.
   - Category is "aina".
   - Add to cart is "Weka kikapuni", in the button and the step.
   - Pack is "kufungasha".
4. **One P1 issue outside my edit rules.** The checkout error box puts the heading "We could not complete that order" above the **uncertain** message too, in both languages. See "Found but not changed", item 1.

No English, keys or components were changed. The only test edited pins one of the changed strings (`catalogue-routes.test.ts`, `forbiddenTitle`).

## How each string was checked

Each string was checked on five points:
1. **Grammar and noun-class agreement**, including the subject, object and relative markers.
2. **Natural, everyday Tanzanian Kiswahili**, not word-for-word translation.
3. **The same term for the same thing across the site** (see the glossary).
4. **Tone** matching the English.
5. **Exactly the English meaning.**

For checkout recovery, the meaning was checked against what the code actually does (`src/lib/commerce/attempt-client.ts`, `src/views/CheckoutView.tsx` lines 223–270, `docs/qa/UI-07/REPORT.md`). No message may say an order was or wasn't placed when that is uncertain.

**Length** was measured in characters against the English. Anything over about 130% is noted with whether it still fits a phone, using the existing 390 px captures from UI-01, UX-02, UI-07 and UI-12. No new browser captures were taken.

**Reading the tables:** **OK** means the string is unchanged. A **bold** "after" value is a change, applied in the second commit of this task.

## A. Checkout recovery — `checkout.attempt.*` (customers)

What the states mean in code:
- **`CHECKOUT_UNCERTAIN`:** a 20-second timeout, a lost or unreadable reply, or a server "unknown". The order **may or may not** exist. "Check again" resends the **same** attempt key, so it can't create a second order.
- **`VALIDATION_ERROR` and `CHECKOUT_REJECTED`:** "correctable". Corrected details are resent with the same key.
- **`ATTEMPT_CONFLICT`:** recover the original, or deliberately start a new one.

| Key | EN | SW before | SW after | Reason |
| --- | --- | --- | --- | --- |
| `VALIDATION_ERROR` | Please check your details and try again. Keep this order open while you make corrections. | Tafadhali kagua taarifa zako na ujaribu tena. Acha agizo hili wazi unapofanya marekebisho. | **Tafadhali kagua taarifa zako na ujaribu tena. Usiache agizo hili unapofanya marekebisho.** | "Acha agizo hili wazi" is word-for-word ("leave this order open/uncovered") and reads oddly. "Usiache agizo hili" means "don't abandon this order", which is exactly what "keep this order open" means here: the same attempt is reused when the corrected details are sent. 88 vs 89 characters |
| `CHECKOUT_REJECTED` | This request did not place an order. Review your basket and delivery details, then try again. | Ombi hili halikuweka agizo. Kagua kikapu chako na taarifa za uwasilishaji, kisha ujaribu tena. | **Ombi hili halikuweka agizo. Kagua kikapu chako na taarifa za usafirishaji, kisha ujaribu tena.** | "Uwasilishaji" also means "submission" or "presentation", and it breaks the site-wide word for delivery, **usafirishaji** (used in about 20 other strings). The rest is exact. "Halikuweka agizo" states what the English states: the server rejected the request, so nothing was placed |
| `ATTEMPT_CONFLICT` | These details do not match your original order. Recover that order, or choose to place a separate new order. | Taarifa hizi hazilingani na agizo lako la awali. Rejesha agizo hilo, au chagua kuweka agizo jipya tofauti. | OK | Agreement is correct (taarifa → hazilingani; agizo → jipya). "La awali" is used for both "original" and "earlier" across all attempt keys, consistently |
| `ATTEMPT_KEY_INVALID` | We couldn’t identify this request. Check your saved order again; we’ll keep it safe while you do. | Hatukuweza kutambua ombi hili. Kagua tena agizo lako lililohifadhiwa; tutalihifadhi wakati unafanya hivyo. | **Hatukuweza kutambua ombi hili. Kagua tena agizo lako lililohifadhiwa; tutalitunza salama unapofanya hivyo.** | "Lililohifadhiwa … tutalihifadhi" repeats the same verb ("saved … we'll save"), and "wakati unafanya hivyo" is stiff. "Tutalitunza salama unapofanya hivyo" means exactly "we'll keep it safe while you do". "Agizo lililohifadhiwa" means "the stored order", like the English "saved order", and doesn't claim the order was placed |
| `CHECKOUT_UNCERTAIN` | We’re not sure your order went through. Check again using your saved details; this won’t create a duplicate order. | Hatuna uhakika kama agizo lako limepokelewa. Kagua tena kwa kutumia taarifa ulizohifadhi; hii haitaunda agizo la pili. | **Hatuna uhakika kama agizo lako limepokelewa. Kagua tena kwa kutumia taarifa zako zilizohifadhiwa; kufanya hivyo hakutaweka agizo la pili.** | 1. "Taarifa ulizohifadhi" ("details **you** saved") makes the customer the one who saved them, but the browser did; "taarifa zako zilizohifadhiwa" means "your saved details". 2. "Hii" had no clear antecedent, and "kuunda" isn't the site's verb for orders; "kufanya hivyo hakutaweka agizo la pili" means "doing so will not place a second order" (`ku-` agreement correct). The uncertainty is kept: "Hatuna uhakika kama … limepokelewa" asserts neither outcome. 137 vs 114 characters (120%), 3 lines at 390 |
| `storageUnavailable` | Order recovery is unavailable in this browser. Allow session storage and reload before placing or checking an order. We can’t safely send another request until recovery is available. | Kurejesha agizo hakupatikani kwenye kivinjari hiki. Ruhusu hifadhi ya kipindi na upakie ukurasa tena kabla ya kuweka au kukagua agizo. Hatuwezi kutuma ombi lingine kwa usalama hadi urejeshaji upatikane. | **Kurejesha agizo hakuwezekani kwenye kivinjari hiki. Ruhusu hifadhi ya kipindi (session storage) na upakie ukurasa tena kabla ya kuweka au kukagua agizo. Hatuwezi kutuma ombi lingine kwa usalama hadi urejeshaji upatikane.** | "Hakupatikani" carries "is unavailable" over onto an action. "Kupatikana" means "to be obtainable", and it is the site's out-of-stock word ("Haipatikani"). "Hakuwezekani" ("isn't possible") is natural and exact. I added "(session storage)" because the customer has to find this setting in a browser that is almost always in English, and "hifadhi ya kipindi" alone can't be searched for. The meaning is unchanged. 220 vs 182 characters (121%) |
| `recoveryTitle` | Check your earlier order | Kagua agizo lako la awali | OK | Exact and short |
| `recoveryBody` | You have an order waiting for confirmation. Check it using the details you submitted, even if your basket or delivery options have changed. | Una agizo linalosubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu au chaguo za uwasilishaji zimebadilika. | **Una agizo linalosubiri uthibitisho. Likague kwa kutumia taarifa ulizotuma, hata kama kikapu chako au machaguo ya usafirishaji yamebadilika.** | "Uwasilishaji" → **usafirishaji**, as above. "Chaguo" takes the standard plural "machaguo" (class 5/6), and with "au" the verb agrees with the nearer subject: "machaguo … yamebadilika". Added "chako" for "your basket". The SW states what the EN states; the EN's own certainty ("You have an order") is raised under "Found but not changed", item 2 |
| `recover` | Recover my original order | Rejesha agizo langu la awali | OK | Exact |
| `newOrder` | Place a new order | Weka agizo jipya | OK | The canonical "kuweka agizo" |
| `newOrderWarning` | Your earlier order may already exist. Choosing a new order means placing a separate order, not retrying the earlier one. | Agizo lako la awali linaweza kuwa tayari limewekwa. Kuchagua agizo jipya kunamaanisha kuweka agizo tofauti, si kujaribu tena agizo la awali. | OK | "Linaweza kuwa tayari limewekwa" ("may already have been placed") keeps the uncertainty, through "linaweza". `Ku-` agreement is correct ("kunamaanisha"). 117%, and UI-07's 390 capture shows no clipping |
| `pending` | Checking your order. Please wait. | Tunakagua agizo lako. Tafadhali subiri. | OK | Natural |
| `ready` | Your saved order is ready to check. | Agizo lako lililohifadhiwa liko tayari kukaguliwa. | OK | Correct agreement ("liko"). 143%, but 50 characters wraps to 2 lines in the panel |
| `correct` | Correct your details below and submit again. | Sahihisha taarifa zako hapa chini na utume tena. | OK | Natural |
| `newOrderReady` | You chose a separate new order. Review the details below before placing it. | Umechagua agizo jipya tofauti. Kagua taarifa hapa chini kabla ya kuliweka. | OK | "Kuliweka" uses the correct object marker for agizo (`-li-`) |

## B. Shared storefront — `a11y.*`, `common.loading`, `shop.sortFeatured`

| Key | EN | SW before | SW after | Reason |
| --- | --- | --- | --- | --- |
| `a11y.mainNav` | Main navigation | Menyu kuu | OK | Menyu (class 9) + kuu agrees. Builds on "Menyu" and "Fungua menyu", already in the dictionary. Everyday wording, not the technical "urambazaji". Used for both the header and phone navs, which never show together |
| `a11y.breadcrumb` | Breadcrumb | Mahali ulipo | OK | "Where you are". The relative `-po` agrees with *mahali* (class 16) and names the trail's purpose for screen-reader users |
| `common.loading` | Loading… | Inapakia… | OK | Already used in `PageRecovery`, `LoadingLink` and `PageLoading`; matches "Inapakia kikapu chako" and "Inapakia katalogi" |
| `shop.sortFeatured` | Best sellers first | Maarufu kwanza | **Zinazouzwa zaidi kwanza** | The sort lifts products flagged **Best Seller** (`format.ts` line 35). On the same screen those products wear the badge "Inayouzwa zaidi", and the home row says "Zinazouzwa zaidi". "Maarufu" ("popular, famous") is a second word for one concept and not exactly "best sellers". **This reverses my CONTENT-01 note**, which accepted "Maarufu kwanza" before the badge and home row were settled. 23 vs 18 characters. The sort control reserves the widest label in either language, so it may grow by about 2 characters at desktop. It is full width on phones. **Design: re-check at 1440** |

## C. Badges and category names — `labels.ts`, `category-labels.ts`

| Location | EN | SW before | SW after | Reason |
| --- | --- | --- | --- | --- |
| `labels.ts` `bestSeller` | Best Seller | Inayouzwa zaidi | OK | Singular relative for one product (class 9 *bidhaa* → `i-…-yo-`); matches the plural "Zinazouzwa zaidi" and, after this pass, the sort. The UI-12 compact pills fix the sold-out overlap (K-2). No shorter wording needed |
| `labels.ts` `featured` | Featured | Imechaguliwa | OK | "Has been selected"; matches "Bidhaa zilizochaguliwa" (showroom) |
| `category-labels.ts` `laundry-care` | Laundry care | Kufulia | OK | The everyday "for washing clothes"; the same as the footer and tile |
| `category-labels.ts` `washroom-and-surface-care` | Washroom | Bafuni | OK | Everyday and short; the same as the footer and tile |
| `category-labels.ts` `housekeeping` | Housekeeping | Usafi wa nyumba | OK | Natural; the same as the footer and tile |
| `category-labels.ts` `personal-care` | Personal care | Kujitunza | OK | "Looking after oneself"; natural for personal care; the same as the footer and tile |
| `category-labels.ts` `vehicle-care` | Vehicle care | Usafi wa magari | OK | "Vehicle cleaning". True of the only line, Car Wash Shampoo, and parallel to "Usafi wa nyumba". "Utunzaji wa magari" would suggest mechanical servicing |

## D. Staff catalogue — `adminCatalogue.*`

Staff see English today, because the admin has no locale provider. These keep the dictionary correct for when Kiswahili admin is switched on.

| Key | EN | SW before | SW after | Reason |
| --- | --- | --- | --- | --- |
| `signedOutTitle` | You’re signed out | Hujaingia kwenye akaunti | OK | "You're not signed in". This fits both a manual sign-out and an expired session; "Umetoka" would claim the person signed out themselves |
| `signedOutBody` | Sign in again to view the catalogue. | Ingia tena ili kuona katalogi. | OK | Exact |
| `forbiddenTitle` | You don’t have access to the catalogue | Akaunti hii haina ruhusa ya kufungua katalogi | **Huna ruhusa ya kuona katalogi** | The EN was revised in CONTENT-03 to speak to the person; the SW still said "this account has no permission to **open** …". The new SW speaks to the person, uses "kuona" (view) like `forbiddenBody`, and is 29 characters instead of 45. **Test updated:** `catalogue-routes.test.ts` line 75 |
| `forbiddenBody` | Your account can’t view the catalogue. Ask the Owner for access. | Akaunti yako haiwezi kuona katalogi. Omba ruhusa kwa Mmiliki. | OK | "Haiwezi" agrees with *akaunti* (class 9). "Ruhusa" is the site's word for access, and "Mmiliki" for the Owner |
| `back` | Back to overview | Rudi kwenye muhtasari | OK | 131%, but 21 characters on one button line |
| `signIn` | Sign in again | Ingia tena | OK | |
| `errorTitle` | We couldn’t load the catalogue | Hatukuweza kupakia katalogi | OK | |
| `errorBody` | We couldn’t confirm your access … tell the Owner. | Hatukuweza kuthibitisha ruhusa yako … mjulishe Mmiliki. | OK | "Tatizo likiendelea": correct `li-` agreement (class 5). "Idadi ya bidhaa zilizopo" means stock figures and uses **idadi** for counts, as the site does. 114% |
| `retry` | Try again | Jaribu tena | OK | |
| `loading` | Loading catalogue | Inapakia katalogi | OK | |
| `slow` | This is taking longer than usual. | Inachukua muda mrefu kuliko kawaida. | OK | Natural |
| `reload` | Reload page | Pakia ukurasa tena | OK | 164%, but 18 characters; fits its button (UI-01 capture) |
| `inventoryEmpty` | No products yet | Bado hakuna bidhaa | OK | |
| `mediaEmpty` | No products in the media library | Hakuna bidhaa kwenye maktaba ya picha | OK | The library holds product photos, so "maktaba ya picha" is accurate |
| `emptyBody` | Products appear here once they’re added … tell the Owner. | Bidhaa huonekana hapa zikishaongezwa … mjulishe Mmiliki. | OK | Habitual "huonekana" and "zikishaongezwa" ("once added") are both correct for *bidhaa* (class 10) |
| `filteredTitle` | No products match | Hakuna bidhaa zinazolingana | OK | 159%, but 27 characters on one line at 390 |
| `filteredBody` | Try a different search or filter. All your products are still here. | Jaribu utafutaji au kichujio kingine. Bidhaa zako zote bado zipo. | OK | "Kingine" agrees with the nearer noun, *kichujio*, which is acceptable with "au". "Bado zipo" avoids the stock word "zinapatikana" (CONTENT-03) |
| `clear` | Clear filters | Ondoa vichujio | OK | |

## E. Homepage showroom — `src/components/home/showroom-copy.ts`

82 strings. All are listed; 8 are changed.

| Key | EN | SW before | SW after | Reason |
| --- | --- | --- | --- | --- |
| `heroLabel` | Household & personal care | Bidhaa za nyumbani na za kujitunza | OK | |
| `heroLines` [0–2] | Everyday / cleaning, / made easy. | Usafi wa / kila siku, / kwa urahisi. | OK | Natural line breaks |
| `heroBody` | Laundry, kitchen, washroom and personal care essentials from the EcoPlus family, delivered … | Bidhaa za kufulia, jikoni, bafuni na za kujitunza kutoka familia ya EcoPlus. Tunazifikisha … | OK | Dropping the repeated "za" in a list is normal. "Tunazifikisha" uses the correct object marker (`zi-`) |
| `shopAll` | Shop all products | Nunua bidhaa zote | OK | |
| `browseCategories` | Browse categories | Tazama makundi | **Tazama aina za bidhaa** | The site's word for category is **aina** (`categories.title` "Nunua kwa aina", `footer.categories` and `product.category` "Aina"). "Makundi" was a second term. 21 vs 17 characters |
| `onStand` | On the stand | Bidhaa kwenye jukwaa | OK | "Jukwaa" for a display stand is understood |
| `viewProduct` | View product | Tazama bidhaa | OK | |
| `brandFamily` | The EcoPlus family of brands | Familia ya chapa za EcoPlus | OK | |
| `needs` | Shop by need | Nunua kulingana na hitaji | OK | |
| `needsTitle` [0–1] | Start with the job, / not the aisle. | Anza na kazi / unayotaka kufanya. | OK | A deliberate adaptation: "not the aisle" has no natural equivalent ("si rafu" puzzles readers); the call to action is the same |
| `needsBody` | Pick the one you are actually doing today. We’ll show only what fits. | Chagua kazi unayofanya leo. Tutakuonyesha bidhaa zinazofaa. | **Chagua kazi unayofanya leo. Tutakuonyesha bidhaa zinazofaa tu.** | "Only" was missing; "tu" restores the EN promise |
| `browseAll` | View all products | Tazama bidhaa zote | OK | |
| `shoppingPaths` | shopping paths, one cart | njia za kununua, kikapu kimoja | OK | Kikapu → kimoja agrees (class 7) |
| `categories[0]` | Laundry care / Wash, soften, hang, done. / Shop laundry | Kufulia / Fua, lainisha, anika. / Nunua za kufulia | OK | "Done" is implied by the full stop; the short heading also helped K-3 |
| `categories[1]` | Kitchen / Dishwashing & degreasing / Shop kitchen | Jikoni / Kuosha vyombo na kuondoa mafuta / Nunua za jikoni | OK | |
| `categories[2]` | Washroom / Toilets, tiles & surfaces / Shop washroom | Bafuni / Vyoo, vigae na sehemu mbalimbali / Nunua za bafuni | OK | "Sehemu" for surfaces is the everyday choice; "nyuso" reads as "faces" |
| `categories[3][0–1]` | Housekeeping / Floors, walls, everything | Usafi wa nyumba / Sakafu, kuta na zaidi | OK | |
| `categories[3][2]` | Shop housekeeping | Nunua za usafi | **Nunua za usafi wa nyumba** | Every other tile button repeats its category name ("Nunua za kufulia", "… jikoni", "… bafuni", "… kujitunza"). "Nunua za usafi" ("shop the cleaning ones") is ambiguous on a shop where every product cleans. 24 vs 17 characters. **Design: re-check the tile at 390 and 430** |
| `categories[4][0]` | Personal care | Kujitunza | OK | |
| `categories[4][1]` | Handwash & hygiene | Kunawa mikono na kujisitiri | **Kunawa mikono na usafi wa mwili** | **Meaning error.** "Kujisitiri" means "to cover oneself" (modesty or privacy), not hygiene. "Usafi wa mwili" ("body cleanliness") is hygiene, with no health claim. 31 vs 18 characters. **Design: re-check the tile heading at 390 and 430** (it was already 27) |
| `categories[4][2]` | Shop personal care | Nunua za kujitunza | OK | |
| `featured` | Featured products | Bidhaa zilizochaguliwa | OK | |
| `featuredTitle` | A curated shelf. | Bidhaa tulizokuchagulia. | OK | A natural adaptation ("products we chose for you") |
| `previous` / `more` | Previous products / More products | Bidhaa zilizotangulia / Bidhaa zaidi | OK | |
| `inAction` | Featured in action | Bidhaa ikitumika | OK | |
| `surfexTitle` | See Surfex in action. | Ona Surfex ikitumika. | OK | |
| `surfexBody` | Everyday kitchen messes need more than a quick wipe. Surfex helps clean and sanitize hard household surfaces, including counters, prep areas and everyday touchpoints. | Surfex husaidia kusafisha sehemu ngumu za nyumbani, kama kaunta na maeneo ya kuandalia chakula. | **Uchafu wa kila siku jikoni unahitaji zaidi ya kufuta haraka. Surfex husaidia kusafisha na kutakasa sehemu ngumu za nyumbani, zikiwemo kaunta, maeneo ya kuandalia chakula na sehemu zinazoguswa mara kwa mara.** | The SW left out the first sentence, "and sanitize" and "everyday touchpoints", so it didn't say what the EN says. "Kutakasa" is the everyday word behind "kitakasa mikono" (hand sanitizer), and "zikiwemo" agrees with *sehemu* (class 10). 206 vs 166 characters (124%), in a wide text column. **The "sanitize" claim exists in both languages; see "Found but not changed", item 6** |
| `surfexScroll` | See how it wipes through visible mess in the video. | Tazama kwenye video jinsi inavyotumika kuondoa uchafu unaoonekana. | OK | |
| `viewSurfex` / `surfaceCare` / `surfexVideo` | View Surfex / Explore surface care / Surfex surface cleaner demonstration | Tazama Surfex / Tazama bidhaa za kusafisha sehemu / Video ya matumizi ya Surfex | OK | The link destination issue is CONTENT-07's, not a wording one |
| `why` | Why Jojo | Kwa nini Jojo | OK | |
| `whyTitle` [0–1] | Ordering the way / Dar shops. | Namna Dar / inavyoagiza. | OK | |
| `whyBody` | Pick what the house needs, confirm in a few simple steps, and pay the rider when the order reaches your door. | Chagua mahitaji ya nyumbani, thibitisha agizo kwa hatua chache, kisha ulipe bidhaa zinapofika. | **Chagua mahitaji ya nyumbani, thibitisha agizo kwa hatua chache, kisha mlipe msafirishaji agizo linapofika mlangoni kwako.** | The SW said "pay for the goods when they arrive". It lost **who** you pay (the rider) and **where** (your door), both of which matter to a cash-on-delivery customer. Now consistent with `benefits[1]` "Mlipe msafirishaji…". 111% |
| `benefits[0][0]` | Stock-checked before dispatch | Tunakagua bidhaa kabla ya kutuma | OK | |
| `benefits[0][1]` | We confirm availability against the warehouse before your order is packed. | Tunathibitisha upatikanaji wa bidhaa ghala kabla ya kufunga agizo. | **Tunathibitisha upatikanaji wa bidhaa ghalani kabla ya kufungasha agizo lako.** | "Bidhaa ghala" needs the locative "ghalani" ("in the warehouse"). "Kufunga agizo" can mean "close the order"; "kufungasha" ("pack") is the word the site already uses (`track.stage2Note` "kufungashwa"). Added "lako" for "your order" |
| `benefits[1]` | Pay on delivery / Lipa ukipokea — settle with the rider… | Lipa ukipokea / Mlipe msafirishaji agizo linapokufikia. | OK | |
| `benefits[2]` | Delivery across selected Dar areas / Choose your area at checkout… | Tunafikisha maeneo teule ya Dar / Chagua eneo lako unapokamilisha agizo, nasi tutalithibitisha nawe. | OK | "Tutalithibitisha" uses the correct object marker for *eneo* (`-li-`) |
| `proof` / `proofTitle` | How it looks / Three moments / from an order. | Jinsi inavyoonekana / Hatua tatu / za agizo. | OK | |
| `warehouse` / `stockProof` / `payProof` | Read from the warehouse / Stock is read from … / Confirm online, pay when it reaches you. | Taarifa kutoka ghala / Tunatumia taarifa za ghala la Jojo … / Thibitisha mtandaoni, kisha ulipe unapopokea agizo. | OK | |
| `sampleTracking` / `selectAtCheckout` | Example tracking / Choose at checkout | Mfano wa ufuatiliaji / Chagua unapokamilisha agizo | OK | |
| `ordering` / `orderingTitle` / `orderingBody` | How ordering works / From your cart to your doorstep. / No account or card details needed. Browse, confirm, and meet the rider. | Jinsi ya kuagiza / Kutoka kikapuni hadi mlangoni kwako. / Huhitaji akaunti wala kadi. Chagua bidhaa, thibitisha agizo na ulipokee. | OK | "Ulipokee" ("receive it") is a fair rendering of "meet the rider" |
| `stepLabel` | Step | Hatua | OK | |
| `steps[0]` | Browse / Shop by need or search the full EcoPlus range. | Tazama bidhaa / Chagua kwa hitaji au tafuta bidhaa kwenye orodha ya EcoPlus. | OK | |
| `steps[1][0]` | Add to cart | Ongeza kikapuni | **Weka kikapuni** | This step describes pressing the product button, which says **"Weka kikapuni"** (`product.addToCart`). The step must use the button's own words |
| `steps[1][1]` | Choose a size and variant on the product page. | Chagua ukubwa na aina kwenye ukurasa wa bidhaa. | OK | "Aina" means "type" here; the glossary notes the overlap with "category" |
| `steps[2]` | Confirm order / Enter your name, phone and delivery details. | Thibitisha agizo / Weka jina, simu na maelezo ya usafirishaji. | OK | |
| `steps[3]` | Delivery / We deliver across selected Dar es Salaam areas. | Usafirishaji / Tunafikisha bidhaa katika maeneo teule ya Dar es Salaam. | OK | |
| `steps[4]` | Pay on arrival / Lipa ukipokea — pay once it is in your hands. | Lipa ukipokea / Lipa baada ya agizo kukufikia. | OK | |
| `closeLabel` | Jojo Usafi | Jojo Usafi | OK | Store name, shared on purpose |
| `closeTitle` [0–1] | One order. / Whole house sorted. | Agizo moja. / Mahitaji ya nyumba nzima. | OK | |
| `closeBody` | Laundry, kitchen, washroom and personal care in a single cart, delivered … | Bidhaa za kufulia, jikoni, bafuni na za kujitunza katika kikapu kimoja, zinazofikishwa … | OK | |
| `trackOrder` / `information` / `deliveryAreas` / `reduceMotion` | Track an order / Information / Delivery areas / Reduce motion | Fuatilia agizo / Taarifa / Maeneo ya usafirishaji / Punguza mwendo | OK | |

## Glossary: canonical Kiswahili terms

Use these everywhere. "Avoid" lists the wording this pass removed, or found outside its scope.

| English | Kiswahili | Avoid | Example in use |
| --- | --- | --- | --- |
| Cart / basket | **Kikapu**; in the cart: **kikapuni** | — | "Kikapu chako", "Weka kikapuni" |
| Add to cart | **Weka kikapuni** | Ongeza kikapuni | `product.addToCart`, showroom step 2 |
| Checkout | **Kamilisha Agizo**; at checkout: **unapokamilisha agizo** | — | |
| Order (noun) | **Agizo**, plural **maagizo** | oda | |
| Place an order | **Kuweka agizo** | kuunda agizo | "Weka agizo", "hakutaweka agizo la pili" |
| Original / earlier order | **Agizo la awali** | — | All recovery messages |
| Delivery | **Usafirishaji** (noun); **kufikisha** (to deliver to) | uwasilishaji | "Taarifa za usafirishaji", "Tunafikisha…" |
| Rider | **Msafirishaji** | dereva (`checkout.paymentCashNote`, outside this scope) | "Mlipe msafirishaji" |
| Pay on delivery | **Lipa ukipokea** | — | Kept as-is in both languages |
| Product(s) | **Bidhaa** | — | |
| Category | **Aina** (aina za bidhaa) | makundi | "Nunua kwa aina", "Tazama aina za bidhaa" |
| Best seller(s) | **Inayouzwa zaidi** (one) / **Zinazouzwa zaidi** (many) | Maarufu | Badge, home row, sort |
| Featured | **Imechaguliwa** / **zilizochaguliwa** | — | |
| Quantity, count | **Idadi** | kiasi (for counted items) | "Ongeza idadi", "idadi ya bidhaa zilizopo" |
| Details (form) | **Taarifa** | maelezo (keep for "notes, directions") | "Taarifa zako" |
| Check, review | **Kagua** | — | |
| Confirm, confirmation | **Thibitisha** / **uthibitisho** | — | |
| Recover an order | **Rejesha** | — | |
| Try again | **Jaribu tena** | — | |
| Loading | **Inapakia…** | — | |
| Warehouse; in the warehouse | **Ghala**; **ghalani** | — | |
| Pack (an order) | **Kufungasha** | kufunga (also "close") | |
| Hygiene | **Usafi wa mwili** | kujisitiri (= covering oneself) | |
| Personal care | **Kujitunza** | — | |
| Sign in / signed out | **Ingia** / **Hujaingia** | Umetoka (implies the person did it) | |
| Access, permission | **Ruhusa** | — | |
| Owner / Manager | **Mmiliki** / **Meneja** | — | |
| Catalogue | **Katalogi** | — | |
| Filter(s) | **Kichujio** / **vichujio** | — | |
| Menu; main navigation | **Menyu**; **Menyu kuu** | urambazaji | |

**Known overlap:** "aina" means both "category" and "type/variant" (showroom step "Chagua ukubwa na aina"). The context makes each clear, so I left it.

## Found but not changed (outside this task's edit rules)

1. **P1: the checkout error heading asserts failure when the outcome is uncertain.** `CheckoutView.tsx` line 269 always shows `checkout.basketProblem` ("We could not complete that order" / "Hatukuweza kukamilisha agizo hilo") above the attempt message, including `CHECKOUT_UNCERTAIN`, `ATTEMPT_KEY_INVALID` and `ATTEMPT_CONFLICT`. Under uncertainty the order may exist, so the heading contradicts its own body. **Frontend:** for those three codes, show a neutral heading from a new key, for example EN "Your order needs checking" / SW "Agizo lako linahitaji kukaguliwa". Keep `basketProblem` for `VALIDATION_ERROR` and `CHECKOUT_REJECTED`, where "not placed" is true.
2. **P2: the EN `recoveryBody` asserts that an order exists.** "You have an order waiting for confirmation" is shown for any saved attempt, including uncertain ones. Proposed EN: "Your earlier order may still be waiting for confirmation." SW: "Agizo lako la awali huenda bado linasubiri uthibitisho." The SW was kept equal to today's EN, because English was outside this task.
3. **P3: "basket" vs "cart" in English.** The recovery messages and two checkout keys say "basket"; the rest of the English site says "cart". The Kiswahili already uses one word, *kikapu*.
4. **"Dereva" vs "msafirishaji".** `checkout.paymentCashNote` says "Mlipe dereva" (driver), while the showroom says "Mlipe msafirishaji" (rider). The key is outside this scope; align it in the next pass.
5. **An outdated comment in `sw.ts`.** Its header says category names stay English. Since CONTENT-07 they are translated in `category-labels.ts`. I left it, because this task edits values only.
6. **The "sanitize" claim in the Surfex copy** now appears in both languages (it was only in English before). It matches the product's own name, "Surface Sanitizer", but it is a hygiene claim in marketing copy. **The Owner should confirm it is acceptable**, since the description guide forbids such claims in product descriptions.
7. **CONTENT-07 Q2 is out of date.** "Maarufu" was proposed as a shorter badge because the sort used it; that reason is gone. If a shorter badge is ever needed, "Inauzwa sana" is the better option.
8. **A dead safety claim.** `trust.pillarSafeTitle` "Safe around the family" / "Salama kwa familia" is in both dictionaries, but `TrustSection.tsx` isn't rendered anywhere. If it is ever revived, that claim breaks the shop's no-safety-claims rule.

## Applied, and checks

**Files changed:** Kiswahili values only, with no keys added, renamed or removed, and no English touched (verified: every diff hunk sits inside the `sw` blocks).
- `src/lib/i18n/dictionaries/sw.ts`: 8 values.
- `src/components/home/showroom-copy.ts`: 8 values.
- `src/lib/catalogue/labels.ts` and `category-labels.ts`: header comments only; they now state that the review was done in CONTENT-08 at the Owner's request, as a team review.

**Test expectation updated, because it hard-codes a deliberately changed string:**
- `src/components/admin/catalogue-routes.test.ts` line 75, `sw.forbiddenTitle` → "Huna ruhusa ya kuona katalogi".

No other test pins a changed string.

**Checks:**
- `npm run i18n:check` passed: 366 keys (dictionaries 311, showroom 48, badges 2, categories 5).
- `npx vitest run` passed: 47 files, 593 tests.
- `npm run lint` passed.
- `npx tsc --noEmit -p .` passed.
- `git diff --check` was clean.

**For Design (wording got longer; please re-check at 390 and 430 when convenient):**
- the Personal care tile heading (31 characters);
- the Housekeeping tile button (24 characters);
- the sort control at 1440 ("Zinazouzwa zaidi kwanza", 23 characters).

Historical QA measurements under `docs/qa/` still show the old wording; they are records of earlier runs and were left alone.
