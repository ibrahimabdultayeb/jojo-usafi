/**
 * NEW on 23 December 2026: the storefront mobile redesign's phrases, for the native reviewer.
 *
 * Two sources, both read live by build-sw-review.mjs (wording is never copied here, except the
 * `decided` wording for phrases that are not in the app yet):
 * - "app": keys in src/lib/i18n/dictionaries — the Track Order and Contact build, the merged Shop
 *   paging and product-card work, and the strings changed today by the agreement/glossary fixes;
 * - "mockup": new wording of the approved mockup (docs/design/mobile-redesign/src/strings.js) that is
 *   NOT in the app yet. A mockup phrase that the app now has is listed once, as its app key.
 *
 * `check` is the glossary check (docs/qa/CONTENT-08/kiswahili-review.md) and the app's existing
 * wording. `applied` records a decision already made in the app (or, for a mockup phrase, the wording
 * to use when it is built); such rows stay here for the native reviewer.
 * These strings are CUSTOMER-FACING, except the four admin keys changed by the same decisions.
 */
export const REDESIGN_TITLE = "NEW 23 December: storefront redesign phrases (customer-facing)";

const pager = "Glossary-neutral. *kati ya* is the app's established \"of\".";

/**
 * @type {{ group: string, source: "app" | "mockup", key: string, where: string, check: string,
 *          applied?: string, decided?: string, suggestion?: string, why?: string }[]}
 */
export const REDESIGN = [
  // ---- Track Order and Contact (this work)
  { group: "Track Order and Contact", source: "app", key: "track.stageDone", where: "Track Order → timeline, read out after a finished stage", check: "Glossary-neutral; *hatua imekamilika* agrees with the N-class *hatua*." },
  { group: "Track Order and Contact", source: "app", key: "track.stageNow", where: "Track Order → timeline, read out after the current stage", check: "*Hatua* as in the existing \"Maana Ya Kila Hatua\"." },
  { group: "Track Order and Contact", source: "app", key: "track.stageNext", where: "Track Order → timeline, read out after a stage not reached", check: "Short on purpose (\"not yet\")." },
  { group: "Track Order and Contact", source: "app", key: "track.cancelledNote", where: "Track Order → result of a cancelled order", check: "*Limeghairiwa* as the existing status `orderStatus.cancelled`; *kufikisha* is the glossary verb for \"deliver to\"." },
  { group: "Track Order and Contact", source: "app", key: "issue.orderRequired", where: "Track Order and Contact → Report a problem, under Order Number", check: "*Weka* as in \"Weka kikapuni\"; *agizo* (glossary)." },
  { group: "Track Order and Contact", source: "app", key: "issue.phoneRequired", where: "Track Order and Contact → Report a problem, under Phone Number", check: "Same words as the existing `track.subtitle` (\"…namba ya simu uliyotumia kuagiza\")." },
  { group: "Track Order and Contact", source: "app", key: "issue.kindRequired", where: "Contact → Report a problem, under What Went Wrong?", check: "*Tatizo … lililotokea* agrees with the LI class of *tatizo*." },
  { group: "Track Order and Contact", source: "app", key: "issue.messageRequired", where: "Contact → Report a problem, under Details", check: "Plain; *maelezo* is kept for the field itself, so the message says *eleza*." },

  // ---- Merged today: Shop paging and the product card
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.of", where: "Shop → \"1–12 of 48\" above the cards", check: pager },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.page", where: "Shop → a page number, read out", check: "OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.perPage", where: "Shop → per-page picker label", check: "OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.pageSize", where: "Shop → per-page picker value", check: "OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.perRow", where: "Shop → products-per-row icons, read out", check: "*Mstari* (row/line) as the admin's \"Mstari\". OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.rowSize", where: "Shop → products-per-row choice, read out", check: "OK." },
  {
    group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.prev", where: "Shop → bottom pager button",
    check: "Agrees with *ukurasa* (U class), as the screen-reader label \"Ukurasa uliotangulia\".", applied: "Changed 23 Dec from *Iliyotangulia* (N-class form). Same change in the admin pagers below.",
  },
  {
    group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.next", where: "Shop → bottom pager button",
    check: "Agrees with *ukurasa*, as \"Ukurasa unaofuata\".", applied: "Changed 23 Dec from *Inayofuata*.",
  },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.previousPage", where: "Shop → pager arrow, read out", check: "U-class agreement correct. OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.nextPage", where: "Shop → pager arrow, read out", check: "U-class agreement correct. OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.top", where: "Shop → top pager, read out", check: "Same as the admin's `adminToolbar.pagesTop`. OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.bottom", where: "Shop → bottom pager, read out", check: "Same as the admin's `adminToolbar.pagesBottom`. OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.results", where: "Shop → the results region, read out", check: "*Matokeo* as the admin. OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.more", where: "Shop → More Products", check: "*Bidhaa* (glossary). OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "shop.paging.loading", where: "Shop → while a page loads", check: "*Inapakia…* is the glossary's \"Loading\". OK." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "product.addShort", where: "Shop, shelf and cards → the short Add", check: "Short form of the glossary's *Weka kikapuni* (never *Ongeza*). OK; the full \"Weka kikapuni\" is still the button's accessible name." },
  { group: "Shop paging and product cards (merged today)", source: "app", key: "product.noPhoto", where: "Product card → when a size has no photo", check: "OK." },
  {
    group: "Shop paging and product cards (merged today)", source: "app", key: "product.leftShort", where: "Product card → low-stock note, e.g. \"Zipo 3\"",
    check: "The full form `product.onlyLeft` says *Zimebaki {count} tu* (only N remain); *Zipo {count}* only says N exist, so the warning is lost.",
    suggestion: "Zimebaki {count}", why: "Same verb as `product.onlyLeft`, still short enough for the card. Not applied: please decide.",
  },

  // ---- Changed today by the same decisions (already in the app before)
  { group: "Changed today by the agreed fixes", source: "app", key: "adminToolbar.prev", where: "Admin → every list pager", check: "Agrees with *ukurasa*.", applied: "Changed 23 Dec from *Iliyotangulia*: one pair for shop and admin." },
  { group: "Changed today by the agreed fixes", source: "app", key: "adminToolbar.next", where: "Admin → every list pager", check: "Agrees with *ukurasa*.", applied: "Changed 23 Dec from *Inayofuata*." },
  { group: "Changed today by the agreed fixes", source: "app", key: "adminRhythm.previous", where: "Admin → Regular customers pager", check: "Agrees with *ukurasa* (\"Ukurasa wa {n} kati ya {total}\" beside it).", applied: "Changed 23 Dec from *Iliyotangulia*." },
  { group: "Changed today by the agreed fixes", source: "app", key: "adminRhythm.next", where: "Admin → Regular customers pager", check: "Agrees with *ukurasa*.", applied: "Changed 23 Dec from *Inayofuata*." },
  { group: "Changed today by the agreed fixes", source: "app", key: "checkout.paymentCashNote", where: "Checkout → Payment, cash on delivery", check: "Glossary: Rider = *msafirishaji* (the English says \"rider\").", applied: "Changed 23 Dec from \"Mlipe dereva…\"." },
  { group: "Changed today by the agreed fixes", source: "app", key: "admin.order.hintHandOver", where: "Admin → order, before handing over", check: "Rider = *msafirishaji*; the admin's own term list (top of the admin strings in sw.ts) now says so too.", applied: "Changed 23 Dec from \"…mkabidhi dereva agizo\"." },
  {
    group: "Changed today by the agreed fixes", source: "app", key: "admin.activity.fields.pack_type",
    where: "Admin → Activity Log, the changed field; and the product page's details list (mockup \"Pack Type\") when it is built",
    check: "One word for Pack Type in shop and admin; *aina* already means Category, and the product page's details list shows Category as *Aina*.",
    applied: "Changed 23 Dec from \"Aina ya pakiti\". The product page must use the same word; the mockup file still says \"Aina Ya Kifungashio\".",
  },

  // ---- A mockup phrase that is already in the app
  { group: "Mockup phrase already in the app", source: "app", key: "confirmation.subtitle", where: "Order Received → thank-you line with the phone number", check: "In the app since 22 Dec (the mockup's shorter \"thanks\" is not used). Keep `{name}` and `{phone}` exactly. OK." },

  // ---- New mockup wording NOT in the app yet (checked now, so it arrives reviewed)
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "filter", where: "Shop → the Filter button beside the categories", check: "Glossary noun is *kichujio / vichujio*; as a button (a verb) *Chuja* matches the live \"Chuja Na Panga\". OK." },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "allBrands", where: "Filter & Sort → under the first 8 brands", check: "*Chapa* = brand, as the live `shop.brand`. OK." },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "pinch", where: "Product page → hint on the large photo", check: "No glossary entry; the live \"Kuza Picha\" uses the same verb *kukuza*. Please confirm it reads naturally." },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "photoOf", where: "Product page → photo position, read out", check: pager },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "playVideo", where: "Home → Surfex video button", check: "*Cheza* is the usual media verb; *Tazama Video* is the alternative (the showroom says \"Tazama kwenye video…\")." },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "noDescription", where: "Product page → Description fold when the shop has none", check: "*Maelezo* = the product description, as the live `product.description`. OK." },
  {
    group: "Mockup phrases not in the app yet", source: "mockup", key: "nameNeeded", where: "Checkout step 1 → under Full Name",
    check: "Glossary: Rider = *msafirishaji*.", decided: "Weka jina lako ili msafirishaji ajue amuulize nani.",
    applied: "Decided 23 Dec: use this wording when built. The mockup file still says *dereva*.",
  },
  { group: "Mockup phrases not in the app yet", source: "mockup", key: "blurbs.kitchen", where: "Home and menu → Kitchen category tile", check: "*Jikoni* (live category label); *kuondoa mafuta* = degreasers. OK." },
];

/**
 * Mockup phrases left out because the app now has them (listed above as app keys), or because they
 * are mockup-only scaffolding. The generator checks that none of these is listed above.
 */
export const LEFT_OUT = {
  add: "product.addShort", rangeOf: "shop.paging.of", perPage: "shop.paging.perPage", nPerPage: "shop.paging.pageSize",
  perRow: "shop.paging.perRow", nPerRow: "shop.paging.rowSize", pages: "shop.paging.top / bottom", page: "shop.paging.page",
  prevPage: "shop.paging.prev", nextPage: "shop.paging.next", prevPageAria: "shop.paging.previousPage", nextPageAria: "shop.paging.nextPage",
  thanks: "confirmation.subtitle", packType: "admin.activity.fields.pack_type (same phrase: Kifungashio on the product page too)", resultsFor: "shop.resultsFor (older, reviewed in CONTENT-08)", sample: "mockup-only tag, never shown in the app",
  sampleData: "mockup-only tag, never shown in the app",
};
